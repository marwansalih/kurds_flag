// @ts-check
// App state, saved preferences and undo history (issue #15, step 7). Checked by TypeScript in strict mode.
// Preferences are small settings only (style, sizes, text, language); photos and videos are never stored here.
// The opt-in saved edit (issue #23) is in src/keep.js.
import { isLang } from './i18n.js';

/**
 * Everything the editor shows. zoom, ox and oy place the photo; t is the animation time 0–1.
 * @typedef {object} State
 * @property {boolean} enhance @property {string} style
 * @property {HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | null} media @property {'' | 'image' | 'video'} kind
 * @property {number} zoom @property {number} ox @property {number} oy @property {number} size @property {number} alpha
 * @property {number} speed @property {number} t @property {boolean} anim @property {boolean} useText @property {string} text
 * @property {boolean} compare @property {boolean} muted @property {number} vStart @property {number} vLen
 * @property {boolean} moved the user has placed the photo, so face centring must not move it
 * @property {import('./sticker.js').Sticker[]} layers flag stickers, texts and suns over the picture (issues #17, #18), bottom first
 * @property {'square' | 'vertical' | 'small'} vsize the video size (issue #19): 1080 square, 1080 × 1920 Story, or 720 square
 * @property {boolean} keep "Keep my edit on this device" is on (issue #23)
 */

/** @returns {State} */
export function createState() {
  return {
    enhance: false,
    style: '',
    media: null,
    kind: '',
    zoom: 1,
    ox: 0,
    oy: 0,
    size: 10,
    alpha: 100,
    speed: 100,
    t: 0.2,
    anim: false,
    useText: true,
    text: '',
    compare: false,
    muted: true,
    vStart: 0,
    vLen: 15,
    moved: false,
    layers: [],
    vsize: 'square',
    keep: false,
  };
}

const KEY = 'kff';
/** Settings restored on the next visit. */
const PREF_KEYS = /** @type {const} */ (['style', 'size', 'alpha', 'speed', 'anim', 'useText', 'text', 'enhance', 'vsize', 'keep']);

/** The saved preferences, or {} when there are none or they can't be read. @returns {Record<string, any>} */
export function loadPrefs() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch (e) {
    return {};
  }
}

/** Copies saved preferences into the state. @param {State} st @param {Record<string, any>} saved */
export function applyPrefs(st, saved) {
  const s = /** @type {Record<string, any>} */ (st);
  for (const k of PREF_KEYS) if (k in saved) s[k] = saved[k];
}

/** Saves the preferences; silently does nothing when storage is unavailable. @param {State} st @param {string} lang */
export function savePrefs(st, lang) {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        enhance: st.enhance,
        style: st.style,
        size: st.size,
        alpha: st.alpha,
        speed: st.speed,
        anim: st.anim,
        useText: st.useText,
        text: st.text,
        vsize: st.vsize,
        keep: st.keep,
        lang,
      }),
    );
  } catch (e) {}
}

/**
 * The interface language: the saved choice, else the first browser language we have, else English.
 * Persian readers get Sorani. Kurdish (`ku`, `kmr`) gets Kurmanji in Latin script; Kurdish in Arabic script gets Badini.
 * @param {Record<string, any>} saved @param {readonly string[]} [langs] browser languages
 */
export function detectLang(saved, langs = navigator.languages || [navigator.language || '']) {
  if (isLang(saved.lang)) return saved.lang;
  for (const l of langs) {
    const x = l.toLowerCase();
    if (x.startsWith('ckb')) return 'ckb';
    if (x.startsWith('ku-arab') || x.startsWith('kmr-arab')) return 'bdn';
    if (x.startsWith('ku') || x.startsWith('kmr')) return 'kmr';
    if (x.startsWith('ar')) return 'ar';
    if (x.startsWith('fa')) return 'ckb';
    if (x.startsWith('en')) return 'en';
  }
  return 'en';
}

/** The frame suggested for the date: Flag Day in December until the 24th, Newroz from 10 to 25 March. @param {Date} [d] */
export function seasonal(d = new Date()) {
  const m = d.getMonth() + 1,
    day = d.getDate();
  if (m === 12 && day <= 24) return 'flagday';
  if (m === 3 && day >= 10 && day <= 25) return 'newroz';
  return 'ring';
}

/** The settings undo and redo restore. @param {State} st */
export const snapshot = (st) =>
  JSON.stringify({
    style: st.style,
    size: st.size,
    alpha: st.alpha,
    zoom: st.zoom,
    ox: st.ox,
    oy: st.oy,
    text: st.text,
    useText: st.useText,
    anim: st.anim,
    enhance: st.enhance,
    layers: st.layers,
  });

/** Undo and redo over snapshots, at most `max` steps back. A new change clears the redo steps. */
export class History {
  /** @param {() => string} snap the current snapshot @param {number} [max] */
  constructor(snap, max = 60) {
    this.snap = snap;
    this.max = max;
    /** @type {string[]} */
    this.past = [];
    /** @type {string[]} */
    this.future = [];
    this.last = '';
  }
  /** Starts from the current state, with nothing to undo. */
  reset() {
    this.last = this.snap();
  }
  /** Records the current state if it changed. @returns {boolean} whether it changed */
  commit() {
    const x = this.snap();
    if (x === this.last) return false;
    this.past.push(this.last);
    if (this.past.length > this.max) this.past.shift();
    this.future.length = 0;
    this.last = x;
    return true;
  }
  /** Steps back: apply() gets the settings to restore. @param {(s: Record<string, any>) => void} apply @returns {boolean} */
  undo(apply) {
    const s = this.past.pop();
    if (s === undefined) return false;
    this.future.push(this.last);
    apply(JSON.parse(s));
    this.last = this.snap();
    return true;
  }
  /** Steps forward again. @param {(s: Record<string, any>) => void} apply @returns {boolean} */
  redo(apply) {
    const s = this.future.pop();
    if (s === undefined) return false;
    this.past.push(this.last);
    apply(JSON.parse(s));
    this.last = this.snap();
    return true;
  }
}
