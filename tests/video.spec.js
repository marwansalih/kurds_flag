// @ts-check
// Issue #6: video exports are named after what was really recorded, warn when the format may not
// play on iPhone or Instagram, and fail with a message instead of a broken file.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect, open, addPhoto, FIX, setAnimate, startVideo } = require('./helpers');

const COMPAT = 'This browser saves a video format that iPhone and Instagram may not play.';
const FAILED = 'Recording failed. Please try again.';

const container = (b) => (b.subarray(4, 8).toString() === 'ftyp' ? 'mp4' : b.readUInt32BE(0) === 0x1a45dfa3 ? 'webm' : 'unknown');

/** Starts a video export and returns the file (or null if Save never became available). */
async function recordVideo(page) {
  await startVideo(page);
  await expect(page.locator('#ov')).toHaveClass(/\bon\b/);
  const ready = await expect(page.locator('#ovSave'))
    .toBeEnabled({ timeout: 45_000 })
    .then(
      () => true,
      () => false,
    );
  if (!ready) return null;
  const [d] = await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
  return { name: d.suggestedFilename(), bytes: fs.readFileSync(/** @type {string} */ (await d.path())) };
}

test('the file extension matches the recorded container', async ({ page }) => {
  await open(page);
  await addPhoto(page);
  await setAnimate(page, true);
  const v = await recordVideo(page);
  expect(v).not.toBeNull();
  const ext = /** @type {any} */ (v).name.split('.').pop();
  expect(ext).toBe(container(/** @type {any} */ (v).bytes));
});

test('a browser that can only record WebM gets a notice and a .webm file', async ({ page }) => {
  await open(page, () => {
    const s = MediaRecorder.isTypeSupported.bind(MediaRecorder);
    MediaRecorder.isTypeSupported = (t) => !/mp4/.test(t) && s(t);
  });
  await addPhoto(page);
  await setAnimate(page, true);
  await startVideo(page);
  await expect(page.locator('#ovMsg')).toContainText(COMPAT); // shown while recording
  await expect(page.locator('#ovSave')).toBeEnabled({ timeout: 45_000 });
  await expect(page.locator('#ovMsg')).toContainText(COMPAT); // and with the result
  const [d] = await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
  expect(d.suggestedFilename()).toMatch(/\.webm$/);
});

test('an MP4 without H.264 inside also gets the notice', async ({ page }) => {
  // Playwright's Chromium records VP9 even into MP4; real Chrome and Safari record H.264.
  await open(page);
  await addPhoto(page);
  await setAnimate(page, true);
  const v = /** @type {any} */ (await recordVideo(page));
  const isH264 = v.bytes.subarray(0, 65536).includes(Buffer.from('avc1'));
  if (isH264) await expect(page.locator('#ovMsg')).not.toContainText(COMPAT);
  else await expect(page.locator('#ovMsg')).toContainText(COMPAT);
});

test('a recording with no data shows an error instead of a file', async ({ page }) => {
  await open(page, () => {
    // Drop every chunk the recorder delivers.
    const d = Object.getOwnPropertyDescriptor(MediaRecorder.prototype, 'ondataavailable');
    Object.defineProperty(MediaRecorder.prototype, 'ondataavailable', { set() {}, get: d?.get, configurable: true });
  });
  await addPhoto(page);
  await setAnimate(page, true);
  await startVideo(page);
  await expect(page.locator('#ovMsg')).toHaveText(FAILED, { timeout: 45_000 });
  await expect(page.locator('#ovSave')).toBeDisabled();
  await expect(page.locator('#ovClose')).toHaveText('Close');
});

test('a recorder error stops recording and shows an error', async ({ page }) => {
  await open(page, () => {
    const M = window.MediaRecorder;
    // @ts-ignore
    window.MediaRecorder = class extends M {
      constructor(...a) {
        super(...a);
        /** @type {any} */ (window).__rec = this;
      }
    };
    // @ts-ignore
    window.MediaRecorder.isTypeSupported = M.isTypeSupported.bind(M);
  });
  await addPhoto(page);
  await setAnimate(page, true);
  await startVideo(page);
  await page.waitForTimeout(500);
  await page.evaluate(() => /** @type {any} */ (window).__rec.dispatchEvent(new Event('error')));
  await expect(page.locator('#ovMsg')).toHaveText(FAILED, { timeout: 10_000 });
  await expect(page.locator('#ovSave')).toBeDisabled();
});

