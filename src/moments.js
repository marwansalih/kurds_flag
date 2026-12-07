// @ts-check
// Kurdish Moments (issue #20): ready-made templates for occasions. A template is a frame, a frame text and layers
// (src/sticker.js). Its texts are names of translations, so each language gets its own words. Applying one keeps the
// user's photo, and everything it sets can be changed afterwards. The format is described in docs/moments.md, and
// checkMoments() validates it. Checked by TypeScript in strict mode (tsconfig.strict.json).
import { STYLES } from './constants.js';
import { KINDS, COLORS, MIN_SIZE, MAX_SIZE, MAX_LAYERS, MAX_TEXT } from './sticker.js';

/** @typedef {import('./sticker.js').Sticker} Sticker */
/**
 * One layer of a template: a layer as in src/sticker.js, except that a text layer names the translation of its words
 * (`slot`) instead of holding them. `a` is 100 when left out, and a text's colour is white.
 * @typedef {{ kind: import('./sticker.js').Kind, x: number, y: number, s: number, r: number, a?: number, color?: import('./sticker.js').Colour, slot?: string }} MomentLayer
 */
/**
 * A template.
 * @typedef {object} Moment
 * @property {string} id lowercase letters, unique; its name is the translation `m_<id>`
 * @property {[number, number] | null} on the day it is for, as [month, day], so it is shown first around that day; null for any day
 * @property {string} frame a frame style (STYLES in src/constants.js)
 * @property {string} text the translation of the frame text
 * In the frame text and the layers' words, "{year}" becomes the current year, and "{kyear}" the Kurdish year that
 * begins at the next Newroz (21 March; until a week after it, that Newroz's year): 2727 from late March 2026.
 * @property {MomentLayer[]} layers bottom first, at most MAX_LAYERS
 */

/** The templates, in their order outside any season. @type {Moment[]} */
export const MOMENTS = [
  {
    id: 'newroz',
    on: [3, 21],
    frame: 'newroz',
    text: 'mt_newroz',
    layers: [
      { kind: 'sun', x: 0.24, y: 0.24, s: 0.28, r: 0 },
      { kind: 'sun', x: 0.79, y: 0.2, s: 0.14, r: 0.2 },
    ],
  },
  {
    id: 'flagday',
    on: [12, 17],
    frame: 'flagday',
    text: 'mt_flagday',
    layers: [
      { kind: 'flag', x: 0.28, y: 0.3, s: 0.28, r: -0.35 },
      { kind: 'flag', x: 0.72, y: 0.3, s: 0.28, r: 0.35 },
    ],
  },
  {
    id: 'language',
    on: [5, 15],
    frame: 'ring',
    text: 'mt_language',
    layers: [{ kind: 'text', x: 0.46, y: 0.27, s: 0.26, r: 0, color: 'gold', slot: 'ml_language' }],
  },
  {
    id: 'clothes',
    on: [3, 10],
    frame: 'arc',
    text: 'mt_clothes',
    layers: [
      { kind: 'flag', x: 0.27, y: 0.27, s: 0.26, r: -0.25 },
      { kind: 'sun', x: 0.76, y: 0.25, s: 0.18, r: 0 },
    ],
  },
  {
    id: 'congrats',
    on: null,
    frame: 'sun',
    text: 'mt_congrats',
    layers: [{ kind: 'text', x: 0.5, y: 0.22, s: 0.4, r: 0, color: 'gold', slot: 'ml_year' }],
  },
];

/** The Kurdish year beginning at the next Newroz, or at the last one until a week after it. @param {Date} d */
export const kurdishYear = (d) => d.getFullYear() + 700 + (d.getMonth() > 2 || (d.getMonth() === 2 && d.getDate() > 28) ? 1 : 0);

/**
 * What applying a template on date d sets: the frame, the frame text and the layers, in the language of `tr`.
 * @param {Moment} m @param {(key: string) => string} tr the translation function @param {Date} d
 * @returns {{ style: string, text: string, layers: Sticker[] }}
 */
