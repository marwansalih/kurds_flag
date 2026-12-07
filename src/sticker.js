// @ts-check
// Layers (issue #18): flag stickers (issue #17), texts and suns that the user places, resizes, rotates and fades,
// drawn over the picture in a stacking order. Positions are fractions of the square, so a layer draws the same at every
// export size. Checked by TypeScript in strict mode (tsconfig.strict.json).
import { C } from './constants.js';
import { flagCanvas, drawSun, font, textWidth } from './draw.js';

/**
 * One layer. x, y: centre (0–1 of the square); s: size (a flag's or sun's width as a fraction of the square; for a text,
 * its font size is s × TEXT_EM of the square); r: rotation (radians); a: opacity (%).
 * kind: what it shows, a flag when left out. text, color: a text layer's words and colour.
 * @typedef {{ x: number, y: number, s: number, r: number, a: number, kind?: Kind, text?: string, color?: Colour }} Sticker
 */
/** @typedef {'flag' | 'text' | 'sun'} Kind */
/** @typedef {'white' | 'gold' | 'red' | 'green'} Colour */
/** @typedef {'body' | 'resize' | 'rotate'} StickerPart */

/** A flag's height / width, the flag's 3:2 shape. */
export const ASPECT = 2 / 3;
export const MIN_SIZE = 0.08;
export const MAX_SIZE = 1.2;
/** A text layer's font size per unit of size: 0.08 to 1.2 gives 2% to 30% of the square. */
export const TEXT_EM = 0.25;
/** The most layers at once, and the longest text. */
export const MAX_LAYERS = 10;
export const MAX_TEXT = 36;
export const KINDS = /** @type {const} */ (['flag', 'text', 'sun']);
/** The text colours: the flag's. */
export const COLORS = /** @type {const} */ ({ white: C.white, gold: C.gold, red: C.red, green: C.green });
/** Right-to-left letters: Hebrew, Arabic and the Kurdish letters of the Arabic script. */
const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
/** An angle in (−π, π]. @param {number} a */
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * A new layer: a flag upper right, slightly tilted; a text across the lower middle; a sun upper left.
 * @param {Kind} kind @param {string} [text] @returns {Sticker}
 */
export function newLayer(kind, text = '') {
  if (kind === 'text') return { kind, x: 0.5, y: 0.7, s: 0.32, r: 0, a: 100, text: text.slice(0, MAX_TEXT), color: 'white' };
  if (kind === 'sun') return { kind, x: 0.28, y: 0.28, s: 0.24, r: 0, a: 100 };
  return { kind: 'flag', x: 0.72, y: 0.3, s: 0.34, r: -0.14, a: 100 };
}
/** A new flag sticker. @returns {Sticker} */
export const newSticker = () => newLayer('flag');

/** Moved by dx, dy (fractions of the square); the centre stays inside the square. @param {Sticker} k @param {number} dx @param {number} dy @returns {Sticker} */
export const moveSticker = (k, dx, dy) => ({ ...k, x: clamp(k.x + dx, 0, 1), y: clamp(k.y + dy, 0, 1) });
/** Scaled by f, within MIN_SIZE–MAX_SIZE. @param {Sticker} k @param {number} f @returns {Sticker} */
export const scaleSticker = (k, f) => ({ ...k, s: clamp(k.s * f, MIN_SIZE, MAX_SIZE) });
/** Rotated by da radians. @param {Sticker} k @param {number} da @returns {Sticker} */
export const rotateSticker = (k, da) => ({ ...k, r: norm(k.r + da) });

/** Half the width and half the height of a layer's box, in square pixels. @param {Sticker} k @param {number} S square size */
export function halfSize(k, S) {
  if (k.kind === 'text') {
    const fs = k.s * S * TEXT_EM;
    return { hw: (fs * textWidth(k.text || '')) / 200, hh: fs * 0.65 };
  }
  const hw = (k.s * S) / 2;
  return { hw, hh: k.kind === 'sun' ? hw : hw * ASPECT };
}

/**
 * The layer's outline in square pixels: its corners, clockwise from top left, and the rotate handle,
 * `gap` pixels above the middle of the top edge.
 * @param {Sticker} k @param {number} S square size @param {number} gap
 */
export function stickerOutline(k, S, gap) {
  const cx = k.x * S,
    cy = k.y * S,
    { hw, hh } = halfSize(k, S),
    cos = Math.cos(k.r),
    sin = Math.sin(k.r);
  const at = (/** @type {number} */ lx, /** @type {number} */ ly) => ({ x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos });
  return {
    corners: [at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)],
    top: at(0, -hh),
    handle: at(0, -hh - gap),
  };
}

