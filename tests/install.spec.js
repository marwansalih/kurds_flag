// @ts-check
// Issue #10: install guidance on iPhone, the browser's own prompt elsewhere, nothing once installed.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect, open, devices } = require('./helpers');

const iPhone = devices['iPhone 13'];
const IPHONE = { userAgent: iPhone.userAgent, viewport: iPhone.viewport, isMobile: true, hasTouch: true };
const INSTAGRAM_UA = iPhone.userAgent + ' Instagram 300.0.0.0';

test.describe('iPhone Safari', () => {
  test.use(IPHONE);

  test('shows the guide from the Install button, and "Got it" dismisses it for good', async ({ page }) => {
    await open(page);
    await expect(page.locator('#install')).toBeVisible();
    await page.click('#install');
    const help = page.locator('#iosHelp');
    await expect(help).toBeVisible();
    await expect(help).toContainText('Add to Home Screen');
    await expect(page.locator('#iosApp')).toBeHidden();
    await page.click('#iosOk');
    await expect(help).toBeHidden();
    await expect(page.locator('#install')).toBeHidden();
    await page.reload();
    await expect(page.locator('.sty').first()).toBeVisible();
    await expect(page.locator('#install')).toBeHidden();
  });

  test('Escape also closes the guide', async ({ page }) => {
    await open(page);
    await page.click('#install');
    await page.keyboard.press('Escape');
    await expect(page.locator('#iosHelp')).toBeHidden();
  });

  test('nothing shows when already installed', async ({ page }) => {
    await open(page, () => Object.defineProperty(navigator, 'standalone', { value: true }));
    await expect(page.locator('#install')).toBeHidden();
  });
});

test.describe('Instagram in-app browser on iPhone', () => {
  test.use({ ...IPHONE, userAgent: INSTAGRAM_UA });
  test('the guide first says to open the page in Safari', async ({ page }) => {
    await open(page);
    await page.click('#install');
    await expect(page.locator('#iosApp')).toBeVisible();
    await expect(page.locator('#iosApp')).toContainText('Open in browser');
  });
});

test('Android and desktop Chrome: the browser prompt is used', async ({ page }) => {
  await open(page);
  await expect(page.locator('#install')).toBeHidden();
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt');
    // @ts-ignore
    e.prompt = () => {
      window.__prompted = true;
    };
    // @ts-ignore
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    dispatchEvent(e);
  });
  await expect(page.locator('#install')).toBeVisible();
  await page.click('#install');
  // @ts-ignore
  expect(await page.evaluate(() => window.__prompted)).toBe(true);
  await expect(page.locator('#install')).toBeHidden();
  await expect(page.locator('#iosHelp')).toBeHidden();
});

test('the manifest is complete and its screenshots match their sizes', async ({ request }) => {
  const m = await (await request.get('manifest.webmanifest')).json();
  expect(m).toMatchObject({ id: './', display: 'standalone', start_url: './' });
  for (const s of [...m.icons, ...m.screenshots]) {
    const b = fs.readFileSync(path.join(__dirname, '..', s.src));
    expect(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, s.src).toBe(s.sizes);
  }
  expect(m.screenshots.map((s) => s.form_factor).sort()).toEqual(['narrow', 'wide']);
});
