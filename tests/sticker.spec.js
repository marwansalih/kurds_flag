// @ts-check
// Issue #17: the flag sticker. Transform maths, mouse, touch and keyboard, undo, and every export.
// Since layers (issue #18) the toolbar button adds a flag sticker each time; Delete, or the Delete button of the Layers list, removes it.
const { test, expect, open, addPhoto, exportFile, tab } = require('./helpers');

const S = 1080;
/** Waits until the app has redrawn (it redraws on the next animation frame). */
const frame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));

/** The selected sticker, read from the selection outline over the preview (square pixels), or null when not shown. */
async function outline(page) {
  await frame(page);
  return page.evaluate(() => {
    const ui = /** @type {SVGElement} */ (/** @type {unknown} */ (document.getElementById('stkUi')));
    if (ui.hasAttribute('hidden')) return null;
    const p = (document.getElementById('stkBox')?.getAttribute('points') || '').split(' ').map((q) => q.split(',').map(Number));
    const rot = /** @type {Element} */ (ui.querySelector('.rot'));
    return {
      cx: p.reduce((a, q) => a + q[0], 0) / 4,
      cy: p.reduce((a, q) => a + q[1], 0) / 4,
      w: Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]),
      r: Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]),
      corner: { x: p[2][0], y: p[2][1] },
      handle: { x: Number(rot.getAttribute('cx')), y: Number(rot.getAttribute('cy')) },
    };
  });
}

/** Square pixels to page coordinates. */
async function toPage(page, x, y) {
  const b = /** @type {{ x: number, y: number, width: number, height: number }} */ (await page.locator('#cv').boundingBox());
  return { x: b.x + (x / S) * b.width, y: b.y + (y / S) * b.height, k: b.width / S };
}

async function drag(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

/** One pixel of the preview. */
const pixel = (page, x, y) =>
  page.evaluate(
    ([x, y]) => [
      .../** @type {CanvasRenderingContext2D} */ (/** @type {HTMLCanvasElement} */ (document.getElementById('cv')).getContext('2d')).getImageData(x, y, 1, 1)
        .data,
    ],
    [Math.round(x), Math.round(y)],
  );
/** The sun in the middle of the sticker (#FEBD11), allowing for compression and GIF colours. */
const gold = (p) => p[0] > 215 && p[1] > 150 && p[1] < 225 && p[2] < 90;

test('sticker maths: hit testing, moving, resizing and rotating', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const m = await import('./src/sticker.js');
    const k = { x: 0.5, y: 0.5, s: 0.2, r: Math.PI / 2, a: 100 }; // 200 × 133 px, turned a quarter: 133 wide, 200 high
    return {
      centre: m.hitSticker(k, 1000, 500, 500, 10, 30, false),
      insideTurned: m.hitSticker(k, 1000, 500, 590, 10, 30, false),
      outsideTurned: m.hitSticker(k, 1000, 590, 500, 10, 30, false),
      corner: m.hitSticker(k, 1000, 500 + 66.7, 500 + 100, 10, 30, true),
      cornerHidden: m.hitSticker(k, 1000, 500 + 60, 500 + 95, 10, 30, false),
      rotate: m.hitSticker(k, 1000, 500 + 66.7 + 30, 500, 10, 30, true),
      clamped: m.moveSticker(k, 2, -2),
      small: m.scaleSticker(k, 0.01).s,
      big: m.scaleSticker(k, 100).s,
      turned: m.rotateSticker(k, Math.PI).r,
      resized: m.dragHandle(k, 'resize', 1000, { x: 600, y: 500 }, { x: 650, y: 500 }).s,
      rotated: m.dragHandle(k, 'rotate', 1000, { x: 600, y: 500 }, { x: 500, y: 600 }).r,
      moved: m.dragHandle(k, 'body', 1000, { x: 500, y: 500 }, { x: 550, y: 480 }),
    };
  });
  expect(r.centre).toBe('body');
  expect(r.insideTurned).toBe('body');
  expect(r.outsideTurned).toBe(null);
  expect(r.corner).toBe('resize');
  expect(r.cornerHidden).toBe('body');
  expect(r.rotate).toBe('rotate');
  expect([r.clamped.x, r.clamped.y]).toEqual([1, 0]);
  expect(r.small).toBe(0.08);
  expect(r.big).toBe(1.2);
  expect(r.turned).toBeCloseTo(-Math.PI / 2, 6);
  expect(r.resized).toBeCloseTo(0.3, 6);
  expect(r.rotated).toBeCloseTo(Math.PI, 6);
  expect(r.moved.x).toBeCloseTo(0.55, 6);
  expect(r.moved.y).toBeCloseTo(0.48, 6);
});

