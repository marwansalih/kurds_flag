// @ts-check
// Issue #18: layers. Flag stickers, texts and suns in a stacking order: added, selected, reordered, copied and deleted
// from the Layers list and the keyboard; a text layer's words, size and colour; every export draws all layers, in order;
// the list works on a 360 px phone, left to right and right to left.
const { test, expect, open, addPhoto, exportFile, seriousProblems, tab } = require('./helpers');

const S = 1080;
/** @typedef {import('@playwright/test').Page} Page */

/** Waits until the app has redrawn (it redraws on the next animation frame). @param {Page} page */
const frame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));

/** The accessible names in the Layers list, top layer first. @param {Page} page */
const names = (page) => page.locator('#lays .lay').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label')));
/** Where the selected layer is in the list (top first), or -1. @param {Page} page */
const selected = (page) => page.locator('#lays .lay').evaluateAll((b) => b.findIndex((x) => x.getAttribute('aria-pressed') === 'true'));

/** The selected layer's box, from the selection outline over the preview (square pixels). @param {Page} page */
async function outline(page) {
  await frame(page);
  const o = await page.evaluate(() => {
    const ui = document.getElementById('stkUi');
    if (!ui || ui.hasAttribute('hidden')) return null;
    const p = (document.getElementById('stkBox')?.getAttribute('points') || '').split(' ').map((q) => q.split(',').map(Number));
    return {
      cx: p.reduce((a, q) => a + q[0], 0) / 4,
      cy: p.reduce((a, q) => a + q[1], 0) / 4,
      w: Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]),
      h: Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]),
      r: Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]),
    };
  });
  if (!o) throw new Error('no layer selected');
  return o;
}

/** @typedef {{ cx: number, cy: number, w: number, h: number }} Box */
/** @param {number[]} p */
const red = (p) => p[0] > 200 && p[1] < 80 && p[2] < 80;
/** @param {number[]} p */
const green = (p) => p[0] < 90 && p[1] > 110 && p[2] < 110;
/** @param {number[]} p */
const gold = (p) => p[0] > 215 && p[1] > 150 && p[1] < 225 && p[2] < 90;

/**
 * Reads an image in the page, the preview when `bytes` is null: the colour at each point (fractions of its size) and how
 * many pixels in a box (square pixels, upright) are red and how many gold.
 * @param {Page} page @param {Buffer | null} bytes @param {number[][]} pts @param {Box} [box]
 */
const look = (page, bytes, pts, box) =>
  page.evaluate(
    async ({ b, pts, box }) => {
      let src = /** @type {CanvasImageSource} */ (document.getElementById('cv'));
      if (b) src = await createImageBitmap(new Blob([new Uint8Array(b)], { type: 'image/png' }));
      const n = /** @type {number} */ (/** @type {HTMLCanvasElement} */ (src).width),
        c = document.createElement('canvas');
      c.width = c.height = n;
      const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
      x.drawImage(src, 0, 0);
      const at = pts.map(([px, py]) => [...x.getImageData(Math.round(px * n), Math.round(py * n), 1, 1).data]);
      let reds = 0,
        golds = 0;
      if (box) {
        const k = n / 1080,
          d = x.getImageData(Math.round((box.cx - box.w / 2) * k), Math.round((box.cy - box.h / 2) * k), Math.round(box.w * k), Math.round(box.h * k)).data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 200 && d[i + 1] < 80 && d[i + 2] < 80) reds++;
          if (d[i] > 215 && d[i + 1] > 150 && d[i + 1] < 225 && d[i + 2] < 90) golds++;
        }
      }
      return { at, reds, golds };
    },
    { b: bytes ? [...bytes] : null, pts, box },
  );

