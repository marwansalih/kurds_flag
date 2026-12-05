// @ts-check
// Issue #4: photo exports match the preview exactly and have the right layout.
const path = require('node:path');
const { test, expect, open, FIX, STYLES, LANGS, exportFile } = require('./helpers');

test.beforeEach(({ page }) => open(page));

/** Decodes a PNG in the browser and returns its RGBA pixels as a hash plus a few samples. */
const decode = (page, bytes, points = []) =>
  page.evaluate(
    async ([b64, points]) => {
      const bin = atob(b64),
        u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const bmp = await createImageBitmap(new Blob([u], { type: 'image/png' }));
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const x = /** @type {OffscreenCanvasRenderingContext2D} */ (c.getContext('2d'));
      x.drawImage(bmp, 0, 0);
      const d = x.getImageData(0, 0, bmp.width, bmp.height).data;
      let h = 0;
      for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0;
      const at = ([px, py]) => {
        const i = (py * bmp.width + px) * 4;
        return [d[i], d[i + 1], d[i + 2]];
      };
      return { w: bmp.width, h: bmp.height, hash: h, samples: points.map(at) };
    },
    [bytes.toString('base64'), points],
  );

const previewHash = (page) =>
  page.evaluate(() => {
    const cv = /** @type {HTMLCanvasElement} */ (document.getElementById('cv'));
    const d = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')).getImageData(0, 0, cv.width, cv.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0;
    return h;
  });

test('the PNG is exactly the preview, for every frame', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  for (const s of STYLES) {
    await page.click(`.sty[data-s=${s}]`);
    const { bytes } = await exportFile(page, 'pngBtn');
    const png = await decode(page, bytes);
    expect({ w: png.w, h: png.h }).toEqual({ w: 1080, h: 1080 });
    expect(png.hash, `${s}: export matches preview`).toBe(await previewHash(page));
  }
});

test('the PNG matches the preview with Enhance, text off and flag strength changed', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await page.click('.sty[data-s=ring]');
  await page.locator('.sw:has(#enh)').click();
  await page.locator('.sw:has(#useText)').click();
  await page.locator('#alpha').fill('40');
  const { bytes } = await exportFile(page, 'pngBtn');
  expect((await decode(page, bytes)).hash).toBe(await previewHash(page));
});

for (const lang of Object.keys(LANGS)) {
  test(`Story layout in ${lang}`, async ({ page }) => {
    await page.selectOption('#lang', lang);
    // Points: top stripe (red), bottom stripe (green), circle centre (photo), white ring edge.
    const { bytes } = await exportFile(page, 'storyBtn');
    const png = await decode(page, bytes, [
      [20, 20],
      [20, 1900],
      [540, 960],
      [540, 960 - 457],
    ]);
    expect({ w: png.w, h: png.h }).toEqual({ w: 1080, h: 1920 });
    const [top, bottom, , ring] = png.samples;
    expect(top[0]).toBeGreaterThan(200); // red
    expect(top[1]).toBeLessThan(80);
    expect(bottom[1]).toBeGreaterThan(110); // green
    expect(bottom[0]).toBeLessThan(80);
    expect(ring).toEqual([255, 255, 255]); // white edge around the photo
  });
}

// Golden images of the curved frame text (self-hosted font, so stable across machines).
// Update after an intended change with: npx playwright test tests/export.spec.js --update-snapshots
// Kurdish and Arabic text uses Vazirmatn, which has every Kurdish letter, so all four languages are stable (#35).
for (const lang of Object.keys(LANGS)) {
  test(`curved text renders correctly in ${lang}`, async ({ page }) => {
    await page.selectOption('#lang', lang);
    await page.click('.sty[data-s=flagday]');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('#cv')).toHaveScreenshot(`flagday-${lang}.png`, { maxDiffPixelRatio: 0.002, mask: [page.locator('#addPill')] });
  });
}
