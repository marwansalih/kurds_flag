// @ts-check
// App state, preferences and undo history (src/state.js), used on their own, without the app (issue #15, step 7).
const { test, expect } = require('./helpers');

test('state: language and seasonal defaults, preferences and undo history', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const m = await import('./src/state.js');
    const lang = [
      m.detectLang({ lang: 'kmr' }, ['en']),
      m.detectLang({ lang: 'ar' }, ['en']),
      m.detectLang({ lang: 'xx' }, ['fa-IR']),
      m.detectLang({}, ['ku-TR']),
      m.detectLang({}, ['ku-Arab-IQ']),
      m.detectLang({}, ['de', 'ckb-IQ']),
      m.detectLang({}, ['de']),
    ];
    const season = [new Date(2026, 11, 17), new Date(2026, 11, 25), new Date(2026, 2, 21), new Date(2026, 2, 26)].map((d) => m.seasonal(d));

    localStorage.setItem('kff', 'null');
    const nullPrefs = m.loadPrefs();
    localStorage.setItem('kff', '{bad json');
    const badPrefs = m.loadPrefs();
    const st = m.createState();
    m.applyPrefs(st, { size: 15, text: 'Hi', lang: 'ar', media: 'x' });
    m.savePrefs(st, 'ar');
    const saved = JSON.parse(localStorage.getItem('kff') || '{}');
    localStorage.removeItem('kff');

    const s = m.createState();
    const h = new m.History(() => m.snapshot(s), 2);
    h.reset();
    const apply = (/** @type {Record<string, any>} */ v) => Object.assign(s, v);
    const unchanged = h.commit();
    s.size = 11;
    h.commit();
    s.size = 12;
    h.commit();
    s.size = 13;
    h.commit(); // only 2 steps are kept
    const steps = [h.undo(apply), s.size, h.undo(apply), s.size, h.undo(apply), s.size, h.redo(apply), s.size];
    s.size = 20;
    h.commit(); // a new change clears redo
    return { lang, season, nullPrefs, badPrefs, st: { size: st.size, text: st.text, media: st.media }, saved, unchanged, steps, canRedo: h.future.length };
  });
  expect(r.lang).toEqual(['kmr', 'ar', 'ckb', 'kmr', 'bdn', 'ckb', 'en']);
  expect(r.season).toEqual(['flagday', 'ring', 'newroz', 'ring']);
  expect(r.nullPrefs).toEqual({});
  expect(r.badPrefs).toEqual({});
  expect(r.st).toEqual({ size: 15, text: 'Hi', media: null }); // only preference keys are restored
  expect(r.saved).toMatchObject({ size: 15, text: 'Hi', lang: 'ar' });
  expect(r.unchanged).toBe(false);
  expect(r.steps).toEqual([true, 12, true, 11, false, 11, true, 12]);
  expect(r.canRedo).toBe(0);
});
