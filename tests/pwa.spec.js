// @ts-check
// Issue #8: service worker caching, offline use and the update prompt.
// Each test uses its own scope under /h/<name>/, served as if hosted (see tests/serve.mjs).
const path = require('node:path');
const { test, expect, faceDone, FIX, STYLES, exportFile } = require('./helpers');

test.use({ serviceWorkers: 'allow' });

// These tests go offline and request missing files on purpose; the browser logs those failed loads.
test.beforeEach(({}, info) => {
  // @ts-ignore
  info.allowedErrors = [/^console: Failed to load resource/];
});

/** Opens the hosted copy and waits until the service worker controls the page. */
async function openHosted(page) {
  const ns = 't' + Math.random().toString(36).slice(2, 9);
  const base = `/h/${ns}/`;
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10_000 }).toBe(true);
  await expect(page.locator('.sty')).toHaveCount(STYLES.length);
  return { ns, base };
}

const cachedUrls = (page) =>
  page.evaluate(async () => {
    const out = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(r.url);
    return out;
  });

test('the app works offline after one visit', async ({ page, context }) => {
  await openHosted(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.sty')).toHaveCount(STYLES.length);
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  const { bytes } = await exportFile(page, 'pngBtn');
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  await context.setOffline(false);
});

test('offline, a missing file is an error, never the page', async ({ page, context }) => {
  await openHosted(page);
  await context.setOffline(true);
  const r = await page.evaluate(async () => {
    try {
      const res = await fetch('lib/not-here.js');
      return { status: res.status, type: res.headers.get('content-type') };
    } catch (e) {
      return 'network error';
    }
  });
  expect(r).toBe('network error');
  await context.setOffline(false);
});

test('error responses and other sites are never cached', async ({ page }) => {
  await openHosted(page);
  const status = await page.evaluate(() => fetch('missing-asset.png').then((r) => r.status));
  expect(status).toBe(404);
  await page.waitForTimeout(300);
  const urls = await cachedUrls(page);
  expect(urls.some((u) => u.includes('missing-asset'))).toBe(false);
  expect(urls.every((u) => u.startsWith('http://localhost:4173/'))).toBe(true);
});

test('face detection files are cached when first used', async ({ page }) => {
  await openHosted(page);
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg'); // face centring starts here
  await faceDone(page);
  const urls = await cachedUrls(page);
  expect(urls.some((u) => u.endsWith('/lib/face-api.esm.js'))).toBe(true);
  expect(urls.some((u) => u.includes('/lib/model/'))).toBe(true);
});

test('a new version is offered, and Reload switches to it', async ({ page, request }) => {
  const { ns } = await openHosted(page);
  const before = await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL);
  await expect(page.locator('#upd')).toBeHidden();
  await request.get(`/__bump/${ns}`);
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r?.update()));
  await expect(page.locator('#upd')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#upd')).toContainText('A new version is available.');
  // The old worker keeps control until the user chooses.
  const waiting = await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.waiting));
  expect(waiting).toBe(true);
  await Promise.all([page.waitForEvent('load'), page.click('#updBtn')]);
  await expect(page.locator('.sty')).toHaveCount(STYLES.length);
  await expect(page.locator('#upd')).toBeHidden();
  const state = await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => ({ waiting: !!r?.waiting, active: r?.active?.state })));
  expect(state).toEqual({ waiting: false, active: 'activated' });
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toBe(before);
});

test('the first visit shows no update prompt', async ({ page }) => {
  await openHosted(page);
  await page.waitForTimeout(500);
  await expect(page.locator('#upd')).toBeHidden();
});

// Issue #9: face centring offline.
const INSTALLED = () => {
  const mm = window.matchMedia.bind(window);
  // @ts-ignore
  window.matchMedia = (q) =>
    q.includes('display-mode: standalone')
      ? {
          matches: true,
          media: q,
          onchange: null,
          addEventListener() {},
          removeEventListener() {},
          addListener() {},
          removeListener() {},
          dispatchEvent: () => false,
        }
      : mm(q);
};
const FACE_OFFLINE = 'Automatic face centring isn’t available offline.';

test('installed app: face files are fetched in the background and centring works offline', async ({ page, context }) => {
  await page.addInitScript(INSTALLED);
  await openHosted(page);
  // Fetched without any photo being uploaded.
  await expect.poll(async () => (await cachedUrls(page)).filter((u) => u.includes('/lib/')).length, { timeout: 15_000 }).toBe(3);
  await context.setOffline(true);
  await page.reload();
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await faceDone(page);
  await page.waitForTimeout(500);
  await expect(page.locator('#toast')).not.toHaveText(FACE_OFFLINE);
  await context.setOffline(false);
});

// The first launch of an installed app (an iPhone home-screen app has its own storage) can go idle before the
// service worker takes over. The face files must still be fetched through it, or they aren't cached for offline use.
// Here the page is idle straight away, so the background fetch is due before the worker has even been registered.
test('installed app: face files are cached even when the page is idle before the service worker takes over', async ({ page }) => {
  await page.addInitScript(INSTALLED);
  await page.addInitScript(() => {
    // @ts-ignore idle at once
    window.requestIdleCallback = (f) => setTimeout(f, 0);
  });
  await openHosted(page);
  await expect.poll(async () => (await cachedUrls(page)).filter((u) => u.includes('/lib/')).length, { timeout: 15_000 }).toBe(3);
});

test('browser tab never used online: a clear message instead of silence', async ({ page, context }) => {
  await openHosted(page);
  expect((await cachedUrls(page)).some((u) => u.includes('/lib/'))).toBe(false); // nothing fetched in a tab
  await context.setOffline(true);
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await expect(page.locator('#toast')).toHaveText(FACE_OFFLINE, { timeout: 10_000 });
  await context.setOffline(false);
});

// Issue #15: the code lives in app.js. A deploy must never pair a new page with old cached code.
test('a new deploy of the page and app.js is used together, while the old service worker still runs', async ({ page, request }) => {
  const { ns } = await openHosted(page);
  await request.get(`/__app/${ns}`);
  await page.reload();
  await expect(page.locator('.sty')).toHaveCount(STYLES.length);
  const got = await page.evaluate(() => ({
    html: document.documentElement.outerHTML.includes('app deploy 1'),
    // @ts-ignore set by the test server's copy of app.js: the code that actually ran
    js: window.__appDeploy === 1,
  }));
  expect(got).toEqual({ html: true, js: true });
});
