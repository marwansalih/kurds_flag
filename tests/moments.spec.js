// @ts-check
// Issue #20: Kurdish Moments, templates for occasions. The format is validated (every built-in template passes, broken
// ones are refused); the order follows the season; applying one keeps the photo and sets the frame, its text and the
// layers, which can all be changed, as one undo step; golden images of every template in every language.
// Update the golden images after an intended change with: npx playwright test tests/moments.spec.js --update-snapshots
const path = require('node:path');
const { test, expect, open, faceDone, FIX, LANGS, tab } = require('./helpers');

/** The templates in the Moments row, in order. @param {import('@playwright/test').Page} page */
const row = (page) => page.locator('.mom').evaluateAll((b) => b.map((x) => /** @type {HTMLElement} */ (x).dataset.m));

/** The preview at 360 × 360, as a PNG: only the canvas, never the controls over it. @param {import('@playwright/test').Page} page */
const previewPng = async (page) => {
  const url = await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    const c = document.createElement('canvas');
    c.width = c.height = 360;
    /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')).drawImage(/** @type {HTMLCanvasElement} */ (document.getElementById('cv')), 0, 0, 360, 360);
    return c.toDataURL('image/png');
  });
  return Buffer.from(url.split(',')[1], 'base64');
};

test('the template format: every template passes the checks, and broken ones are refused', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(async (langs) => {
    const m = await import('./src/moments.js');
    const tables = await Promise.all(langs.map((l) => fetch(`i18n/${l}.json`).then((x) => x.json())));
    const has = (/** @type {string} */ k) => tables.every((t) => typeof t[k] === 'string' && t[k].trim() !== '');
    const ok = m.MOMENTS[1];
    /** @param {object} change */
    const broken = (change) => m.checkMoment(/** @type {any} */ ({ ...ok, ...change }), has);
    const layer = (/** @type {object} */ change) => broken({ layers: [{ ...ok.layers[0], ...change }] });
    return {
      count: m.MOMENTS.length,
      problems: m.checkMoments(m.MOMENTS, has),
      twice: m.checkMoments([ok, ok], has),
      id: broken({ id: 'Flag-Day' }),
      on: [broken({ on: [2, 30] }), broken({ on: [13, 1] }), broken({ on: [12] }), broken({ on: null })],
      frame: broken({ frame: 'hearts' }),
      text: broken({ text: 'mt_nothing' }),
      many: broken({ layers: Array(11).fill(ok.layers[0]) }),
      kind: layer({ kind: 'heart' }),
      place: layer({ x: 1.5 }),
      size: layer({ s: 3 }),
      turn: layer({ r: 7 }),
      fade: layer({ a: 5 }),
      slot: layer({ kind: 'text', slot: 'ml_nothing' }),
      colour: layer({ kind: 'text', slot: 'ml_year', color: 'pink' }),
      flagSlot: layer({ slot: 'ml_year' }),
    };
  }, Object.keys(LANGS));
  expect(r.count).toBeGreaterThanOrEqual(4);
  expect(r.problems).toEqual([]);
  expect(r.twice).toEqual(['flagday: id used twice']);
  expect(r.id).toEqual(['id: lowercase letters only', 'name: no text m_Flag-Day in every language']);
  expect(r.on).toEqual([['on: [month, day] or null'], ['on: [month, day] or null'], ['on: [month, day] or null'], []]);
  expect(r.frame).toEqual(['frame: no frame style "hearts"']);
  expect(r.text).toEqual(['text: no text mt_nothing in every language']);
  expect(r.many).toEqual(['layers: a list of at most 10']);
  expect(r.kind).toEqual(['layers[0].kind: flag, text or sun']);
  expect(r.place).toEqual(['layers[0]: x and y from 0 to 1']);
  expect(r.size).toEqual(['layers[0].s: from 0.08 to 1.2']);
  expect(r.turn).toEqual(['layers[0].r: from −π to π']);
  expect(r.fade).toEqual(['layers[0].a: from 15 to 100']);
  expect(r.slot).toEqual(['layers[0].slot: no text ml_nothing in every language']);
  expect(r.colour).toEqual(['layers[0].color: white, gold, red or green']);
  expect(r.flagSlot).toEqual(['layers[0]: only a text has a slot and a colour']);
});