test('add, select, reorder, copy and delete layers with the Layers list and the keyboard; undo brings them back', async ({ page }) => {
  await open(page);
  await tab(page, 'layers');
  await expect(page.locator('#layHint')).toBeVisible();
  await page.click('#addFlag');
  await page.click('#addText');
  await page.click('#addSun');
  await expect(page.locator('#layHint')).toBeHidden();
  // Top layer first; the newest is selected.
  expect(await names(page)).toEqual(['Sun', 'Text: بژی کوردستان', 'Flag sticker']);
  expect(await selected(page)).toBe(0);
  await expect(page.locator('#stage')).toHaveAttribute('aria-label', /^Sun\. Arrow keys move it/);

  // Select the flag and bring it forward twice: it is on top, and can't go higher.
  await page.locator('#lays .lay').nth(2).click();
  expect(await selected(page)).toBe(2);
  await expect(page.locator('#layDown')).toBeDisabled();
  await page.click('#layUp');
  expect(await names(page)).toEqual(['Sun', 'Flag sticker', 'Text: بژی کوردستان']);
  await page.click('#layUp');
  expect(await names(page)).toEqual(['Flag sticker', 'Sun', 'Text: بژی کوردستان']);
  expect(await selected(page)).toBe(0);
  await expect(page.locator('#layUp')).toBeDisabled();
  await page.click('#layDown');
  expect(await names(page)).toEqual(['Sun', 'Flag sticker', 'Text: بژی کوردستان']);
  await page.click('#layUp');

  // Duplicate: a second flag just above it, a little lower and to the right, selected.
  const o = await outline(page);
  await page.click('#layDup');
  expect(await names(page)).toEqual(['Flag sticker', 'Flag sticker', 'Sun', 'Text: بژی کوردستان']);
  expect(await selected(page)).toBe(0);
  const c = await outline(page);
  expect(c.cx - o.cx).toBeCloseTo(0.04 * S, 0);
  expect(c.cy - o.cy).toBeCloseTo(0.04 * S, 0);

  // Delete: gone, nothing selected, and the focus stays in the list.
  await page.click('#layDel');
  await expect(page.locator('#lays .lay')).toHaveCount(3);
  expect(await selected(page)).toBe(-1);
  await expect(page.locator('#layEd')).toBeHidden();
  await expect(page.locator('#lays .lay').first()).toBeFocused();
  await page.click('#undo');
  await expect(page.locator('#lays .lay')).toHaveCount(4);

  // On the picture: S selects the top layer, then each one below it in turn; Escape goes back to the photo.
  await page.locator('#stage').focus();
  await page.keyboard.press('s');
  expect(await selected(page)).toBe(0);
  await page.keyboard.press('s');
  expect(await selected(page)).toBe(1);
  await page.keyboard.press('Escape');
  expect(await selected(page)).toBe(-1);
  await expect(page.locator('#stage')).toHaveAttribute('aria-label', /S selects a layer\.$/);
});

test('a text layer: its own words, sized by its font, in the colours of the flag', async ({ page }) => {
  await open(page);
  await tab(page, 'layers');
  await page.click('#addText');
  await expect(page.locator('#layTextEd')).toBeVisible();
  await expect(page.locator('#layTxt')).toHaveValue('بژی کوردستان');
  await page.locator('#layTxt').fill('Newroz');
  expect(await names(page)).toEqual(['Text: Newroz']);
  const a = await outline(page);
  await page.locator('#layTxt').fill('Newroz Newroz');
  const b = await outline(page);
  // Longer words make the box wider, not the letters smaller.
  expect(b.h).toBeCloseTo(a.h, 1);
  expect(b.w).toBeGreaterThan(a.w * 1.6);
  // White at first; red turns the letters red.
  await expect(page.locator('#swatches [data-c=white]')).toHaveAttribute('aria-pressed', 'true');
  const white = await look(page, null, [], b);
  await page.click('#swatches [data-c=red]');
  await expect(page.locator('#swatches [data-c=red]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#swatches [data-c=white]')).toHaveAttribute('aria-pressed', 'false');
  await frame(page);
  const reds = await look(page, null, [], b);
  expect(reds.reds).toBeGreaterThan(white.reds + 300);
  // + makes the letters bigger, so the box keeps its shape.
  await page.locator('#stage').focus();
  await page.keyboard.press('+');
  const c = await outline(page);
  expect(c.w / b.w).toBeCloseTo(1.06, 2);
  expect(c.h / b.h).toBeCloseTo(1.06, 2);
  // Undo takes back the size, then the colour.
  await page.click('#undo');
  await page.click('#undo');
  await expect(page.locator('#swatches [data-c=white]')).toHaveAttribute('aria-pressed', 'true');
});

