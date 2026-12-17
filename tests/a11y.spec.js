// @ts-check
// Issue #13: result dialog focus, progress and result announcements, tabs keyboard pattern, keyboard-only flow.
const path = require('node:path');
const fs = require('node:fs');
const { test, expect, open, addPhoto, FIX, setAnimate, seriousProblems, tab } = require('./helpers');

test.beforeEach(({ page }) => open(page));

const active = (page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
const inSheet = (page) => page.evaluate(() => !!document.getElementById('ov')?.contains(document.activeElement));

test('the result dialog takes focus, keeps it inside, and returns it on Escape', async ({ page }) => {
  await addPhoto(page);
  await page.focus('#pngBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ovSave')).toBeEnabled();
  await expect(page.locator('#ovSave')).toBeFocused(); // the result is ready: focus on Save
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await inSheet(page), `Tab ${i + 1} stays in the dialog (on ${await active(page)})`).toBe(true);
  }
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Shift+Tab');
    expect(await inSheet(page), `Shift+Tab ${i + 1} stays in the dialog`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#ov')).not.toHaveClass(/\bon\b/);
  await expect(page.locator('#pngBtn')).toBeFocused();
});

test('closing with the Close button also returns focus', async ({ page }) => {
  await addPhoto(page);
  await page.focus('#storyBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ovSave')).toBeFocused();
  await page.click('#ovClose');
  await expect(page.locator('#storyBtn')).toBeFocused();
});

test('export progress is exposed and the result is announced', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await setAnimate(page, true);
  const values = page.evaluate(
    () =>
      new Promise((resolve) => {
        const seen = [];
        let opened = false;
        const bar = /** @type {HTMLElement} */ (document.getElementById('bar'));
        new MutationObserver(() => seen.push(Number(bar.getAttribute('aria-valuenow')))).observe(bar, { attributeFilter: ['aria-valuenow'] });
        const t = setInterval(() => {
          opened ||= !!document.getElementById('ov')?.classList.contains('on');
          if (opened && !(/** @type {HTMLButtonElement} */ (document.getElementById('ovSave')).disabled)) {
            clearInterval(t);
            resolve(seen);
          }
        }, 20);
      }),
  );
  await page.click('#gifBtn');
  await expect(page.locator('#ov')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#bar')).toHaveAttribute('role', 'progressbar');
  const seen = await values;
  expect(seen.length).toBeGreaterThan(5);
  expect(Math.max(...seen)).toBe(100);
  await expect(page.locator('#ov')).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#ovMsg')).toHaveAttribute('role', 'status');
  await expect(page.locator('#ovMsg')).not.toBeEmpty();
});

test('no serious accessibility problems with the result dialog open', async ({ page }) => {
  await addPhoto(page);
  await page.click('#pngBtn');
  await expect(page.locator('#ovSave')).toBeEnabled();
  expect(await seriousProblems(page)).toEqual([]);
});

test('no serious accessibility problems in the video set-up (Kurmanji)', async ({ page }) => {
  await page.selectOption('#lang', 'kmr');
  await addPhoto(page);
  await setAnimate(page, true);
  await page.click('#vidBtn');
  await expect(page.locator('#ovRec')).toBeFocused();
  await expect(page.locator('#vsizes')).toHaveAttribute('aria-label', /\S/);
  expect(await seriousProblems(page)).toEqual([]);
});

test('no serious accessibility problems with the share size switcher open (Sorani)', async ({ page }) => {
  await page.selectOption('#lang', 'ckb');
  await addPhoto(page);
  await page.click('#storyBtn');
  await expect(page.locator('#ovSave')).toBeEnabled();
  await page.click('#sizes [data-k=cover]');
  await expect(page.locator('#sizes [data-k=cover]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#ovSave')).toBeEnabled();
  await expect(page.locator('#sizes')).toHaveAttribute('aria-label', /\S/);
  expect(await seriousProblems(page)).toEqual([]);
});

for (const [lang, next, prev] of [
  ['en', 'ArrowRight', 'ArrowLeft'],
  ['ar', 'ArrowLeft', 'ArrowRight'],
]) {
  test(`More options unfolds tabs that follow the tabs pattern (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.selectOption('#lang', lang);
    // Folded at first: the frames and Save are all there is.
    await expect(page.locator('#moreBtn')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#moreBtn')).toHaveAttribute('aria-controls', 'moreBox');
    await expect(page.locator('#moreBox')).toBeHidden();
    await expect(page.locator('#sec-frame')).toBeVisible();
    await page.click('#moreBtn');
    await expect(page.locator('#moreBtn')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#moreBox')).toBeVisible();
    const tabIndexes = () => page.locator('.tab').evaluateAll((t) => t.map((x) => /** @type {HTMLElement} */ (x).tabIndex));
    expect(await tabIndexes()).toEqual([0, -1, -1, -1]);
    await expect(page.locator('#tab-text')).toHaveAttribute('aria-selected', 'true');
    await page.focus('#tab-text');
    await page.keyboard.press(next);
    await expect(page.locator('#tab-adjust')).toBeFocused();
    await expect(page.locator('#tab-adjust')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#sec-adjust')).toBeVisible();
    await expect(page.locator('#sec-text')).toBeHidden();
    await expect(page.locator('#sec-frame')).toBeVisible(); // the frames never fold away
    expect(await tabIndexes()).toEqual([-1, 0, -1, -1]);
    await page.keyboard.press('End');
    await expect(page.locator('#tab-moments')).toBeFocused();
    await page.keyboard.press(next); // wraps around
    await expect(page.locator('#tab-text')).toBeFocused();
    await page.keyboard.press(prev);
    await expect(page.locator('#tab-moments')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('#tab-text')).toHaveAttribute('aria-selected', 'true');
    for (const t of ['text', 'adjust', 'layers', 'moments']) await expect(page.locator(`#sec-${t}`)).toHaveAttribute('aria-labelledby', `tab-${t}`);
    // Folding it again hides the tabs.
    await page.click('#moreBtn');
    await expect(page.locator('#moreBtn')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#moreBox')).toBeHidden();
  });
}

