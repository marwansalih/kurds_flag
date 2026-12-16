// @ts-check
// Issue #19, part 2: the video trim strip. Pictures of the clip, a start and an end handle (range inputs, so the keyboard
// works), at least 1 s kept, the window and the playhead drawn over the strip, mirrored in right-to-left languages.
const path = require('node:path');
const { test, expect, open, FIX, seriousProblems, tab } = require('./helpers');

/** @param {import('@playwright/test').Page} page */
async function addClip(page) {
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  await tab(page, 'adjust');
  await expect(page.locator('#trim')).toBeVisible();
}

/** Whether each of the strip's 8 cells has a picture in its middle. @param {import('@playwright/test').Page} page */
const cellsDrawn = (page) =>
  page.evaluate(() => {
    const c = /** @type {HTMLCanvasElement} */ (document.getElementById('stripCv')),
      x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    return Array.from({ length: 8 }, (_, i) => x.getImageData(Math.floor(((i + 0.5) * c.width) / 8), c.height >> 1, 1, 1).data[3] > 0);
  });

/** The left and right edges of an element, relative to the strip's width (0 to 1). @param {import('@playwright/test').Page} page @param {string} id */
const span = (page, id) =>
  page.evaluate((id) => {
    const s = /** @type {HTMLElement} */ (document.getElementById('strip')).getBoundingClientRect(),
      r = /** @type {HTMLElement} */ (document.getElementById(id)).getBoundingClientRect();
    return [(r.left - s.left) / s.width, (r.right - s.left) / s.width];
  }, id);

test('the trim strip shows pictures of the clip, and its handles set the start and the end', async ({ page }) => {
  await open(page);
  await addClip(page);
  await expect.poll(() => cellsDrawn(page), { timeout: 10_000 }).toEqual(Array(8).fill(true));
  const d = await page.evaluate(() => /** @type {HTMLVideoElement} */ (document.getElementById('vid')).duration);
  // The whole clip (it is shorter than 15 s) is kept at first.
  await expect(page.locator('#vStart')).toHaveValue('0');
  await expect(page.locator('#vEnd')).toHaveValue(String(Math.round(d * 10) / 10));
  await expect(page.locator('#vStart')).toHaveAccessibleName('Start');
  await expect(page.locator('#vEnd')).toHaveAccessibleName('End');
  await expect(page.locator('#vStart')).toHaveAttribute('aria-valuetext', '0:00');
  // Handles: the end moves on its own; the start can't come closer than 1 s to it.
  await page.locator('#vEnd').fill('2.5');
  await expect(page.locator('#vEnd')).toHaveValue('2.5');
  await expect(page.locator('#vEndV')).toHaveText('0:03');
  await page.locator('#vStart').fill('2.4');
  await expect(page.locator('#vStart')).toHaveValue('1.5');
  await expect(page.locator('#vLenV')).toHaveText('1 s');
  // The window between the handles: shaded outside, framed inside, in the right place.
  const [l, r] = await span(page, 'win');
  expect(l).toBeCloseTo(1.5 / d, 2);
  expect(r).toBeCloseTo(2.5 / d, 2);
  // The keyboard moves a handle by 0.1 s.
  await page.locator('#vEnd').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#vEnd')).toHaveValue('2.6');
  // The playhead stays inside the kept part while the clip loops.
  await page.waitForTimeout(1200);
  const [h] = await span(page, 'head');
  expect(h).toBeGreaterThan(1.5 / d - 0.03);
  expect(h).toBeLessThan(2.6 / d + 0.03);
});

test('the trim strip is mirrored in Arabic, and passes axe', async ({ page }) => {
  await open(page);
  await page.selectOption('#lang', 'ar');
  await addClip(page);
  await expect.poll(() => cellsDrawn(page), { timeout: 10_000 }).toEqual(Array(8).fill(true));
  const d = await page.evaluate(() => /** @type {HTMLVideoElement} */ (document.getElementById('vid')).duration);
  await page.locator('#vEnd').fill('2');
  // The start of the clip is on the right: the kept part runs from the right edge.
  const [l, r] = await span(page, 'win');
  expect(r).toBeCloseTo(1, 2);
  expect(l).toBeCloseTo(1 - 2 / d, 2);
  // The first picture is in the rightmost cell: the same as the leftmost cell in English.
  const cell = (/** @type {number} */ i) =>
    page.evaluate((i) => {
      const c = /** @type {HTMLCanvasElement} */ (document.getElementById('stripCv'));
      const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
      return Array.from(x.getImageData(Math.floor(((i + 0.5) * c.width) / 8), c.height >> 1, 1, 1).data);
    }, i);
  const rightmost = await cell(7);
  await page.selectOption('#lang', 'en');
  const leftmost = await cell(0);
  // The cells can differ by a pixel in width, so the colours may differ slightly.
  expect(Math.max(...leftmost.map((v, i) => Math.abs(v - rightmost[i])))).toBeLessThan(12);
  await page.selectOption('#lang', 'ar');
  expect(await seriousProblems(page)).toEqual([]);
});

test('choosing a photo after a clip stops reading pictures, without errors', async ({ page }) => {
  await open(page);
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  // Right away, while the strip may still be reading pictures.
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await expect(page.locator('#trim')).toBeHidden();
  await page.waitForTimeout(1000);
});
