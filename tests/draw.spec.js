// @ts-check
// The drawing primitives (src/draw.js), the frames registry (src/frames.js) and media loading (src/media.js), used on their own, without the app (issue #15).
const { test, expect } = require('./helpers');

test('the drawing module works on its own and its caches can be cleared', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const d = await import('./src/draw.js');
    const px = (/** @type {CanvasRenderingContext2D} */ c, /** @type {number} */ x, /** @type {number} */ y) => [...c.getImageData(x, y, 1, 1).data];
    const cv = document.createElement('canvas');
    cv.width = cv.height = 200;
    const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d', { willReadFrequently: true }));
    d.drawSun(c, 100, 100, 50);
    const sun = px(c, 100, 100);
    c.clearRect(0, 0, 200, 200);
    d.arcText(c, 200, 80, 20, '', '#fff');
    const empty = c.getImageData(0, 0, 200, 200).data.some((v) => v !== 0);
    d.arcText(c, 200, 80, 20, 'Kurdistan', '#fff');
    const text = c.getImageData(0, 0, 200, 200).data.some((v) => v !== 0);
    const f1 = d.flagCanvas(90, 60, 'x'),
      f2 = d.flagCanvas(90, 60, 'x');
    d.clearTextCaches();
    const f3 = d.flagCanvas(90, 60, 'x');
    const fc = /** @type {CanvasRenderingContext2D} */ (f3.getContext('2d'));
    return { sun, empty, text, cached: f1 === f2, cleared: f1 !== f3, top: px(fc, 2, 2), bottom: px(fc, 2, 57), font: d.font(10) };
  });
  expect(r.sun).toEqual([254, 189, 17, 255]); // C.gold
  expect(r.empty).toBe(false);
  expect(r.text).toBe(true);
  expect(r.cached).toBe(true);
  expect(r.cleared).toBe(true);
  expect(r.top).toEqual([237, 32, 36, 255]); // C.red
  expect(r.bottom).toEqual([39, 142, 67, 255]); // C.green
  expect(r.font).toBe('800 10px Rubik,Vazirmatn,system-ui,sans-serif');
});

test('the frames registry has every frame style, and each one draws', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const { FRAMES, drawFrame } = await import('./src/frames.js');
    const { STYLES } = await import('./src/constants.js');
    const drawn = (/** @type {string} */ style) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 216;
      const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d', { willReadFrequently: true }));
      drawFrame(c, 216, style, 0.2, 'Kurdistan', 10);
      const d = c.getImageData(0, 0, 216, 216).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      return n;
    };
    return { keys: Object.keys(FRAMES), styles: STYLES, counts: STYLES.map(drawn), unknown: drawn('nope'), proto: drawn('toString') };
  });
  expect(r.keys).toEqual(r.styles);
  for (const n of r.counts) expect(n).toBeGreaterThan(500);
  expect(r.unknown).toBe(0);
  expect(r.proto).toBe(0);
});

test('the media module sniffs file kinds and places a face', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const m = await import('./src/media.js');
    const file = (/** @type {number[]} */ bytes, /** @type {string} */ name, type = '') => new File([new Uint8Array(bytes)], name, { type });
    const ascii = (/** @type {string} */ s) => [...s].map((c) => c.charCodeAt(0));
    const kinds = await Promise.all([
      m.sniff(file([0xff, 0xd8, 0xff, 0xe0], 'a')),
      m.sniff(file([0x89, ...ascii('PNG')], 'a')),
      m.sniff(file([0, 0, 0, 0, ...ascii('ftypheic')], 'a')),
      m.sniff(file([0, 0, 0, 0, ...ascii('ftypavif')], 'a')),
      m.sniff(file([0, 0, 0, 0, ...ascii('ftypisom')], 'a')),
      m.sniff(file([0x1a, 0x45, 0xdf, 0xa3], 'a')),
      m.sniff(file(ascii('hello'), 'a.txt')),
      m.sniff(file([1], 'IMG_1.HEIC', 'image/heic')),
      m.sniff(file([1], 'a', 'video/mp4')),
    ]);
    // A face in the middle of a 1000 × 1000 photo, 100 px high: zoomed in and moved up to the upper middle.
    const f = m.faceFocus({ x: 450, y: 450, width: 100, height: 100 }, 1000, 1000, 1080);
    return { kinds, f, none: m.mediaSize(null) };
  });
  expect(r.kinds).toEqual([
    { kind: 'image', heic: false },
    { kind: 'image', heic: false },
    { kind: 'image', heic: true },
    { kind: 'image', heic: false },
    { kind: 'video', heic: false },
    { kind: 'video', heic: false },
    { kind: '', heic: false },
    { kind: 'image', heic: true },
    { kind: 'video', heic: false },
  ]);
  expect(r.f.zoom).toBeCloseTo(2.88, 2);
  expect(r.f.ox).toBeCloseTo(0, 5);
  expect(r.f.oy).toBeCloseTo(-0.04, 5); // negative: the photo moves up
  expect(r.none).toEqual([0, 0]);
});