test('the next occasion comes first, and the Kurdish year begins at Newroz', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(async () => {
    const m = await import('./src/moments.js');
    const order = (/** @type {string} */ d) => m.orderMoments(m.MOMENTS, new Date(d + 'T12:00')).map((x) => x.id);
    const ky = (/** @type {string} */ d) => m.kurdishYear(new Date(d + 'T12:00'));
    return {
      dec: order('2026-12-07'),
      march: order('2027-03-05'),
      newroz: order('2027-03-24'),
      april: order('2027-04-02'),
      years: [ky('2026-03-20'), ky('2026-03-25'), ky('2026-12-07'), ky('2027-03-28'), ky('2027-03-29')],
    };
  });
  expect(r.dec).toEqual(['flagday', 'clothes', 'newroz', 'language', 'congrats']);
  expect(r.march).toEqual(['clothes', 'newroz', 'language', 'flagday', 'congrats']);
  // A few days after Newroz it still comes first.
  expect(r.newroz).toEqual(['newroz', 'language', 'flagday', 'clothes', 'congrats']);
  expect(r.april).toEqual(['language', 'flagday', 'clothes', 'newroz', 'congrats']);
  expect(r.years).toEqual([2726, 2726, 2727, 2727, 2728]);
});

test('applying a template keeps the photo, sets the frame, its text and the layers, and is one undo step', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T12:00:00'));
  await open(page);
  expect(await row(page)).toEqual(['flagday', 'clothes', 'newroz', 'language', 'congrats']);
  await page.setInputFiles('#file', path.join(FIX, 'photo.jpg'));
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await faceDone(page);
  await page.click('.sty[data-s=wave]');
  await tab(page, 'layers');
  await page.click('#addSun');
  // Each thumbnail shows the template on the photo.
  const drawn = await page.locator('.mom canvas').evaluateAll((cs) =>
    cs.map((c) => {
      const d = /** @type {CanvasRenderingContext2D} */ (/** @type {HTMLCanvasElement} */ (c).getContext('2d')).getImageData(75, 75, 1, 1).data;
      return d[0] > 150 && d[1] < 140 && d[2] < 100; // the photo's orange in the middle
    }),
  );
  expect(drawn).toEqual([true, true, true, true, true]);

  await tab(page, 'moments');
  await page.click('.mom[data-m=congrats]');
  await expect(page.locator('#toast')).toHaveText('Congratulations applied');
  await expect(page.locator('#media')).toContainText('photo.jpg');
  await expect(page.locator('.sty[data-s=sun]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#txt')).toHaveValue('Congratulations!');
  await expect(page.locator('#useText')).toBeChecked();
  // The layers are the template's: the sun added before is replaced; the year is this year.
  await expect(page.locator('#lays .lay')).toHaveCount(1);
  await expect(page.locator('#lays .lay')).toHaveAttribute('aria-label', 'Text: 2026');

  // Everything can be changed: the frame text, and the layer's words.
  await tab(page, 'text');
  await page.locator('#txt').fill('Class of 2026');
  await tab(page, 'layers');
  await page.locator('#lays .lay').click();
  await page.locator('#layTxt').fill('Dilan');
  await page.locator('#layTxt').blur();
  await expect(page.locator('#lays .lay')).toHaveAttribute('aria-label', 'Text: Dilan');

  // Undo: the layer's words, the frame text, then the whole template at once.
  await page.click('#undo');
  await page.click('#undo');
  await expect(page.locator('#txt')).toHaveValue('Congratulations!');
  await page.click('#undo');
  await expect(page.locator('.sty[data-s=wave]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#lays .lay')).toHaveAttribute('aria-label', 'Sun');
  await expect(page.locator('#media')).toContainText('photo.jpg');
});

test('on a 360 px phone the Moments row scrolls sideways, without widening the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await tab(page, 'moments');
  await expect(page.locator('.mom').first()).toBeVisible();
  const r = await page.evaluate(() => {
    const m = /** @type {HTMLElement} */ (document.getElementById('moments'));
    return {
      page: document.documentElement.scrollWidth - innerWidth,
      scrolls: m.scrollWidth > m.clientWidth,
      h: m.querySelector('.mom')?.getBoundingClientRect().height || 0,
    };
  });
  expect(r.page).toBe(0);
  expect(r.scrolls).toBe(true);
  expect(r.h).toBeGreaterThan(44);
});

for (const lang of Object.keys(LANGS)) {
  test(`golden images of every template in ${lang}`, async ({ page }) => {
    // A fixed day, so the years in the templates don't change.
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00'));
    await open(page);
    await page.selectOption('#lang', lang);
    await page.evaluate(() => document.fonts.ready);
    await tab(page, 'moments');
    for (const id of ['newroz', 'flagday', 'language', 'clothes', 'congrats']) {
      await page.click(`.mom[data-m=${id}]`);
      await page.evaluate(() => document.fonts.ready);
      expect(await previewPng(page)).toMatchSnapshot(`moment-${id}-${lang}.png`, { maxDiffPixelRatio: 0.002 });
    }
  });
}
