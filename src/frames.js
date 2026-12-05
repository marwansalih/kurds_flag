// @ts-check
// The frames registry (issue #15, step 4). Checked by TypeScript in strict mode (tsconfig.strict.json).
// Each frame draws onto a transparent square layer; the app puts the photo underneath.
// Arithmetic is kept exactly as before, so frames are pixel-identical.
import { C, TAU } from './constants.js';
import { t as tx } from './i18n.js';
import { drawSun, stripes, font, flagCanvas, ripple, arcText, flatText, annulus, corners, medal, pill } from './draw.js';

/**
 * What a frame is drawn with.
 * @typedef {object} FrameArgs
 * @property {number} s canvas size
 * @property {number} R half the size
 * @property {number} t frame thickness in pixels (size % of s)
 * @property {number} size frame size setting, in %
 * @property {number} T animation time 0–1
 * @property {number} spin sun rotation for time T
 * @property {string} txt the user's text, or '' for none
 */
/** @typedef {(c: CanvasRenderingContext2D, a: FrameArgs) => void} Frame */

/** @type {Record<string, Frame>} */
export const FRAMES = {
  flagday(c, { s, R, t, spin, txt }) {
    const w = t * 1.25;
    corners(c, s);
    c.save();
    annulus(c, R, R - w, R);
    c.clip();
    stripes(c, 0, 0, s, s);
    c.restore();
    arcText(c, s, R - w / 2, w * 0.36, tx('flagDay'), '#fff', 'rgba(0,0,0,.5)', true);
    arcText(c, s, R - w / 2, w * 0.4, txt, '#fff');
    const r = Math.max(w * 0.62, s * 0.06);
    const mx = Math.min(R - w / 2, R - r * 1.06 - s * 0.012);
    medal(c, R + mx, R, r, C.red);
    c.fillStyle = C.red;
    c.font = font(r * 0.9);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('17', R + mx, R + r * 0.04);
    medal(c, R - mx, R, r, C.green);
    drawSun(c, R - mx, R, r * 0.78, spin * 3);
  },

  newroz(c, { s, R, t, T, txt }) {
    corners(c, s);
    annulus(c, R, R - t, R);
    c.fillStyle = '#2a0d05';
    c.fill();
    const g = c.createRadialGradient(R, R, R - t, R, R, R);
    g.addColorStop(0, C.red);
    g.addColorStop(0.55, '#ff7a00');
    g.addColorStop(1, C.gold);
    c.fillStyle = g;
    const N = 42;
    for (let i = 0; i < N; i++) {
      const a = (i * TAU) / N,
        hw = (TAU / N) * 0.62,
        ri = R - t,
        ro = R - t + t * (0.62 + 0.3 * Math.sin(T * TAU * 2 + i * 1.7) + 0.08 * Math.sin(i * 2.3));
      const p = (/** @type {number} */ r, /** @type {number} */ an) => [R + r * Math.cos(an), R + r * Math.sin(an)];
      const [x1, y1] = p(ri, a - hw),
        [x2, y2] = p(ri, a + hw),
        [xt, yt] = p(ro, a + 0.05 * Math.sin(T * TAU + i)),
        [cx1, cy1] = p(ri + (ro - ri) * 0.55, a - hw * 0.9),
        [cx2, cy2] = p(ri + (ro - ri) * 0.55, a + hw * 0.9);
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(cx1, cy1, xt, yt);
      c.quadraticCurveTo(cx2, cy2, x2, y2);
      c.closePath();
      c.fill();
    }
    annulus(c, R, R - t, R - t * 0.88);
    c.fillStyle = C.green;
    c.fill();
    arcText(c, s, R - t * 0.5, t * 0.4, tx('newroz'), '#fff', 'rgba(0,0,0,.6)', true);
    if (txt) pill(c, s, R - t * 0.55, t * 0.42, txt, t * 0.7, C.green);
  },

  ring(c, { s, R, t, spin, txt }) {
    corners(c, s);
    c.save();
    annulus(c, R, R - t, R);
    c.clip();
    stripes(c, 0, 0, s, s);
    c.restore();
    arcText(c, s, R - t / 2, t * 0.46, txt, '#fff');
    const br = Math.max(t * 1.05, s * 0.075),
      a = -Math.PI / 4,
      bd = Math.min(R - t / 2, R - br - s * 0.012),
      bx = R + bd * Math.cos(a),
      by = R + bd * Math.sin(a);
    c.beginPath();
    c.arc(bx, by, br, 0, TAU);
    c.fillStyle = '#fff';
    c.fill();
    c.lineWidth = s * 0.007;
    c.strokeStyle = C.red;
    c.stroke();
    drawSun(c, bx, by, br * 0.78, spin * 3);
  },

  rings(c, { s, R, t, spin, txt }) {
    corners(c, s);
    /** @type {[string, number, number][]} */
    const bands = [
      [C.red, R - t / 3, R],
      [C.white, R - (2 * t) / 3, R - t / 3],
      [C.green, R - t, R - (2 * t) / 3],
    ];
    bands.forEach(([col, a, b]) => {
      annulus(c, R, a, b + 0.5);
      c.fillStyle = col;
      c.fill();
    });
    arcText(c, s, R - t / 2, t * 0.42, txt, '#fff', 'rgba(0,0,0,.55)');
    const br = Math.max(t * 0.9, s * 0.06),
      by = Math.max(t / 2, br + s * 0.012);
    c.beginPath();
    c.arc(R, by, br, 0, TAU);
    c.fillStyle = '#fff';
    c.fill();
    drawSun(c, R, by, br * 0.8, spin * 3);
  },

  arc(c, { s, R, t, spin, txt }) {
    const bw = t * 1.5,
      rc = R - bw / 2 - s * 0.012,
      a0 = Math.PI * 0.06,
      a1 = Math.PI * 0.94;
    c.lineCap = 'butt';
    /** @type {[string, number][]} */
    const bands = [
      [C.green, rc + bw / 3],
      [C.white, rc],
      [C.red, rc - bw / 3],
    ];
    bands.forEach(([col, r]) => {
      c.beginPath();
      c.arc(R, R, r, a0, a1);
      c.lineWidth = bw / 3 + 1;
      c.strokeStyle = col;
      c.stroke();
    });
    if (txt) arcText(c, s, rc, bw * 0.22, txt, '#1d6b33');
    [a0, a1].forEach((a) => {
      const x = R + rc * Math.cos(a),
        y = R + rc * Math.sin(a),
        r = bw * 0.62;
      medal(c, x, y, r, C.green);
      drawSun(c, x, y, r * 0.8, spin * 3);
    });
  },

  sun(c, { s, R, t, spin, txt }) {
    corners(c, s);
    annulus(c, R, R - t, R);
    c.fillStyle = '#fff';
    c.fill();
    c.fillStyle = C.gold;
    for (let i = 0; i < 21; i++) {
      const a = (i * TAU) / 21 + spin,
        hw = (Math.PI / 21) * 0.55,
        ri = R - t,
        ro = R - t * 0.14;
      c.beginPath();
      c.moveTo(R + ri * Math.cos(a - hw), R + ri * Math.sin(a - hw));
      c.lineTo(R + ro * Math.cos(a), R + ro * Math.sin(a));
      c.lineTo(R + ri * Math.cos(a + hw), R + ri * Math.sin(a + hw));
      c.fill();
    }
    annulus(c, R, R - t * 0.14, R);
    c.fillStyle = C.red;
    c.fill();
    annulus(c, R, R - t, R - t * 0.86);
    c.fillStyle = C.green;
    c.fill();
    if (txt) pill(c, s, R - t * 0.55, t * 0.44, txt, t * 0.7, C.green);
  },

  wave(c, { s, R, size, T, spin, txt }) {
    const h = s * (0.16 + (size / 100) * 1.15),
      y0 = s - h,
      k = Math.sin(T * TAU) * h * 0.14,
      k2 = Math.cos(T * TAU) * h * 0.14;
    c.save();
    c.beginPath();
    c.moveTo(0, y0 + h * 0.25 + k2 * 0.5);
    c.bezierCurveTo(s * 0.3, y0 - h * 0.15 + k, s * 0.6, y0 + h * 0.45 - k, s, y0 + k2 * 0.5);
    c.lineTo(s, s);
    c.lineTo(0, s);
    c.closePath();
    c.clip();
    c.translate(0, y0 - h * 0.2);
    c.fillStyle = C.red;
    c.fillRect(0, 0, s, h * 0.42);
    c.fillStyle = C.white;
    c.fillRect(0, h * 0.42, s, h * 0.3);
    c.fillStyle = C.green;
    c.fillRect(0, h * 0.72, s, h * 0.6);
    drawSun(c, s * 0.72, h * 0.57, h * 0.13, spin * 3);
    c.restore();
    if (txt) flatText(c, R, s - h * 0.19, Math.min(s * 0.045, h * 0.16), txt, s * 0.62);
  },

  flag(c, { s, R, size, T, txt }) {
    const h = Math.round(s * (0.26 + (size / 100) * 1.1)),
      F = flagCanvas(Math.round(s * 1.12), h, txt);
    ripple(c, F, R, s - h * 0.56, 0, h * 0.09, T, 3);
  },

  sash(c, { s, R, size, T, txt }) {
    const h = Math.round(s * (0.12 + (size / 100) * 0.9)),
      F = flagCanvas(Math.round(s * 1.1), h, txt);
    ripple(c, F, R + R * 0.6 * Math.SQRT1_2, R + R * 0.6 * Math.SQRT1_2, -Math.PI / 4, h * 0.07, T, 2.4);
  },

  corner(c, { s, R, size, T, txt }) {
    const fw = s * (0.26 + (size / 100) * 1.1),
      fh = fw * 0.66,
      px = s * 0.2,
      py = s * 0.86,
      top = py - fw * 1.15;
    c.fillStyle = '#c9cdd1';
    c.fillRect(px - s * 0.007, top, s * 0.014, py - top + s * 0.2);
    c.beginPath();
    c.arc(px, top, s * 0.016, 0, TAU);
    c.fillStyle = C.gold;
    c.fill();
    ripple(c, flagCanvas(Math.round(fw), Math.round(fh), ''), px + fw / 2, top + fh / 2 + s * 0.012, 0, fh * 0.06, T, 2);
    if (txt) flatText(c, R + s * 0.12, s * 0.86, s * 0.045, txt, s * 0.5);
  },
};

