// @ts-check
// Issue #3: upload validation and resource limits.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect, open, FIX, exportFile, tab } = require('./helpers');

test.beforeEach(({ page }) => open(page));

// The English messages, as shown to the user (#15: read from the translation file).
const EN = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', 'en.json'), 'utf8'));

async function expectToast(page, key) {
  await expect(page.locator('#toast')).toHaveClass(/\bon\b/);
  await expect(page.locator('#toast')).toHaveText(EN[key]);
}

/** A JPEG of the given size, drawn in the browser (no image fixture to commit). */
async function jpeg(page, w, h) {
  const b64 = await page.evaluate(
    async ([w, h]) => {
      const c = new OffscreenCanvas(w, h);
      const x = /** @type {OffscreenCanvasRenderingContext2D} */ (c.getContext('2d'));
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#c33');
      g.addColorStop(1, '#36c');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.6 });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(s);
    },
    [w, h],
  );
  return Buffer.from(b64, 'base64');
}

/** A sparse file of `size` bytes that starts with `head`: large on paper, nothing on disk. */
function sparse(info, name, size, head) {
  const file = info.outputPath(name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, head);
  fs.truncateSync(file, size);
  return file;
}

const MB = 1048576;

test('a 48-megapixel photo is accepted and redraws fast (downscaled on import)', async ({ page }) => {
  await page.setInputFiles('#file', { name: 'camera.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page, 8000, 6000) });
  await expect(page.locator('#media')).toContainText('camera.jpg', { timeout: 20_000 });
  // Largest image source drawn while redrawing: shows whether the photo was downscaled on import.
  await page.evaluate(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    // @ts-ignore
    window.__maxSide = 0;
    CanvasRenderingContext2D.prototype.drawImage = function (src, ...a) {
      const w = src.naturalWidth || src.videoWidth || src.width || 0,
        h = src.naturalHeight || src.videoHeight || src.height || 0;
      // @ts-ignore
      window.__maxSide = Math.max(window.__maxSide, w, h);
      return draw.call(this, src, ...a);
    };
  });
  // Time the redraw itself: the app redraws in the animation frame after a slider change (#12).
  const times = [];
  for (let i = 0; i < 5; i++) {
    times.push(
      await page.evaluate(
        async (v) => {
          const raf = window.requestAnimationFrame;
          let spent = 0;
          // @ts-ignore
          window.requestAnimationFrame = (cb) =>
            raf.call(window, (t) => {
              const s = performance.now();
              cb(t);
              spent += performance.now() - s;
            });
          await new Promise((r) => raf.call(window, () => r(null))); // the loop now runs through the wrapper
          spent = 0;
          const e = /** @type {HTMLInputElement} */ (document.getElementById('zoom'));
          e.value = String(v);
          e.dispatchEvent(new Event('input'));
          await new Promise((r) => raf.call(window, () => raf.call(window, () => r(null))));
          window.requestAnimationFrame = raf;
          return spent;
        },
        110 + i * 10,
      ),
    );
  }
  times.sort((a, b) => a - b);
  console.log('redraw ms with a 48 MP source (per frame after a slider change):', times.map((x) => x.toFixed(1)).join(' '));
  // @ts-ignore
  expect(await page.evaluate(() => window.__maxSide)).toBe(2160);
  expect(times[2]).toBeLessThan(40); // loose: CI machines vary
  const { bytes } = await exportFile(page, 'pngBtn');
  expect(bytes.readUInt32BE(16)).toBe(1080);
});

test('a photo over 50 megapixels is refused and the current photo kept', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await page.setInputFiles('#file', { name: 'huge.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page, 10000, 6000) });
  await expectToast(page, 'eBig');
  await expect(page.locator('#media')).toContainText('photo.jpg');
});

test('a photo file over 40 MB is refused before decoding', async ({ page }, info) => {
  const file = sparse(info, 'big.jpg', 41 * MB, Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
  await page.setInputFiles('#file', file);
  await expectToast(page, 'eBig');
  await expect(page.locator('#media')).not.toContainText('big.jpg');
});

test('a video file over 500 MB is refused', async ({ page }, info) => {
  const file = sparse(info, 'big.webm', 501 * MB, Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  await page.setInputFiles('#file', file);
  await expectToast(page, 'eVidBig');
});

test('a video over 10 minutes is refused and the current photo kept', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await page.setInputFiles('#file', path.join(FIX, 'long-11min.webm'));
  await expectToast(page, 'eVidLong');
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await expect(page.locator('#trim')).toBeHidden();
});

test('a video over 60 seconds is accepted with a note and at most 60 s used', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'clip-90s.webm'));
  await expect(page.locator('#media')).toContainText('clip-90s.webm');
  await expectToast(page, 'vMax');
  // Dragging the end handle near the end keeps 60 s: the start moves along.
  await tab(page, 'adjust');
  await page.locator('#vEnd').fill('89');
  const start = Number(await page.locator('#vStart').inputValue()),
    end = Number(await page.locator('#vEnd').inputValue());
  expect(end).toBeGreaterThan(85);
  expect(end - start).toBeLessThanOrEqual(60.05);
  await expect(page.locator('#vLenV')).toHaveText('60 s');
});

test('files without a type are recognised from their contents', async ({ page }) => {
  await page.setInputFiles('#file', { name: 'IMG_0001', mimeType: '', buffer: fs.readFileSync(path.join(FIX, 'photo.jpg')) });
  await expect(page.locator('#media')).toContainText('IMG_0001');
  await page.setInputFiles('#file', { name: 'VID_0001', mimeType: '', buffer: fs.readFileSync(path.join(FIX, 'clip.webm')) });
  await expect(page.locator('#media')).toContainText('VID_0001');
  await tab(page, 'adjust');
  await expect(page.locator('#trim')).toBeVisible();
});

test('an empty file shows a message', async ({ page }) => {
  await page.setInputFiles('#file', { name: 'empty.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(0) });
  await expectToast(page, 'eType');
});

test('a HEIC photo the browser cannot open gets its own message', async ({ page }, info) => {
  // Chromium can't decode HEIC; Safari can, so there the photo would simply open.
  // @ts-ignore
  info.allowedErrors = [/Failed to load resource|ERR_|net::/i];
  const head = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic'), Buffer.alloc(200)]);
  await page.setInputFiles('#file', { name: 'IMG_0002.HEIC', mimeType: '', buffer: head });
  await expectToast(page, 'eHeic');
});