test('the PNG draws every layer, in the stacking order', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await addPhoto(page);
  await tab(page, 'layers');
  await page.click('#addFlag');
  const o = await outline(page);
  // A copy over it, moved back onto it and turned half a turn: the copy's green stripe lies over the first flag's red one.
  await page.click('#layDup');
  await page.locator('#stage').focus();
  for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']) await page.keyboard.press(k);
  for (let i = 0; i < 12; i++) await page.keyboard.press('Shift+BracketRight');
  const c = await outline(page);
  expect(c.cx).toBeCloseTo(o.cx, 2);
  expect(c.cy).toBeCloseTo(o.cy, 2);
  expect(Math.abs(Math.cos(c.r - o.r) + 1)).toBeLessThan(1e-3);
  // A point in the first flag's red stripe, beside its sun.
  const lx = -o.w / 4,
    ly = -o.h / 3,
    p = [(o.cx + lx * Math.cos(o.r) - ly * Math.sin(o.r)) / S, (o.cy + lx * Math.sin(o.r) + ly * Math.cos(o.r)) / S];
  // A sun and a gold text, elsewhere.
  await page.click('#addSun');
  await page.click('#addText');
  await page.click('#swatches [data-c=gold]');
  const t = await outline(page);
  expect(await names(page)).toEqual(['Text: بژی کوردستان', 'Sun', 'Flag sticker', 'Flag sticker']);

  let png = await exportFile(page, 'pngBtn');
  let px = await look(page, png.bytes, [p, [0.28, 0.28]], t);
  expect(green(px.at[0])).toBe(true); // the copy, on top
  expect(gold(px.at[1])).toBe(true); // the sun's middle
  expect(px.golds).toBeGreaterThan(300); // the text

  // Send the copy back: now the first flag is on top.
  await page.locator('#lays .lay').nth(2).click();
  await page.click('#layDown');
  expect(await names(page)).toEqual(['Text: بژی کوردستان', 'Sun', 'Flag sticker', 'Flag sticker']);
  expect(await selected(page)).toBe(3);
  png = await exportFile(page, 'pngBtn');
  px = await look(page, png.bytes, [p], t);
  expect(red(px.at[0])).toBe(true);
  expect(px.golds).toBeGreaterThan(300);

  // Without the text, that part of the picture has no gold.
  await page.locator('#lays .lay').first().click();
  await page.click('#layDel');
  await frame(page);
  expect((await look(page, null, [], t)).golds).toBeLessThan(30);
});

for (const lang of ['en', 'ckb']) {
  test(`the Layers list works on a 360 px phone (${lang}), and passes axe`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page);
    await page.selectOption('#lang', lang);
    await tab(page, 'layers');
    await expect(page.locator('#sec-layers')).toBeVisible();
    await expect(page.locator('#sec-text')).toBeHidden();
    await page.click('#addFlag');
    await page.click('#addSun');
    await page.click('#addText');
    await expect(page.locator('#lays .lay')).toHaveCount(3);
    await expect(page.locator('#layTextEd')).toBeVisible();
    // Nothing sticks out sideways, and every button and text field is big enough to tap.
    const r = await page.evaluate(() => {
      const sec = /** @type {HTMLElement} */ (document.getElementById('sec-layers')),
        b = sec.getBoundingClientRect();
      return {
        over: sec.scrollWidth - sec.clientWidth,
        page: document.documentElement.scrollWidth - innerWidth,
        bad: [...sec.querySelectorAll('button, input[type=text]')]
          .filter((e) => /** @type {HTMLElement} */ (e).offsetParent)
          .map((e) => {
            const q = e.getBoundingClientRect();
            return { id: e.id || e.className, w: Math.round(q.width), h: Math.round(q.height), out: q.left < b.left - 0.5 || q.right > b.right + 0.5 };
          })
          .filter((q) => q.out || q.w < 40 || q.h < 40),
      };
    });
    expect(r.over).toBe(0);
    expect(r.page).toBe(0);
    expect(r.bad).toEqual([]);
    expect(await seriousProblems(page)).toEqual([]);
  });
}