test('add, move, resize, rotate, fade, deselect and remove with the mouse; the photo still moves elsewhere', async ({ page }) => {
  await open(page);
  await expect(page.locator('#stkRow')).toBeHidden();
  await tab(page, 'layers');
  await page.click('#addFlag');
  await expect(page.locator('#lays .lay')).toHaveCount(1);
  await expect(page.locator('#lays .lay')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#stkRow')).toBeVisible();
  let o = await outline(page);
  expect(o).not.toBeNull();
  if (!o) return;
  expect(o.w).toBeCloseTo(0.34 * S, 0);
  expect(gold(await pixel(page, o.cx, o.cy))).toBe(true);

  // Move: dragging the sticker moves it, not the photo.
  let a = await toPage(page, o.cx, o.cy);
  await drag(page, a, { x: a.x - 100, y: a.y + 80 });
  let o2 = await outline(page);
  if (!o2) throw new Error('deselected');
  expect(o2.cx).toBeCloseTo(o.cx - 100 / a.k, 0);
  expect(o2.cy).toBeCloseTo(o.cy + 80 / a.k, 0);
  expect(gold(await pixel(page, o2.cx, o2.cy))).toBe(true);
  await expect(page.locator('#fit')).toBeDisabled(); // the photo hasn't moved

  // Resize from a corner handle: twice as far from the centre is twice as wide.
  o = o2;
  a = await toPage(page, o.corner.x, o.corner.y);
  const c = await toPage(page, o.cx, o.cy);
  await drag(page, a, { x: c.x + (a.x - c.x) * 2, y: c.y + (a.y - c.y) * 2 });
  o2 = await outline(page);
  if (!o2) throw new Error('deselected');
  expect(o2.w / o.w).toBeCloseTo(2, 1);

  // Rotate with the handle above it: a quarter turn around the centre.
  o = o2;
  a = await toPage(page, o.handle.x, o.handle.y);
  const cc = await toPage(page, o.cx, o.cy);
  const dx = a.x - cc.x,
    dy = a.y - cc.y;
  await drag(page, a, { x: cc.x - dy, y: cc.y + dx });
  o2 = await outline(page);
  if (!o2) throw new Error('deselected');
  expect(Math.abs(Math.atan2(Math.sin(o2.r - o.r - Math.PI / 2), Math.cos(o2.r - o.r - Math.PI / 2)))).toBeLessThan(0.05);

  // Strength: the sun lets what is behind it show through.
  const full = await pixel(page, o2.cx, o2.cy);
  await page.locator('#stkA').fill('40');
  await expect(page.locator('#stkAV')).toHaveText('40%');
  await frame(page);
  const faded = await pixel(page, o2.cx, o2.cy);
  expect(Math.hypot(full[0] - faded[0], full[1] - faded[1], full[2] - faded[2])).toBeGreaterThan(40);

  // Dragging outside the sticker moves the photo and deselects the sticker, which stays where it is.
  const far = await toPage(page, S * 0.12, S * 0.88);
  await drag(page, far, { x: far.x + 40, y: far.y - 30 });
  await expect(page.locator('#fit')).toBeEnabled();
  expect(await outline(page)).toBeNull();
  await expect(page.locator('#stage')).toHaveAttribute('aria-label', /S selects a layer/);
  await expect(page.locator('#lays .lay')).toHaveAttribute('aria-pressed', 'false');

  // Clicking the sticker selects it again; the Delete button of the Layers list removes it.
  const back = await toPage(page, o2.cx, o2.cy);
  await page.mouse.click(back.x, back.y);
  expect(await outline(page)).not.toBeNull();
  await page.click('#layDel');
  await expect(page.locator('#lays .lay')).toHaveCount(0);
  await expect(page.locator('#stkRow')).toBeHidden();
  expect(await outline(page)).toBeNull();
});

test('keyboard: the sticker keys, Escape back to the photo, S to select, Delete to remove; undo and redo', async ({ page }) => {
  await open(page);
  await tab(page, 'layers');
  await page.click('#addFlag');
  const o = await outline(page);
  if (!o) throw new Error('no sticker');
  await page.locator('#stage').focus();
  await expect(page.locator('#stage')).toHaveAttribute('aria-label', /^Flag sticker\./);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('+');
  await page.keyboard.press(']');
  const k = await outline(page);
  if (!k) throw new Error('deselected');
  expect(k.cx - o.cx).toBeCloseTo(0.01 * S, 0);
  expect(k.cy - o.cy).toBeCloseTo(0.05 * S, 0);
  expect(k.w / o.w).toBeCloseTo(1.06, 2);
  expect(k.r - o.r).toBeCloseTo((5 * Math.PI) / 180, 3);
  await expect(page.locator('#fit')).toBeDisabled();

  // Escape: the keys move the photo again. Switching records the sticker changes as their own undo step.
  await page.keyboard.press('Escape');
  expect(await outline(page)).toBeNull();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#fit')).toBeEnabled();

  // S selects the sticker; it is where we left it.
  await page.keyboard.press('s');
  const k2 = await outline(page);
  expect(k2?.cx).toBeCloseTo(k.cx, 3);

  // Undo steps back through the photo move, then the sticker changes.
  await page.click('#undo');
  await page.click('#undo');
  const u = await outline(page);
  expect(u?.cx).toBeCloseTo(o.cx, 3);
  expect(u?.w).toBeCloseTo(o.w, 3);
  await page.click('#redo');
  const rd = await outline(page);
  expect(rd?.cx).toBeCloseTo(k.cx, 3);

  // Delete removes it, and undo brings it back.
  await page.locator('#stage').focus();
  await page.keyboard.press('Delete');
  await expect(page.locator('#lays .lay')).toHaveCount(0);
  await page.click('#undo');
  await expect(page.locator('#lays .lay')).toHaveCount(1);
});

test.describe('touch', () => {
  test.use({ hasTouch: true });
  test('two fingers on the sticker resize and turn it; the photo keeps its zoom', async ({ page }) => {
    await open(page);
    await tab(page, 'layers');
    await page.click('#addFlag');
    const o = await outline(page);
    if (!o) throw new Error('no sticker');
    const c = await toPage(page, o.cx, o.cy);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, id) => ({ x: p.x, y: p.y, id })) });
    // Fingers 60 px either side of the centre, then 90 px apart on a quarter-turned line: 1.5 times as big, turned 90°.
    await touch('touchStart', [{ x: c.x - 30, y: c.y }]);
    await touch('touchStart', [
      { x: c.x - 30, y: c.y },
      { x: c.x + 30, y: c.y },
    ]);
    for (let i = 1; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2),
        d = 30 + (i / 6) * 15;
      await touch('touchMove', [
        { x: c.x - d * Math.cos(a), y: c.y - d * Math.sin(a) },
        { x: c.x + d * Math.cos(a), y: c.y + d * Math.sin(a) },
      ]);
    }
    await touch('touchEnd', []);
    const k = await outline(page);
    if (!k) throw new Error('deselected');
    expect(k.w / o.w).toBeCloseTo(1.5, 1);
    expect(Math.abs(Math.atan2(Math.sin(k.r - o.r - Math.PI / 2), Math.cos(k.r - o.r - Math.PI / 2)))).toBeLessThan(0.05);
    await expect(page.locator('#zoom')).toHaveValue('100');
    await expect(page.locator('#fit')).toBeDisabled();
  });
});

