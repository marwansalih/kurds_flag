// @ts-check
// Issue #11: only the third-party requests listed in PRIVACY.md; self-hosted fonts; no Claude hook;
// analytics limited to page views and saves; the in-app privacy note.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect, open, FIX, LANGS, exportFile } = require('./helpers');

test('on GitHub Pages, the only other sites contacted are GoatCounter', async ({ page }) => {
  const hosts = new Set();
  page.on('request', (r) => hosts.add(new URL(r.url()).host));
  const ns = 'p' + Math.random().toString(36).slice(2, 8);
  await page.goto(`/h/${ns}/`);
  await expect(page.locator('.sty')).toHaveCount(10);
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await exportFile(page, 'pngBtn');
  await page.waitForTimeout(500);
  const others = [...hosts].filter((h) => h !== 'localhost:4173').sort();
  expect(
    others.every((h) => h === 'gc.zgo.at' || h === 'kurdsflag.goatcounter.com'),
    others.join(', '),
  ).toBe(true);
});

test('fonts come from this site and cover Kurdish and Arabic', async ({ page }) => {
  const fontHosts = new Set();
  page.on('request', (r) => {
    if (r.resourceType() === 'font') fontHosts.add(new URL(r.url()).host);
  });
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => [document.fonts.check('700 20px Rubik', 'Kurdistan'), document.fonts.check('700 20px Vazirmatn', 'بژی کوردستان ڕێ ڵ ۆ ڤ')]),
  ).toEqual([true, true]);
  expect([...fontHosts]).toEqual(['localhost:4173']);
});

test('every Kurdish and Arabic character the app uses is in the self-hosted font (#35)', async ({ page }) => {
  // All Arabic-script characters in the app's source: interface strings and frame texts in every language.
  const html = ['index.html', 'app.js', 'i18n/ckb.json', 'i18n/bdn.json', 'i18n/ar.json', 'i18n/en.json']
    .map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))
    .join('\n');
  const chars = [...new Set(html.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC]/g))].join('');
  expect(chars.length).toBeGreaterThan(40);
  await open(page);
  await page.evaluate(() => document.fonts.load('400 40px Vazirmatn', 'ب'));
  // A character missing from Vazirmatn falls back to different fonts in these two stacks, so its widths differ.
  const missing = await page.evaluate((chars) => {
    const x = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d'));
    const w = (f, c) => {
      x.font = `40px ${f}`;
      return x.measureText(c).width;
    };
    return [...chars].filter((c) => w('Vazirmatn, serif', c) !== w('Vazirmatn, monospace', c));
  }, chars);
  expect(missing).toEqual([]);
});

test('the public page has no Claude-specific code', async ({ request }) => {
  for (const f of ['index.html', 'app.js', 'app.css', 'sw.js']) expect(await (await request.get(f)).text(), f).not.toMatch(/claude/i);
});

test('analytics record saves only', async ({ page }) => {
  await open(page, () => {
    // @ts-ignore
    window.__events = [];
    // @ts-ignore
    window.goatcounter = { count: (e) => window.__events.push(e.path) };
  });
  await page.selectOption('#lang', 'ckb');
  await page.click('.sty[data-s=ring]');
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await exportFile(page, 'pngBtn');
  // @ts-ignore
  expect(await page.evaluate(() => window.__events)).toEqual(['save-png']);
});

for (const lang of Object.keys(LANGS)) {
  test(`privacy note in ${lang}`, async ({ page }) => {
    await open(page);
    await page.selectOption('#lang', lang);
    await page.click('#privBtn');
    const d = page.locator('#privHelp');
    await expect(d).toBeVisible();
    await expect(d).toContainText('GoatCounter');
    for (const li of await d.locator('li').all()) expect((await li.textContent())?.trim().length).toBeGreaterThan(20);
    await page.keyboard.press('Escape');
    await expect(d).toBeHidden();
  });
}
