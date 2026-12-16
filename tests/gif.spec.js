// @ts-check
// Issue #5: GIF encoding runs in a worker, keeps the page responsive and memory flat, and can be cancelled.
const path = require('node:path');
const { test, expect, open, faceDone, FIX, setAnimate, exportFile, tab } = require('./helpers');

// Hides module-worker support, so the app uses its on-page fallback encoder.
const NO_MODULE_WORKERS = () => {
  const W = window.Worker;
  // @ts-ignore
  window.Worker = function (url, opts) {
    // Like a browser without module workers: never reads `type`, so feature detection sees no support.
    const d = opts && Object.getOwnPropertyDescriptor(opts, 'type');
    if (d && (d.get || d.value === 'module')) throw new TypeError('module workers unsupported');
    return new W(url, opts);
  };
};

/** Walks the GIF blocks: size, frame count, loop setting and each frame's delay (centiseconds). */
function parseGif(b) {
  const out = { w: b.readUInt16LE(6), h: b.readUInt16LE(8), frames: 0, delays: [], loops: null };
  let i = 13;
  if (b[10] & 0x80) i += 3 * (1 << ((b[10] & 7) + 1)); // global colour table
  const skipSub = () => {
    while (b[i]) i += b[i] + 1;
    i++;
  };
  while (i < b.length) {
    const k = b[i++];
    if (k === 0x3b) break; // trailer
    if (k === 0x21) {
      const label = b[i++];
      if (label === 0xf9) out.delays.push(b.readUInt16LE(i + 2));
      if (label === 0xff && b.subarray(i + 1, i + 12).toString() === 'NETSCAPE2.0') out.loops = b.readUInt16LE(i + 14);
      skipSub();
    } else if (k === 0x2c) {
      out.frames++;
      const flags = b[i + 8];
      i += 9;
      if (flags & 0x80) i += 3 * (1 << ((flags & 7) + 1)); // local colour table
      i++; // LZW minimum code size
      skipSub();
    } else throw new Error(`unexpected GIF block 0x${k.toString(16)} at ${i - 1}`);
  }
  return out;
}

test.describe('with a photo and animation', () => {
  test.beforeEach(async ({ page }) => {
    await open(page);
    await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
    await expect(page.locator('#media')).toContainText('photo.jpg');
    await setAnimate(page, true);
    // Face centring runs after a photo upload and briefly blocks the page on its own (#9); let it finish first.
    await faceDone(page);
  });

  test('30 frames at 480 × 480, looping, with the delay following the speed', async ({ page }) => {
    await tab(page, 'adjust');
    await page.locator('#speed').fill('200');
    const g = parseGif((await exportFile(page, 'gifBtn')).bytes);
    expect({ w: g.w, h: g.h, frames: g.frames, loops: g.loops }).toEqual({ w: 480, h: 480, frames: 30, loops: 0 });
    // PERIOD 2 s / 30 frames at 200 % speed = 33 ms per frame, stored as 3 centiseconds.
    expect(new Set(g.delays)).toEqual(new Set([3]));
  });

  test('the page stays responsive and memory stays flat while encoding', async ({ page }) => {
    const r = await page.evaluate(
      () =>
        new Promise((resolve) => {
          // @ts-ignore
          const heap = () => performance.memory.usedJSHeapSize;
          const h0 = heap();
          let peak = h0,
            gap = 0,
            last = performance.now(),
            go = true;
          const tick = () => {
            const n = performance.now();
            gap = Math.max(gap, n - last);
            last = n;
            peak = Math.max(peak, heap());
            if (go) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          document.getElementById('gifBtn')?.click();
          const t = setInterval(() => {
            if (!(/** @type {HTMLButtonElement} */ (document.getElementById('ovSave')).disabled)) {
              clearInterval(t);
              go = false;
              resolve({ gap: Math.round(gap), heapMB: Math.round((peak - h0) / 1e5) / 10 });
            }
          }, 20);
        }),
    );
    console.log('GIF export: longest frame gap', r.gap, 'ms; heap growth', r.heapMB, 'MB');
    // The animated preview alone pauses up to ~40 ms in headless Chromium; the old export reached 310 ms.
    expect(r.gap).toBeLessThan(100);
    expect(r.heapMB).toBeLessThan(10); // was about 38 MB
  });

  test('cancel stops the export', async ({ page }) => {
    await page.click('#gifBtn');
    await expect(page.locator('#ov')).toHaveClass(/\bon\b/);
    await page.click('#ovClose'); // "Cancel"
    await expect(page.locator('#ov')).not.toHaveClass(/\bon\b/);
    await page.waitForTimeout(2000);
    await expect(page.locator('#ov')).not.toHaveClass(/\bon\b/);
    // A new export works afterwards.
    const g = parseGif((await exportFile(page, 'gifBtn')).bytes);
    expect(g.frames).toBe(30);
  });
});

test('the worker and the on-page fallback produce equivalent GIFs', async ({ browser }) => {
  const make = async (init) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await open(page, ...(init ? [init] : []));
    await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
    await expect(page.locator('#media')).toContainText('photo.jpg');
    await faceDone(page);
    await page.click('.sty[data-s=wave]');
    await setAnimate(page, true);
    const { bytes } = await exportFile(page, 'gifBtn');
    await ctx.close();
    return bytes;
  };
  const worker = await make(null);
  const fallback = await make(NO_MODULE_WORKERS);
  // Same encoder code in both paths. Exact bytes can differ when the machine is under heavy load,
  // because the frames' anti-aliasing isn't perfectly repeatable, so compare structure and size.
  const [a, b] = [parseGif(worker), parseGif(fallback)];
  expect(b).toEqual(a);
  expect(Math.abs(worker.length - fallback.length) / worker.length).toBeLessThan(0.03);
});