/**
 * Which part of the layer a point (square pixels) is on. Handles count only when they are shown.
 * @param {Sticker} k @param {number} S square size @param {number} px @param {number} py
 * @param {number} tol how close counts as on a handle @param {number} gap rotate handle distance above the top edge
 * @param {boolean} handles @returns {StickerPart | null}
 */
export function hitSticker(k, S, px, py, tol, gap, handles) {
  const dx = px - k.x * S,
    dy = py - k.y * S,
    cos = Math.cos(-k.r),
    sin = Math.sin(-k.r),
    lx = dx * cos - dy * sin,
    ly = dx * sin + dy * cos,
    { hw, hh } = halfSize(k, S);
  if (handles) {
    if (Math.hypot(lx, ly + hh + gap) <= tol) return 'rotate';
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      if (Math.hypot(lx - sx * hw, ly - sy * hh) <= tol) return 'resize';
  }
  if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) return 'body';
  return null;
}

/**
 * Resizing or rotating with one pointer, from where it started (p0) to where it is (p), around the centre.
 * @param {Sticker} k0 the layer when the gesture started @param {StickerPart} part @param {number} S
 * @param {{ x: number, y: number }} p0 @param {{ x: number, y: number }} p square pixels @returns {Sticker}
 */
export function dragHandle(k0, part, S, p0, p) {
  const cx = k0.x * S,
    cy = k0.y * S;
  if (part === 'resize') {
    const d0 = Math.hypot(p0.x - cx, p0.y - cy);
    return d0 ? scaleSticker(k0, Math.hypot(p.x - cx, p.y - cy) / d0) : k0;
  }
  if (part === 'rotate') return rotateSticker(k0, Math.atan2(p.y - cy, p.x - cx) - Math.atan2(p0.y - cy, p0.x - cx));
  return moveSticker(k0, (p.x - p0.x) / S, (p.y - p0.y) / S);
}

/**
 * Draws a layer. The flag is drawn once at full size and scaled, so it stays sharp at every size.
 * A text is drawn in the frame's font with a dark outline, so it reads on any photo.
 * @param {CanvasRenderingContext2D} c @param {number} s square size @param {Sticker} k
 */
export function drawLayer(c, s, k) {
  const w = k.s * s;
  c.save();
  c.globalAlpha = k.a / 100;
  c.translate(k.x * s, k.y * s);
  c.rotate(k.r);
  if (k.kind === 'text') {
    const fs = w * TEXT_EM,
      text = k.text || '';
    c.font = font(fs);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = RTL.test(text) ? 'rtl' : 'ltr';
    c.lineJoin = 'round';
    c.lineWidth = fs * 0.16;
    c.strokeStyle = 'rgba(0,0,0,.55)';
    c.strokeText(text, 0, 0);
    c.fillStyle = COLORS[k.color || 'white'] || C.white;
    c.fillText(text, 0, 0);
  } else {
    c.shadowColor = 'rgba(0,0,0,.3)';
    c.shadowBlur = w * 0.04;
    c.shadowOffsetY = w * 0.015;
    if (k.kind === 'sun') drawSun(c, 0, 0, w / 2);
    else {
      const h = w * ASPECT;
      c.drawImage(flagCanvas(1080, 720, ''), -w / 2, -h / 2, w, h);
    }
  }
  c.restore();
}

/**
 * Layers read back from storage, checked: values are clamped, an unknown kind becomes a flag, and anything that isn't
 * a layer is dropped. At most MAX_LAYERS. @param {unknown} v @returns {Sticker[]}
 */
export function cleanLayers(v) {
  if (!Array.isArray(v)) return [];
  const num = (/** @type {unknown} */ x, /** @type {number} */ d) => (typeof x === 'number' && isFinite(x) ? x : d);
  /** @type {Sticker[]} */
  const out = [];
  for (const k of v) {
    if (out.length >= MAX_LAYERS) break;
    if (!k || typeof k !== 'object') continue;
    /** @type {Kind} */
    const kind = KINDS.includes(k.kind) ? k.kind : 'flag';
    /** @type {Sticker} */
    const L = {
      kind,
      x: clamp(num(k.x, 0.5), 0, 1),
      y: clamp(num(k.y, 0.5), 0, 1),
      s: clamp(num(k.s, 0.34), MIN_SIZE, MAX_SIZE),
      r: norm(num(k.r, 0)),
      a: clamp(num(k.a, 100), 15, 100),
    };
    if (kind === 'text') {
      L.text = typeof k.text === 'string' ? k.text.slice(0, MAX_TEXT) : '';
      L.color = typeof k.color === 'string' && k.color in COLORS ? k.color : 'white';
    }
    out.push(L);
  }
  return out;
}