/**
 * Draws a frame by name; an unknown name draws nothing.
 * @param {CanvasRenderingContext2D} c @param {number} s canvas size @param {string} style
 * @param {number} T animation time 0–1 @param {string} txt text, or '' @param {number} size frame size in %
 */
export function drawFrame(c, s, style, T, txt, size) {
  const f = Object.prototype.hasOwnProperty.call(FRAMES, style) ? FRAMES[style] : null;
  if (f) f(c, { s, R: s / 2, t: (s * size) / 100, size, T, spin: (T * TAU) / 21, txt });
}

/** @type {Map<string, HTMLCanvasElement>} */
const layers = new Map();
/**
 * A reusable transparent square canvas for drawing a frame before blending it onto the picture.
 * cpu: a layer for a CPU-backed target (GIF frames), so compositing doesn't force a GPU read-back each frame.
 * @param {number} s @param {boolean} cpu
 */
function layer(s, cpu) {
  const k = cpu ? s + 'c' : String(s);
  let Lc = layers.get(k);
  if (!Lc) {
    Lc = document.createElement('canvas');
    Lc.width = Lc.height = s;
    if (cpu) Lc.getContext('2d', { willReadFrequently: true });
    layers.set(k, Lc);
  }
  return Lc;
}

/**
 * Draws a frame onto c at the given opacity, through a layer so overlapping parts don't add up.
 * @param {CanvasRenderingContext2D} c @param {number} s @param {string} style @param {number} T @param {string} txt
 * @param {number} size frame size in % @param {number} alpha opacity 0–1
 */
export function overlayFrame(c, s, style, T, txt, size, alpha) {
  const cpu = !!(c.getContextAttributes && c.getContextAttributes().willReadFrequently),
    Ly = layer(s, cpu),
    lc = /** @type {CanvasRenderingContext2D} */ (Ly.getContext('2d'));
  lc.clearRect(0, 0, s, s);
  drawFrame(lc, s, style, T, txt, size);
  c.save();
  c.globalAlpha = alpha;
  c.drawImage(Ly, 0, 0);
  c.restore();
}