test('the sticker is in the PNG, Story, GIF and video', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  await addPhoto(page);
  await tab(page, 'layers');
  await page.click('#addFlag');
  const o = await outline(page);
  if (!o) throw new Error('no sticker');
  const x = o.cx / S,
    y = o.cy / S;
  /** A pixel of an exported image or the first frames of a video, read in the page. */
  const read = (bytes, type, px, py) =>
    page.evaluate(
      async ({ b, type, px, py }) => {
        const blob = new Blob([new Uint8Array(b)], { type });
        const c = document.createElement('canvas');
        let src;
        if (type.startsWith('video/')) {
          const v = document.createElement('video');
          v.muted = true;
          v.src = URL.createObjectURL(blob);
          await new Promise((r) => (v.onloadeddata = r));
          v.currentTime = 0.5;
          await new Promise((r) => (v.onseeked = r));
          src = v;
          c.width = v.videoWidth;
          c.height = v.videoHeight;
        } else {
          src = await createImageBitmap(blob);
          c.width = src.width;
          c.height = src.height;
        }
        const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        g.drawImage(src, 0, 0);
        return [...g.getImageData(Math.round(px * c.width), Math.round(py * c.height), 1, 1).data];
      },
      { b: [...bytes], type, px, py },
    );
  const png = await exportFile(page, 'pngBtn');
  expect(gold(await read(png.bytes, 'image/png', x, y))).toBe(true);
  // The Story draws the 900 px picture in a circle centred at (540, 960).
  const story = await exportFile(page, 'storyBtn');
  expect(gold(await read(story.bytes, 'image/png', (90 + x * 900) / 1080, (510 + y * 900) / 1920))).toBe(true);
  await page.locator('.sw:has(#anim)').click();
  const gif = await exportFile(page, 'gifBtn');
  expect(gold(await read(gif.bytes, 'image/gif', x, y))).toBe(true);
  const vid = await exportFile(page, 'vidBtn', 60_000);
  expect(gold(await read(vid.bytes, vid.name.endsWith('.mp4') ? 'video/mp4' : 'video/webm', x, y))).toBe(true);
});