test('keyboard only: choose a photo, pick a frame and save the picture', async ({ page }) => {
  // Tab from the top of the page to the start button on the picture.
  const reach = async (sel, max = 60) => {
    for (let i = 0; i < max; i++) {
      if (await page.evaluate((s) => document.activeElement?.matches(s), sel)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error(`could not reach ${sel} with Tab`);
  };
  // Listen first: Playwright turns on file-chooser interception asynchronously.
  const choosing = page.waitForEvent('filechooser');
  await reach('#addPill');
  await page.keyboard.press('Enter');
  const chooser = await choosing;
  await chooser.setFiles(path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  // The start button gives way to the camera button, which keeps the focus, and Save shows.
  await expect(page.locator('#chgPill')).toBeFocused();
  await expect(page.locator('#pngBtn')).toBeVisible();
  await reach('.sty[data-s=ring]');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sty[data-s=ring]')).toHaveAttribute('aria-pressed', 'true');
  await reach('#pngBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ovSave')).toBeFocused();
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(
    fs
      .readFileSync(/** @type {string} */ (await download.path()))
      .subarray(1, 4)
      .toString(),
  ).toBe('PNG');
  await page.keyboard.press('Escape');
  await expect(page.locator('#pngBtn')).toBeFocused();
});

// Issue #13: moving the photo with the keyboard, Fit, and redo.
const pos = (page) =>
  page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const cv = /** @type {HTMLCanvasElement} */ (document.getElementById('cv'));
    const d = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')).getImageData(0, 0, cv.width, cv.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) >>> 0;
    return h;
  });

/** A photo with detail, so moving it changes the picture (the fixture photo is one flat colour). */
async function detailedPhoto(page) {
  const b64 = await page.evaluate(async () => {
    const c = new OffscreenCanvas(800, 600);
    const x = /** @type {OffscreenCanvasRenderingContext2D} */ (c.getContext('2d'));
    const g = x.createLinearGradient(0, 0, 800, 600);
    g.addColorStop(0, '#c33');
    g.addColorStop(0.5, '#3a6');
    g.addColorStop(1, '#36c');
    x.fillStyle = g;
    x.fillRect(0, 0, 800, 600);
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let s = '';
    for (const v of bytes) s += String.fromCharCode(v);
    return btoa(s);
  });
  await page.setInputFiles('#file', { name: 'detail.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
  await expect(page.locator('#media')).toContainText('detail.png');
}

test('arrow keys move the photo, + zooms, 0 fits it again', async ({ page }) => {
  await detailedPhoto(page);
  await expect(page.locator('#busyTag')).toBeHidden({ timeout: 20_000 });
  await tab(page, 'adjust');
  if (await page.locator('#fit').isEnabled()) await page.click('#fit'); // face centring may have zoomed in; start from the fitted photo
  await expect(page.locator('#fit')).toBeDisabled();
  const fitted = await pos(page);
  await page.focus('#stage');
  await page.keyboard.press('ArrowRight');
  const moved = await pos(page);
  expect(moved).not.toBe(fitted);
  await expect(page.locator('#fit')).toBeEnabled();
  await page.keyboard.press('Shift+ArrowUp');
  await page.keyboard.press('+');
  await page.keyboard.press('+');
  await expect(page.locator('#zoom')).toHaveValue('110');
  await page.keyboard.press('-');
  await expect(page.locator('#zoom')).toHaveValue('105');
  await page.keyboard.press('0');
  await expect(page.locator('#zoom')).toHaveValue('100');
  expect(await pos(page)).toBe(fitted);
  await expect(page.locator('#fit')).toBeDisabled();
  await expect(page.locator('#stage')).toHaveAttribute('aria-label', /Arrow keys/);
});

test('the Fit button resets only position and zoom', async ({ page }) => {
  await tab(page, 'adjust');
  await page.locator('#size').fill('20');
  await page.focus('#stage');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('+');
  await page.click('#fit');
  await expect(page.locator('#zoom')).toHaveValue('100');
  await expect(page.locator('#size')).toHaveValue('20'); // frame size kept
});

test('undo and redo, with buttons and keys', async ({ page }) => {
  await expect(page.locator('#redo')).toBeDisabled();
  await page.click('.sty[data-s=ring]');
  await page.click('.sty[data-s=sun]');
  const pressed = () => page.locator('.sty[aria-pressed=true]').getAttribute('data-s');
  await page.click('#undo');
  expect(await pressed()).toBe('ring');
  await expect(page.locator('#redo')).toBeEnabled();
  await page.click('#redo');
  expect(await pressed()).toBe('sun');
  await expect(page.locator('#redo')).toBeDisabled();
  await page.keyboard.press('Control+z');
  expect(await pressed()).toBe('ring');
  await page.keyboard.press('Control+Shift+Z');
  expect(await pressed()).toBe('sun');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+y');
  expect(await pressed()).toBe('sun');
  // A new change after undo clears the redo history.
  await page.keyboard.press('Control+z');
  await page.click('.sty[data-s=arc]');
  await expect(page.locator('#redo')).toBeDisabled();
});
