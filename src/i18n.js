// @ts-check
// Interface languages and translations (issue #15, step 2). Checked by TypeScript in strict mode (tsconfig.strict.json).
// The strings are in i18n/<language>.json, one file per language with the same keys.

/** @typedef {'en' | 'ckb' | 'bdn' | 'ar'} Lang */
/** @typedef {Record<string, string | string[]>} Strings */

/** @type {readonly Lang[]} */
export const LANGS = ['en', 'ckb', 'bdn', 'ar'];

/** The `lang` attribute for each language. Badini is Kurmanji written in Arabic script. */
export const HTML_LANG = { en: 'en', ckb: 'ckb', bdn: 'kmr-Arab', ar: 'ar' };

/** @type {Record<string, Strings>} */
const T = {};
/** @type {Lang} */
let current = 'en';

/** @param {unknown} l @returns {l is Lang} */
export const isLang = (l) => LANGS.includes(/** @type {Lang} */ (l));

/**
 * Loads every language at start-up (about 23 KB together; index.html preloads them).
 * English is required. Another language that fails to load falls back to English text.
 */
export async function loadStrings() {
  const load = (/** @type {Lang} */ l) =>
    fetch(`i18n/${l}.json`).then((r) => {
      if (!r.ok) throw new Error(`i18n/${l}.json: ${r.status}`);
      return /** @type {Promise<Strings>} */ (r.json());
    });
  const got = await Promise.allSettled(LANGS.map(load));
  got.forEach((g, i) => {
    if (g.status === 'fulfilled') T[LANGS[i]] = g.value;
  });
  if (!T.en) throw new Error('English strings could not be loaded');
}

/** The current language. */
export const lang = () => current;

/** Sets the current language; anything unknown becomes English. @param {unknown} l @returns {Lang} */
export function setLang(l) {
  current = isLang(l) ? l : 'en';
  return current;
}

/** Right-to-left languages. @param {Lang} [l] */
export const isRtl = (l = current) => l !== 'en';

/** The text for a key in the current language, falling back to English. @param {string} k @returns {any} */
export function t(k) {
  const v = T[current]?.[k];
  return v != null ? v : T.en?.[k];
}

/** The suggested frame texts of every language, to tell a default text from one the user typed. */
export const allTexts = () => Object.values(T).flatMap((x) => /** @type {string[]} */ (x.texts || []));
