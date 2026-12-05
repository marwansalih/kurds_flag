// @ts-check
// Issue #11: only the third-party requests listed in PRIVACY.md; self-hosted fonts; no Claude hook;
// analytics limited to page views and saves; the in-app privacy note.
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
  expect(others.every((h) => h === 'gc.zgo.at' || h === 'kurdsflag.goatcounter.com'), others.join(', ')).toBe(true);
});

test('fonts come from this site and cover Kurdish and Arabic', async ({ page }) => {
  const fontHosts = new Set();
  page.on('request', (r) => { if (r.resourceType() === 'font') fontHosts.add(new URL(r.url()).host); });
  await open(page);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => [document.fonts.check('700 20px Rubik', 'Kurdistan'), document.fonts.check('700 20px Rubik', 'بژی کوردستان ڕێ ڵ ۆ ڤ')]))
    .toEqual([true, true]);
  expect([...fontHosts]).toEqual(['localhost:4173']);
});

test('the public page has no Claude-specific code', async ({ request }) => {
  const html = await (await request.get('index.html')).text();
  expect(html).not.toMatch(/claude/i);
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
