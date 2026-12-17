// @ts-check
// Shared test setup: stubs third-party requests, fails on page errors, and export helpers.
const { test: base, expect, devices } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const FIX = path.join(__dirname, 'fixtures');
const STYLES = ['flagday', 'newroz', 'ring', 'rings', 'arc', 'sun', 'wave', 'flag', 'sash', 'corner'];
const LANGS = { en: 'ltr', ckb: 'rtl', bdn: 'rtl', kmr: 'ltr', ar: 'rtl' };

// Every test gets a page where requests to other sites (Google Fonts) are stubbed, so tests don't
// depend on the network, and the test fails if the page throws or logs a console error.
// A test can allow expected errors with `test.info().allowedErrors = [/regex/]`.
const test = base.extend({
  page: async ({ page }, use, info) => {
    await page.route(/^https?:\/\/(?!localhost)/, (route) =>
      route.fulfill({ status: 200, contentType: route.request().resourceType() === 'stylesheet' ? 'text/css' : 'text/plain', body: '' }),
    );
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console: ${m.text()}`);
    });
    await use(page);
    // @ts-ignore
    const allowed = info.allowedErrors || [];
    expect(errors.filter((e) => !allowed.some((r) => r.test(e)))).toEqual([]);
  },
});

/** Opens the app, after installing any init scripts, and waits until the frames are drawn. */
async function open(page, ...initScripts) {
  for (const f of initScripts) await page.addInitScript(f);
  await page.goto('/');
  await expect(page.locator('.sty')).toHaveCount(STYLES.length);
}

/** Small fingerprint of the preview canvas (sampled grid of pixels). */
// Waits one animation frame first: the app redraws on the next frame after a change.
const fingerprint = (page) =>
  page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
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
  if (buttonId === 'vidBtn') await startVideo(page);
  else await page.click(`#${buttonId}`);
  await expect(page.locator('#ovSave')).toBeEnabled({ timeout });
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#ovSave')]);
  const file = await download.path();
  const bytes = fs.readFileSync(/** @type {string} */ (file));
  await page.click('#ovClose');
  return { bytes, name: download.suggestedFilename() };
}

/** Starts a video export: Video opens the set-up (size, preview, time), Record starts recording (issue #19). */
async function startVideo(page) {
  await page.click('#vidBtn');
  await expect(page.locator('#ovRec')).toBeVisible();
  await page.click('#ovRec');
}

/** Face centring runs after each photo upload and may change zoom and position later; wait until it has finished.
 *  Call it only after the photo has loaded (its name shows in #media), which is when centring starts. */
async function faceDone(page) {
  await expect(page.locator('#busyTag')).toBeHidden({ timeout: 20_000 });
}

/** Picks a fixture photo (or clip), as a person would, and waits until it is in. Save shows only once there is a
 *  photo or video, so a test that saves starts here. For a photo it also waits for face centring to finish. */
async function addPhoto(page, file = 'photo.jpg') {
  await page.setInputFiles('#file', path.join(FIX, file));
  await expect(page.locator('#media')).toContainText(file);
  if (!file.endsWith('.webm')) await faceDone(page);
  await expect(page.locator('#ex')).toBeVisible();
}

/** Serious and critical axe violations on the page. @param {import('@playwright/test').Page} page */
async function seriousProblems(page) {
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  return page.evaluate(async () => {
    // @ts-ignore
    const r = await window.axe.run(document, { resultTypes: ['violations'] });
    return r.violations
      .filter((x) => x.impact === 'serious' || x.impact === 'critical')
      .map((x) => x.id + ': ' + x.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message || '').slice(0, 120)).join(' | '));
  });
}

/** Opens More options, if it is folded, and one of its tabs: text, adjust, layers or moments. */
async function tab(page, name) {
  const more = page.locator('#moreBtn');
  if ((await more.getAttribute('aria-expanded')) !== 'true') await more.click();
  await page.click(`#tab-${name}`);
}

module.exports = { test, expect, devices, open, faceDone, addPhoto, FIX, STYLES, LANGS, fingerprint, setAnimate, exportFile, startVideo, seriousProblems, tab };
