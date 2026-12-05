// @ts-check
// Issue #13: result dialog focus, progress and result announcements, tabs keyboard pattern, keyboard-only flow.
const path = require('node:path');
const fs = require('node:fs');
const { test, expect, open, FIX, setAnimate } = require('./helpers');

test.beforeEach(({ page }) => open(page));

const active = (page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
const inSheet = (page) => page.evaluate(() => !!document.getElementById('ov')?.contains(document.activeElement));

test('the result dialog takes focus, keeps it inside, and returns it on Escape', async ({ page }) => {
  await page.focus('#pngBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ovSave')).toBeEnabled();
  await expect(page.locator('#ovSave')).toBeFocused(); // the result is ready: focus on Save
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await inSheet(page), `Tab ${i + 1} stays in the dialog (on ${await active(page)})`).toBe(true);
  }
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Shift+Tab');
    expect(await inSheet(page), `Shift+Tab ${i + 1} stays in the dialog`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#ov')).not.toHaveClass(/\bon\b/);
  await expect(page.locator('#pngBtn')).toBeFocused();
});

test('closing with the Close button also returns focus', async ({ page }) => {
  await page.focus('#storyBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ovSave')).toBeFocused();
  await page.click('#ovClose');
  await expect(page.locator('#storyBtn')).toBeFocused();
});

test('export progress is exposed and the result is announced', async ({ page }) => {
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await setAnimate(page, true);
  const values = page.evaluate(() => new Promise((resolve) => {
    const seen = [];
    let opened = false;
    const bar = /** @type {HTMLElement} */ (document.getElementById('bar'));
    new MutationObserver(() => seen.push(Number(bar.getAttribute('aria-valuenow')))).observe(bar, { attributeFilter: ['aria-valuenow'] });
    const t = setInterval(() => {
      opened ||= !!document.getElementById('ov')?.classList.contains('on');
      if (opened && !(/** @type {HTMLButtonElement} */ (document.getElementById('ovSave'))).disabled) { clearInterval(t); resolve(seen); }
    }, 20);
  }));
  await page.click('#gifBtn');
  await expect(page.locator('#ov')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#bar')).toHaveAttribute('role', 'progressbar');
  const seen = await values;
  expect(seen.length).toBeGreaterThan(5);
  expect(Math.max(...seen)).toBe(100);
  await expect(page.locator('#ov')).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#ovMsg')).toHaveAttribute('role', 'status');
  await expect(page.locator('#ovMsg')).not.toBeEmpty();
});

test('no serious accessibility problems with the result dialog open', async ({ page }) => {
  await page.click('#pngBtn');
  await expect(page.locator('#ovSave')).toBeEnabled();
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const v = await page.evaluate(async () => {
    // @ts-ignore
    const r = await window.axe.run(document, { resultTypes: ['violations'] });
    return r.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id + ': ' + x.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message || '').slice(0, 120)).join(' | '));
  });
  expect(v).toEqual([]);
});

for (const [lang, next, prev] of [['en', 'ArrowRight', 'ArrowLeft'], ['ar', 'ArrowLeft', 'ArrowRight']]) {
  test(`phone tabs follow the tabs pattern (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.selectOption('#lang', lang);
    const tabIndexes = () => page.locator('.tab').evaluateAll((t) => t.map((x) => /** @type {HTMLElement} */ (x).tabIndex));
    expect(await tabIndexes()).toEqual([0, -1, -1]);
    await page.focus('#tab-frame');
    await page.keyboard.press(next);
    await expect(page.locator('#tab-adjust')).toBeFocused();
    await expect(page.locator('#tab-adjust')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#sec-adjust')).toBeVisible();
    await expect(page.locator('#sec-frame')).toBeHidden();
    expect(await tabIndexes()).toEqual([-1, 0, -1]);
    await page.keyboard.press('End');
    await expect(page.locator('#tab-text')).toBeFocused();
    await page.keyboard.press(next); // wraps around
    await expect(page.locator('#tab-frame')).toBeFocused();
    await page.keyboard.press(prev);
    await expect(page.locator('#tab-text')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('#tab-frame')).toHaveAttribute('aria-selected', 'true');
    for (const t of ['frame', 'adjust', 'text']) await expect(page.locator(`#sec-${t}`)).toHaveAttribute('aria-labelledby', `tab-${t}`);
  });
}

test('keyboard only: choose a photo, pick a frame and save the picture', async ({ page }) => {
  // Tab from the top of the page to the upload button.
  const reach = async (sel, max = 60) => {
    for (let i = 0; i < max; i++) {
      if (await page.evaluate((s) => document.activeElement?.matches(s), sel)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error(`could not reach ${sel} with Tab`);
  };
  // Listen first: Playwright turns on file-chooser interception asynchronously.
  const choosing = page.waitForEvent('filechooser');
  await reach('label.btn[for=file]');
  await page.keyboard.press('Enter');
  const chooser = await choosing;
  await chooser.setFiles(path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await reach('.sty[data-s=ring]');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sty[data-s=ring]')).toHaveAttribute('aria-pressed', 'true');
  await reach('#pngBtn');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ovSave')).toBeFocused();
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(fs.readFileSync(/** @type {string} */ (await download.path())).subarray(1, 4).toString()).toBe('PNG');
  await page.keyboard.press('Escape');
  await expect(page.locator('#pngBtn')).toBeFocused();
});
