// @ts-check
// Issue #12: redraw and slider timings. Prints a table; thresholds are loose because CI machines vary.
// Run alone for numbers: npx playwright test tests/perf.spec.js --workers=1
const path = require('node:path');
const { test, expect, open, faceDone, FIX, STYLES, setAnimate, tab } = require('./helpers');

// Times every animation-frame callback (the app's redraw loop runs in one).
const TIME_RAF = () => {
  const raf = window.requestAnimationFrame.bind(window);
  // @ts-ignore
  window.__raf = [];
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      const s = performance.now();
      cb(t);
      // @ts-ignore
      window.__raf.push(performance.now() - s);
    });
};
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  return b[Math.floor(b.length / 2)];
};

test('redraw and slider timings', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, TIME_RAF);
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await faceDone(page);
  await tab(page, 'text');
  await page.fill('#txt', 'Kurdistan');
  await setAnimate(page, true);
  const rows = {};
  for (const s of STYLES) {
    await page.click(`.sty[data-s=${s}]`);
    await page.waitForTimeout(200);
    // @ts-ignore
    await page.evaluate(() => {
      window.__raf.length = 0;
    });
    await page.waitForTimeout(1000);
    // @ts-ignore
    const frame = median(await page.evaluate(() => window.__raf.filter((x) => x > 0.05)));
    // Slider input: time spent in the input handler itself.
    const input = median(
      await page.evaluate(() => {
        const out = [];
        for (const id of ['zoom', 'size', 'alpha']) {
          const e = /** @type {HTMLInputElement} */ (document.getElementById(id));
          for (let i = 0; i < 6; i++) {
            e.value = String(Number(e.min) + 1 + (i % 3));
            const t = performance.now();
            e.dispatchEvent(new Event('input'));
            out.push(performance.now() - t);
          }
        }
        return out;
      }),
    );
    rows[s] = { frameMs: +frame.toFixed(2), inputMs: +input.toFixed(2) };
  }
  console.table(rows);
  // Loose limits so slower CI machines pass; the PR records the real numbers.
  // Flag and Sash stay slower in headless Chromium: their cost is per-pixel image filtering in the software GPU.
  for (const [s, r] of Object.entries(rows)) {
    expect(r.frameMs, `${s} frame`).toBeLessThan(['flag', 'sash'].includes(s) ? 50 : 12);
    expect(r.inputMs, `${s} slider input`).toBeLessThan(4);
  }
});

test('thumbnails follow the size slider once it is released, the preview while dragging', async ({ page }) => {
  await open(page);
  const thumb = () => page.evaluate(() => /** @type {HTMLCanvasElement} */ (document.querySelector('.sty[data-s=ring] canvas')).toDataURL());
  const preview = () =>
    page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      return /** @type {HTMLCanvasElement} */ (document.getElementById('cv')).toDataURL();
    });
  const [t0, p0] = [await thumb(), await preview()];
  const set = (ev) =>
    page.evaluate((ev) => {
      const e = /** @type {HTMLInputElement} */ (document.getElementById('size'));
      e.value = '20';
      e.dispatchEvent(new Event(ev));
    }, ev);
  await set('input'); // dragging
  expect(await preview()).not.toBe(p0);
  expect(await thumb()).toBe(t0);
  await set('change'); // released
  expect(await thumb()).not.toBe(t0);
});

test('?perf shows a speed readout for testing on phones, and only then', async ({ page }) => {
  await open(page);
  await expect(page.locator('#perf')).toHaveCount(0);
  await page.goto('/?perf');
  await page.click('.sty[data-s=flag]');
  await setAnimate(page, true);
  const readout = page.locator('#perf');
  await expect(readout).toHaveText(/^flag · draw \d+\.\d ms · \d+ fps · \d+% slow$/);
  await expect(readout).toHaveAttribute('aria-hidden', 'true');
  // It doesn't catch taps meant for the app.
  await expect(readout).toHaveCSS('pointer-events', 'none');
});
