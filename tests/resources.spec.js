// @ts-check
// Issue #2: object URLs, capture-stream tracks and video decoders must be released.
const path = require('node:path');
const { test, expect, open, addPhoto, FIX, setAnimate, exportFile, startVideo } = require('./helpers');

// Counts live object URLs.
const PATCH = () => {
  const live = new Set();
  const create = URL.createObjectURL,
    revoke = URL.revokeObjectURL;
  URL.createObjectURL = function (x) {
    const u = create.call(URL, x);
    live.add(u);
    return u;
  };
  URL.revokeObjectURL = function (u) {
    live.delete(u);
    return revoke.call(URL, u);
  };
  // @ts-ignore
  window.__res = { live };
};

// The list itself (not just a count), so a failure shows what is still alive.
const liveUrls = (page) => page.evaluate(() => [.../** @type {any} */ (window).__res.live]);
// Every canvas video track a capture stream produced, still checked after it is removed from its stream.
const liveCanvasTracks = (page) => page.evaluate(() => /** @type {any} */ (window).__tracks.filter((t) => t.readyState === 'live').length);

const TRACKS = () => {
  // @ts-ignore
  window.__tracks = [];
  const capture = HTMLCanvasElement.prototype.captureStream;
  HTMLCanvasElement.prototype.captureStream = function (...a) {
    const s = capture.apply(this, a);
    // @ts-ignore
    window.__tracks.push(...s.getVideoTracks());
    return s;
  };
};

test.beforeEach(({ page }) => open(page, PATCH, TRACKS));

test('uploads and exports leave at most two live object URLs', async ({ page }) => {
  for (let i = 0; i < 5; i++) {
    await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
    await expect(page.locator('#media')).toContainText('photo.jpg');
  }
  // The name shows from the first upload on, so wait for the later ones to finish loading and replace each other.
  await expect.poll(async () => (await liveUrls(page)).length).toBe(1);

  for (let i = 0; i < 3; i++) await exportFile(page, 'pngBtn');
  await exportFile(page, 'storyBtn');
  await setAnimate(page, true);
  await exportFile(page, 'gifBtn');
  for (let i = 0; i < 2; i++) await exportFile(page, 'vidBtn', 45_000);
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  await exportFile(page, 'vidBtn', 45_000);

  // Sheet closed: only the current media is left.
  expect(await liveUrls(page)).toHaveLength(1);
  // While a result is showing: media + result.
  await page.click('#pngBtn');
  await expect(page.locator('#ovSave')).toBeEnabled();
  expect((await liveUrls(page)).length).toBeLessThanOrEqual(2);
});

test('failed uploads keep the current photo and release their URL', async ({ page }, info) => {
  // @ts-ignore
  info.allowedErrors = [/Failed to load resource|ERR_|net::/i];
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await page.setInputFiles('#file', path.join(FIX, 'corrupt.jpg'));
  await expect(page.locator('#toast')).toHaveClass(/\bon\b/);
  await expect.poll(async () => (await liveUrls(page)).length).toBe(1);
  await expect(page.locator('#media')).toContainText('photo.jpg');
});

test('no canvas capture track stays live after a video export', async ({ page }) => {
  await addPhoto(page);
  await setAnimate(page, true);
  await exportFile(page, 'vidBtn', 45_000);
  await expect.poll(() => liveCanvasTracks(page)).toBe(0);
});

test('no canvas capture track stays live after a cancelled export', async ({ page }) => {
  await addPhoto(page);
  await setAnimate(page, true);
  await startVideo(page);
  await expect(page.locator('#ov')).toHaveClass(/\bon\b/);
  await page.waitForTimeout(500);
  await page.click('#ovClose'); // "Cancel" while recording
  await expect(page.locator('#ov')).not.toHaveClass(/\bon\b/);
  await expect.poll(() => liveCanvasTracks(page)).toBe(0);
});

test('clip sound still works for a second export', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  for (let i = 0; i < 2; i++) {
    const audio = page.evaluate(
      () =>
        new Promise((resolve) => {
          const orig = window.MediaRecorder;
          // @ts-ignore
          window.MediaRecorder = function (stream, opts) {
            // @ts-ignore
            window.MediaRecorder = orig;
            resolve(stream.getAudioTracks().map((t) => t.readyState));
            return new orig(stream, opts);
          };
          // @ts-ignore
          window.MediaRecorder.isTypeSupported = orig.isTypeSupported;
        }),
    );
    await startVideo(page);
    expect(await audio).toEqual(['live']);
    await expect(page.locator('#ovSave')).toBeEnabled({ timeout: 45_000 });
    await page.click('#ovClose');
  }
});

test('replacing a video with a photo releases the video', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  const v = await page.evaluate(() => {
    const vid = /** @type {HTMLVideoElement} */ (document.getElementById('vid'));
    return { src: vid.getAttribute('src'), networkState: vid.networkState, readyState: vid.readyState };
  });
  expect(v).toEqual({ src: null, networkState: 0, readyState: 0 });
  expect(await liveUrls(page)).toHaveLength(1);
});