export function momentState(m, tr, d) {
  const fill = (/** @type {string} */ key) =>
    tr(key)
      .replace('{year}', String(d.getFullYear()))
      .replace('{kyear}', String(kurdishYear(d)))
      .slice(0, MAX_TEXT);
  return {
    style: m.frame,
    text: fill(m.text),
    layers: m.layers.map(({ slot, ...k }) => {
      /** @type {Sticker} */
      const L = { ...k, a: k.a ?? 100 };
      if (k.kind === 'text') {
        L.text = fill(slot || '');
        L.color = k.color || 'white';
      }
      return L;
    }),
  };
}

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const inRange = (/** @type {unknown} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => typeof v === 'number' && v >= lo && v <= hi;

/**
 * What is wrong with a template; nothing when it is valid. has(key): whether every language has that text.
 * @param {Moment} m @param {(key: string) => boolean} has @returns {string[]}
 */
export function checkMoment(m, has) {
  /** @type {string[]} */
  const p = [];
  if (!/^[a-z]+$/.test(m.id)) p.push('id: lowercase letters only');
  if (!has('m_' + m.id)) p.push(`name: no text m_${m.id} in every language`);
  const on = m.on;
  if (on !== null && !(Array.isArray(on) && on.length === 2 && on.every(Number.isInteger) && inRange(on[0], 1, 12) && inRange(on[1], 1, DAYS[on[0] - 1])))
    p.push('on: [month, day] or null');
  if (!STYLES.includes(m.frame)) p.push(`frame: no frame style "${m.frame}"`);
  if (!has(m.text)) p.push(`text: no text ${m.text} in every language`);
  if (!Array.isArray(m.layers) || m.layers.length > MAX_LAYERS) p.push(`layers: a list of at most ${MAX_LAYERS}`);
  else
    m.layers.forEach((k, i) => {
      const at = `layers[${i}]`;
      if (!KINDS.includes(k.kind)) p.push(`${at}.kind: flag, text or sun`);
      if (!inRange(k.x, 0, 1) || !inRange(k.y, 0, 1)) p.push(`${at}: x and y from 0 to 1`);
      if (!inRange(k.s, MIN_SIZE, MAX_SIZE)) p.push(`${at}.s: from ${MIN_SIZE} to ${MAX_SIZE}`);
      if (!inRange(k.r, -Math.PI, Math.PI)) p.push(`${at}.r: from −π to π`);
      if (k.a !== undefined && !inRange(k.a, 15, 100)) p.push(`${at}.a: from 15 to 100`);
      if (k.kind === 'text') {
        if (!k.slot || !has(k.slot)) p.push(`${at}.slot: no text ${k.slot} in every language`);
        if (k.color !== undefined && !(k.color in COLORS)) p.push(`${at}.color: white, gold, red or green`);
      } else if (k.slot !== undefined || k.color !== undefined) p.push(`${at}: only a text has a slot and a colour`);
    });
  return p;
}

/** What is wrong with a list of templates: each one's problems, and ids used twice. @param {Moment[]} list @param {(key: string) => boolean} has */
export function checkMoments(list, has) {
  const seen = new Set();
  return list.flatMap((m) => {
    const p = checkMoment(m, has).map((x) => `${m.id}: ${x}`);
    if (seen.has(m.id)) p.push(`${m.id}: id used twice`);
    seen.add(m.id);
    return p;
  });
}

/**
 * The templates in the order to show them on date d: the next occasion first (one up to a week past still counts as
 * now), then the later ones, then those for any day.
 * @param {Moment[]} list @param {Date} [d] @returns {Moment[]}
 */
export function orderMoments(list, d = new Date()) {
  const y = d.getFullYear(),
    day = (/** @type {number} */ yy, /** @type {number} */ m, /** @type {number} */ dd) => Date.UTC(yy, m - 1, dd) / 864e5,
    today = day(y, d.getMonth() + 1, d.getDate());
  const wait = (/** @type {Moment} */ m) => {
    if (!m.on) return Infinity;
    const n = day(y, m.on[0], m.on[1]) - today;
    return n < -7 ? day(y + 1, m.on[0], m.on[1]) - today : n;
  };
  return [...list].sort((a, b) => wait(a) - wait(b));
}
