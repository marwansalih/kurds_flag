// @ts-check
// Smoke tests around the current single-file app. They only use the public UI
// and must keep passing through every refactor.
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const FIX = path.join(__dirname, 'fixtures');
const STYLES = ['flagday', 'newroz', 'ring', 'rings', 'arc', 'sun', 'wave', 'flag', 'sash', 'corner'];
const LANGS = { en: 'ltr', ckb: 'rtl', bdn: 'rtl', ar: 'rtl' };

// Third-party requests (Google Fonts) are stubbed so tests don't depend on the network.
// Page errors and console errors are collected and checked after each test.
test.beforeEach(async ({ page }, info) => {
  await page.route(/^https?:\/\/(?!localhost)/, (route) =>
    route.fulfill({ status: 200, contentType: route.request().resourceType() === 'stylesheet' ? 'text/css' : 'text/plain', body: '' }),
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  // @ts-ignore
  info.errors_ = errors;
  await page.goto('/');
  await expect(page.locator('.sty')).toHaveCount(STYLES.length);
});

test.afterEach(async ({}, info) => {
  // @ts-ignore
  const errors = info.errors_ || [];
  // @ts-ignore
  const allowed = info.allowedErrors || [];
  expect(errors.filter((e) => !allowed.some((a) => a.test(e)))).toEqual([]);
});

/** Small fingerprint of the preview canvas (sampled grid of pixels). */
const fingerprint = (page) =>
  page.evaluate(() => {
    const cv = /** @type {HTMLCanvasElement} */ (document.getElementById('cv'));
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    x.drawImage(cv, 0, 0, 32, 32);
    const d = x.getImageData(0, 0, 32, 32).data;
    let h = 0;
    for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0;
    const colours = new Set();
    for (let i = 0; i < d.length; i += 4) colours.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
    return { h, colours: colours.size };
  });

const setAnimate = async (page, on) => {
  if ((await page.locator('#anim').isChecked()) !== on) await page.locator('.sw:has(#anim)').click();
  await expect(page.locator('#anim')).toBeChecked({ checked: on });
};

/** Clicks an export button, waits for the result and returns the downloaded bytes and name. */
async function exportFile(page, buttonId, timeout = 30_000) {
  await page.click(`#${buttonId}`);
  await expect(page.locator('#ovSave')).toBeEnabled({ timeout });
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
  const file = await download.path();
  const bytes = fs.readFileSync(/** @type {string} */ (file));
  await page.click('#ovClose');
  return { bytes, name: download.suggestedFilename() };
}

const pngSize = (b) => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20) });

test('loads with all frames and controls', async ({ page }) => {
  await expect(page).toHaveTitle(/.+/);
  for (const id of ['file', 'pngBtn', 'storyBtn', 'gifBtn', 'vidBtn', 'lang', 'cv']) await expect(page.locator(`#${id}`)).toHaveCount(1);
});

test('every frame draws over the photo, and each one differently', async ({ page }) => {
  // "Hold to compare" (keyboard: hold Space) shows the photo without a frame.
  await page.focus('#cmp');
  await page.keyboard.down(' ');
  const bare = await fingerprint(page);
  await page.keyboard.up(' ');
  const seen = new Map();
  for (const s of STYLES) {
    await page.click(`.sty[data-s=${s}]`);
    await expect(page.locator(`.sty[data-s=${s}]`)).toHaveAttribute('aria-pressed', 'true');
    const fp = await fingerprint(page);
    expect(fp.h, `${s} draws a frame over the photo`).not.toBe(bare.h);
    seen.set(fp.h, s);
  }
  expect(seen.size).toBe(STYLES.length);
});

test('photo upload replaces the placeholder', async ({ page }) => {
  const before = await fingerprint(page);
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await expect.poll(async () => (await fingerprint(page)).h).not.toBe(before.h);
});

test('unreadable and unsupported files show a message', async ({ page }, info) => {
  // The browser logs its own decode error for the corrupt image.
  // @ts-ignore
  info.allowedErrors = [/Failed to load resource|ERR_|net::/i];
  for (const f of ['corrupt.jpg', 'note.txt']) {
    await page.setInputFiles('#file', path.join(FIX, f));
    await expect(page.locator('#toast')).toHaveClass(/\bon\b/);
    await expect(page.locator('#toast')).not.toBeEmpty();
    await expect(page.locator('#media')).not.toContainText(f);
  }
});

test('PNG export is 1080 × 1080', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  const { bytes, name } = await exportFile(page, 'pngBtn');
  expect(name).toMatch(/\.png$/);
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  expect(pngSize(bytes)).toEqual({ w: 1080, h: 1080 });
});

test('Story export is 1080 × 1920', async ({ page }) => {
  const { bytes, name } = await exportFile(page, 'storyBtn');
  expect(name).toMatch(/\.png$/);
  expect(pngSize(bytes)).toEqual({ w: 1080, h: 1920 });
});

test('GIF export produces an animated GIF', async ({ page }) => {
  await setAnimate(page, true);
  await expect(page.locator('#gifBtn')).toBeVisible();
  const { bytes, name } = await exportFile(page, 'gifBtn');
  expect(name).toMatch(/\.gif$/);
  expect(bytes.subarray(0, 6).toString()).toMatch(/^GIF8[79]a$/);
  expect({ w: bytes.readUInt16LE(6), h: bytes.readUInt16LE(8) }).toEqual({ w: 480, h: 480 });
  // More than one image descriptor (0x2C after a graphic control block) means more than one frame.
  let frames = 0;
  for (let i = 0; i < bytes.length - 1; i++) if (bytes[i] === 0x00 && bytes[i + 1] === 0x2c) frames++;
  expect(frames).toBeGreaterThan(1);
});

const isVideo = (b) => b.subarray(4, 8).toString() === 'ftyp' || b.readUInt32BE(0) === 0x1a45dfa3;

test('animated video export produces a video file', async ({ page }) => {
  await setAnimate(page, true);
  const { bytes, name } = await exportFile(page, 'vidBtn', 45_000);
  expect(name).toMatch(/\.(mp4|webm)$/);
  expect(bytes.length).toBeGreaterThan(10_000);
  expect(isVideo(bytes)).toBe(true);
});

test('uploaded clip exports with the frame', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  await expect(page.locator('#trim')).toBeVisible();
  const { bytes, name } = await exportFile(page, 'vidBtn', 45_000);
  expect(name).toMatch(/\.(mp4|webm)$/);
  expect(isVideo(bytes)).toBe(true);
});

for (const [lang, dir] of Object.entries(LANGS)) {
  test(`language ${lang} sets lang and dir`, async ({ page }) => {
    await page.selectOption('#lang', lang);
    await expect(page.locator('html')).toHaveAttribute('lang', lang === 'bdn' ? 'kmr-Arab' : lang);
    await expect(page.locator('html')).toHaveAttribute('dir', dir);
    // The choice is remembered across reloads.
    await page.reload();
    await expect(page.locator('#lang')).toHaveValue(lang);
  });
}

test('accessibility scan (report only, not yet blocking)', async ({ page }, info) => {
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const violations = await page.evaluate(async () => {
    // @ts-ignore
    const r = await window.axe.run(document, { resultTypes: ['violations'] });
    return r.violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length})`);
  });
  info.annotations.push({ type: 'axe', description: violations.join('; ') || 'none' });
  console.log('axe violations:', violations.length ? violations.join('; ') : 'none');
});