test('a clip export keeps its sound', async ({ page }) => {
  await open(page);
  await page.setInputFiles('#file', path.join(FIX, 'clip.webm'));
  await expect(page.locator('#media')).toContainText('clip.webm');
  const v = /** @type {any} */ (await recordVideo(page));
  const head = v.bytes.subarray(0, 65536);
  // Opus (WebM: A_OPUS, MP4: Opus) or AAC (mp4a) audio track in the file header.
  expect(['A_OPUS', 'Opus', 'mp4a'].some((c) => head.includes(Buffer.from(c)))).toBe(true);
});

// Issue #19: Video opens a set-up with the size, a still preview and the time it takes. Each size records at its
// size, the estimate is within 20% of the real time, and the choice is remembered on this device.
test('video set-up: each size records at its size, the estimate holds, and the choice is remembered', async ({ page }) => {
  await open(page);
  await addPhoto(page);
  await setAnimate(page, true);
  await page.click('#vidBtn');
  await expect(page.locator('#vsizes')).toBeVisible();
  await expect(page.locator('#ovRec')).toBeFocused();
  await expect(page.locator('#ovSave')).toBeHidden();
  await expect(page.locator('#sizes')).toBeHidden();
  const eta = Number((await page.locator('#ovMsg').innerText()).match(/\d+/)?.[0]);
  expect(eta).toBeGreaterThan(0);
  /** @type {[string, number, number][]} size, width, height */
  const sizes = [
    ['square', 1080, 1080],
    ['vertical', 1080, 1920],
    ['small', 720, 720],
  ];
  for (const [v, w, h] of sizes) {
    if (!(await page.locator('#ovRec').isVisible())) await page.click('#vidBtn');
    await page.click(`#vsizes [data-v=${v}]`);
    await expect(page.locator(`#vsizes [data-v=${v}]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#ovImg')).toHaveAttribute('src', /^data:image\/jpeg/);
    expect(await page.locator('#ovImg').evaluate((e) => e.classList.contains('tall'))).toBe(v === 'vertical');
    const t0 = Date.now();
    await page.click('#ovRec');
    await expect(page.locator('#ovSave')).toBeEnabled({ timeout: 45_000 });
    const took = (Date.now() - t0) / 1000;
    if (v === 'square') expect(Math.abs(took - eta) / took, `estimate ${eta} s, took ${took.toFixed(1)} s`).toBeLessThanOrEqual(0.2);
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
    expect(d.suggestedFilename()).toMatch(v === 'vertical' ? /^kurdistan-story\./ : /^kurdistan-profile\./);
    const b64 = fs.readFileSync(/** @type {string} */ (await d.path())).toString('base64');
    const dims = await page.evaluate(async (b64) => {
      const bin = atob(b64),
        u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const el = document.createElement('video'),
        url = URL.createObjectURL(new Blob([u]));
      el.muted = true;
      el.src = url;
      await new Promise((resolve, reject) => {
        el.onloadedmetadata = resolve;
        el.onerror = () => reject(new Error('the video could not be read'));
      });
      const dims = [el.videoWidth, el.videoHeight];
      // Stop the element loading before releasing its URL, or Chromium may log a failed load.
      el.onerror = null;
      el.removeAttribute('src');
      el.load();
      URL.revokeObjectURL(url);
      return dims;
    }, b64);
    expect(dims, v).toEqual([w, h]);
    await page.click('#ovClose');
  }
  await page.reload();
  // Without Keep my edit the photo is not kept, so choose it again; Animate is remembered.
  await expect(page.locator('.sty')).toHaveCount(10);
  await addPhoto(page);
  await expect(page.locator('#vidBtn')).toBeEnabled();
  await page.click('#vidBtn');
  await expect(page.locator('#vsizes [data-v=small]')).toHaveAttribute('aria-pressed', 'true');
});
