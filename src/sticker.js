// @ts-check
// The flag sticker (issue #17): a flag with the sun that the user places, resizes, rotates and fades.
// Positions are fractions of the square, so the same sticker draws at every export size.
// Checked by TypeScript in strict mode (tsconfig.strict.json).
import { flagCanvas } from './draw.js';

/**
 * x, y: centre (0–1 of the square); s: width (fraction of the square); r: rotation (radians); a: opacity (%).
 * @typedef {{ x: number, y: number, s: number, r: number, a: number }} Sticker
 */
/** @typedef {'body' | 'resize' | 'rotate'} StickerPart */

/** Height / width, the flag's 3:2 shape. */
export const ASPECT = 2 / 3;
export const MIN_SIZE = 0.08;
export const MAX_SIZE = 1.2;

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
/** An angle in (−π, π]. @param {number} a */
const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** A new sticker: upper right, slightly tilted. @returns {Sticker} */
export const newSticker = () => ({ x: 0.72, y: 0.3, s: 0.34, r: -0.14, a: 100 });

/** Moved by dx, dy (fractions of the square); the centre stays inside the square. @param {Sticker} k @param {number} dx @param {number} dy @returns {Sticker} */
export const moveSticker = (k, dx, dy) => ({ ...k, x: clamp(k.x + dx, 0, 1), y: clamp(k.y + dy, 0, 1) });
/** Scaled by f, within MIN_SIZE–MAX_SIZE. @param {Sticker} k @param {number} f @returns {Sticker} */
export const scaleSticker = (k, f) => ({ ...k, s: clamp(k.s * f, MIN_SIZE, MAX_SIZE) });
/** Rotated by da radians. @param {Sticker} k @param {number} da @returns {Sticker} */
export const rotateSticker = (k, da) => ({ ...k, r: norm(k.r + da) });

/**
 * The sticker's outline in square pixels: its corners, clockwise from top left, and the rotate handle,
 * `gap` pixels above the middle of the top edge.
 * @param {Sticker} k @param {number} S square size @param {number} gap
 */
export function stickerOutline(k, S, gap) {
  const cx = k.x * S,
    cy = k.y * S,
    hw = (k.s * S) / 2,
    hh = hw * ASPECT,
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
 * Which part of the sticker a point (square pixels) is on. Handles count only when they are shown.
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
    hw = (k.s * S) / 2,
    hh = hw * ASPECT;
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
 * @param {Sticker} k0 the sticker when the gesture started @param {StickerPart} part @param {number} S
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
 * Draws the sticker. The flag is drawn once at full size and scaled, so it stays sharp at every size.
 * @param {CanvasRenderingContext2D} c @param {number} s square size @param {Sticker} k
 */
export function drawSticker(c, s, k) {
  const w = k.s * s,
    h = w * ASPECT,
    F = flagCanvas(1080, 720, '');
  c.save();
  c.globalAlpha = k.a / 100;
  c.translate(k.x * s, k.y * s);
  c.rotate(k.r);
  c.shadowColor = 'rgba(0,0,0,.3)';
  c.shadowBlur = w * 0.04;
  c.shadowOffsetY = w * 0.015;
  c.drawImage(F, -w / 2, -h / 2, w, h);
  c.restore();
}
