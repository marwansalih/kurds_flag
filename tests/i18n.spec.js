// @ts-check
// Issue #15, step 2: translations live in i18n/<language>.json and are loaded at start-up.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect, open, LANGS } = require('./helpers');

const read = (l) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', `${l}.json`), 'utf8'));
const en = read('en');

for (const l of Object.keys(LANGS).filter((x) => x !== 'en')) {
  test(`${l} has exactly the English keys, the same kinds of values and the same placeholders`, () => {
    const s = read(l);
    expect(Object.keys(s).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(Array.isArray(s[k]), `${k}: list or text`).toBe(Array.isArray(en[k]));
      if (Array.isArray(en[k])) {
        expect(s[k].length, `${k}: number of items`).toBe(en[k].length);
        continue;
      }
      expect(s[k].trim(), `${k} is empty`).not.toBe('');
      expect(s[k].match(/\{\w+\}/g) || [], `${k}: placeholders`).toEqual(en[k].match(/\{\w+\}/g) || []);
    }
  });
}

test('the preloaded translation files are used, not downloaded twice', async ({ page }) => {
  const got = [];
  page.on('request', (r) => {
    if (r.url().includes('/i18n/')) got.push(r.url().split('/').pop());
  });
  const warnings = [];
  page.on('console', (m) => {
    if (m.type() === 'warning' && /preload/i.test(m.text())) warnings.push(m.text());
  });
  await open(page);
  await page.waitForTimeout(3500); // Chromium warns about an unused preload after about 3 s
  expect(got.sort()).toEqual(
    Object.keys(LANGS)
      .map((l) => `${l}.json`)
      .sort(),
  );
  expect(warnings).toEqual([]);
});

test('a language file that fails to load falls back to English text', async ({ page }, info) => {
  // @ts-ignore
  info.allowedErrors = [/Failed to load resource/];
  await page.route('**/i18n/ckb.json', (r) => r.fulfill({ status: 404, body: '' }));
  await open(page);
  await page.selectOption('#lang', 'ckb');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#pngBtn')).toHaveText(en.picture);
});

// Issue #22: Kurmanji letters such as ş and ç are drawn with the self-hosted Rubik, from its Latin Extended subset.
test('Kurmanji uses the self-hosted font for its letters', async ({ page }) => {
  await open(page);
  await page.selectOption('#lang', 'kmr');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  const faces = await page.evaluate(async () => {
    await document.fonts.load('800 20px Rubik', 'ş');
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Rubik').map((f) => ({ range: f.unicodeRange, status: f.status }));
  });
  const ext = faces.find((f) => /U\+100-2BA/i.test(f.range));
  expect(ext, 'the Latin Extended face is declared').toBeTruthy();
  expect(ext?.status).toBe('loaded');
});
