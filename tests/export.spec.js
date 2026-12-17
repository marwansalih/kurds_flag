// @ts-check
// Issue #4: photo exports match the preview exactly and have the right layout.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect, open, addPhoto, FIX, STYLES, LANGS, exportFile, tab } = require('./helpers');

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
  await tab(page, 'adjust');
  await page.locator('.sw:has(#enh)').click();
  await tab(page, 'text');
  await page.locator('.sw:has(#useText)').click();
  await tab(page, 'adjust');
  await page.locator('#alpha').fill('40');
  const { bytes } = await exportFile(page, 'pngBtn');
  expect((await decode(page, bytes)).hash).toBe(await previewHash(page));
});

for (const lang of Object.keys(LANGS)) {
  test(`Story layout in ${lang}`, async ({ page }) => {
    await page.selectOption('#lang', lang);
    await addPhoto(page);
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

// Issue #21: the Story sheet switches to a 4:5 post and a Facebook cover, each at its exact size, in every language.
// The cover is mirrored in right-to-left languages, so the picture circle moves to the other side.
for (const lang of Object.keys(LANGS)) {
  test(`post and Facebook cover sizes and layout in ${lang}`, async ({ page }) => {
    await page.selectOption('#lang', lang);
    await addPhoto(page);
    await page.click('#storyBtn');
    await expect(page.locator('#ovSave')).toBeEnabled();
    await expect(page.locator('#sizes [data-k=story]')).toHaveAttribute('aria-pressed', 'true');
    const rtl = LANGS[lang] === 'rtl';
    /** @type {[string, number, number, number, number, number][]} kind, width, height, and the picture circle's centre and radius */
    const sizes = [
      ['post', 1080, 1350, 540, 660, 306],
      ['cover', 1640, 624, rtl ? 540 : 1100, 312, 198],
    ];
    for (const [k, w, h, cx, cy, r] of sizes) {
      const btn = page.locator(`#sizes [data-k=${k}]`);
      await btn.click();
      await expect(btn).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#ovSave')).toBeEnabled();
      await expect(btn).toBeFocused(); // switching keeps focus on the switcher
      await expect(page.locator('#ovImg')).toHaveClass(new RegExp(k));
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
      expect(download.suggestedFilename()).toBe(`kurdistan-${k}.png`);
      const bytes = fs.readFileSync(/** @type {string} */ (await download.path()));
      // Points: top stripe (red), bottom stripe (green), the white ring just outside the picture.
      const png = await decode(page, bytes, [
        [20, 20],
        [20, h - 20],
        [cx, cy - r - 3],
      ]);
      expect({ w: png.w, h: png.h }, k).toEqual({ w, h });
      const [top, bottom, ring] = png.samples;
      expect(top[0], `${k}: red top`).toBeGreaterThan(200);
      expect(top[1]).toBeLessThan(80);
      expect(bottom[1], `${k}: green bottom`).toBeGreaterThan(110);
      expect(bottom[0]).toBeLessThan(80);
      expect(ring, `${k}: white ring`).toEqual([255, 255, 255]);
    }
    // Opening it again starts from the Story.
    await page.click('#ovClose');
    await page.click('#storyBtn');
    await expect(page.locator('#ovSave')).toBeEnabled();
    await expect(page.locator('#sizes [data-k=story]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#ovT')).toHaveText(await page.locator('#sizes [data-k=story]').innerText());
  });
}

test('share image texts fit their stripes in every language, without dropping words', async ({ page }) => {
  const problems = await page.evaluate(async (langs) => {
    const { layout, fitTitle, SHARE_KINDS } = await import('./src/story.js');
    const { font } = await import('./src/draw.js');
    const c = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d'));
    const out = [];
    for (const [lang, dir] of Object.entries(langs)) {
      const s = await (await fetch(`./i18n/${lang}.json`)).json();
      for (const kind of SHARE_KINDS) {
        const L = layout(kind, dir === 'rtl'),
          T = L.title,
          stripe = L.H / 3;
        await document.fonts.load(font(T.size), s.storyTitle);
        await document.fonts.load(font(L.cta.size), s.storyCta);
        c.direction = /** @type {CanvasDirection} */ (dir);
        const { size, lines } = fitTitle(c, s.storyTitle, T),
          lh = (T.lh * size) / T.size,
          top = T.y - ((lines.length - 1) * lh) / 2 - size / 2,
          bottom = T.y + ((lines.length - 1) * lh) / 2 + size / 2;
        const where = `${lang} ${kind}`;
        if (lines.join(' ') !== s.storyTitle) out.push(`${where}: title words dropped`);
        if (lines.length > T.lines) out.push(`${where}: ${lines.length} title lines`);
        if (size < T.size * 0.7) out.push(`${where}: title shrank to ${size}px`);
        if (lines.some((ln) => c.measureText(ln).width > T.maxW)) out.push(`${where}: a title line is too wide`);
        if (top < 0 || bottom > stripe) out.push(`${where}: title leaves the top stripe (${top}–${bottom})`);
        c.font = font(L.cta.size);
        if (c.measureText(s.storyCta).width > T.maxW) out.push(`${where}: call to action too wide`);
      }
    }
    return out;
  }, LANGS);
  expect(problems).toEqual([]);
});

// Golden images of the curved frame text (self-hosted font, so stable across machines).
// Update after an intended change with: npx playwright test tests/export.spec.js --update-snapshots
// Kurdish and Arabic text uses Vazirmatn, which has every Kurdish letter, so all four languages are stable (#35).
for (const lang of Object.keys(LANGS)) {
  test(`curved text renders correctly in ${lang}`, async ({ page }) => {
    await page.selectOption('#lang', lang);
    await page.click('.sty[data-s=flagday]');
    await page.evaluate(() => document.fonts.ready);
    // The start button on the picture is hidden, so the image is the drawing alone.
    await page.locator('#addPill').evaluate((e) => (e.hidden = true));
    await expect(page.locator('#cv')).toHaveScreenshot(`flagday-${lang}.png`, { maxDiffPixelRatio: 0.002 });
  });
}
