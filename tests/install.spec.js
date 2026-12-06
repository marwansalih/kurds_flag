// @ts-check
// Issue #10: install guidance on iPhone, the browser's own prompt elsewhere, nothing once installed.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect, open, devices, LANGS } = require('./helpers');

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

// Narrow phones: with the Install button showing, the title stays clear of the buttons and never breaks inside a word,
// in every language. The button shows only its icon there and keeps its name for screen readers.
for (const width of [280, 320, 360, 390]) {
  test(`the header fits a ${width}px phone in every language`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page);
    await page.evaluate(() => {
      /** @type {HTMLElement} */ (document.getElementById('install')).hidden = false;
    });
    for (const lang of Object.keys(LANGS)) {
      await page.selectOption('#lang', lang);
      const fit = await page.evaluate(async () => {
        await document.fonts.ready;
        const h1 = /** @type {HTMLElement} */ (document.querySelector('header h1'));
        const box = (/** @type {string} */ s) => /** @type {Element} */ (document.querySelector(s)).getBoundingClientRect();
        const apart = (/** @type {DOMRect} */ a, /** @type {DOMRect} */ b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5;
        const spills = () => h1.scrollWidth > h1.clientWidth + 1;
        const inside = spills();
        h1.style.overflowWrap = 'normal';
        const wordBroken = spills();
        h1.style.overflowWrap = '';
        return {
          titleSpills: inside,
          wordBroken,
          clearOfInstall: apart(box('header h1'), box('#install')),
          clearOfLanguage: apart(box('header h1'), box('.langw')),
          scrollsSideways: document.documentElement.scrollWidth > innerWidth,
          installNamed: !!document.getElementById('install')?.getAttribute('aria-label'),
        };
      });
      expect(fit, lang).toEqual({
        titleSpills: false,
        wordBroken: false,
        clearOfInstall: true,
        clearOfLanguage: true,
        scrollsSideways: false,
        installNamed: true,
      });
    }
  });
}

test('the manifest is complete and its screenshots match their sizes', async ({ request }) => {
  const m = await (await request.get('manifest.webmanifest')).json();
  expect(m).toMatchObject({ id: './', display: 'standalone', start_url: './' });
  for (const s of [...m.icons, ...m.screenshots]) {
    const b = fs.readFileSync(path.join(__dirname, '..', s.src));
    expect(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, s.src).toBe(s.sizes);
  }
  expect(m.screenshots.map((s) => s.form_factor).sort()).toEqual(['narrow', 'wide']);
});
