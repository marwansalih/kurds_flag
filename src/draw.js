// @ts-check
// Drawing primitives for the frames (issue #15, step 3). Checked by TypeScript in strict mode (tsconfig.strict.json).
// Pure canvas drawing: no app state. Arithmetic is kept exactly as before, so frames are pixel-identical.
import { C, TAU } from './constants.js';

/** @typedef {CanvasRenderingContext2D} Ctx */

/** The Kurdistan sun: 21 rays around a disc. @param {Ctx} c @param {number} x @param {number} y @param {number} r @param {number} [rot] */
export function drawSun(c, x, y, r, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = C.gold;
  c.beginPath();
  for (let i = 0; i < 42; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 21,
      rr = i % 2 ? r * 0.62 : r;
    c.lineTo(rr * Math.cos(a), rr * Math.sin(a));
  }
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(0, 0, r * 0.56, 0, TAU);
  c.fill();
  c.restore();
}

/** Red, white and green stripes. @param {Ctx} c @param {number} x @param {number} y @param {number} w @param {number} h */
export function stripes(c, x, y, w, h) {
  c.fillStyle = C.red;
  c.fillRect(x, y, w, h / 3 + 1);
  c.fillStyle = C.white;
  c.fillRect(x, y + h / 3, w, h / 3 + 1);
  c.fillStyle = C.green;
  c.fillRect(x, y + (2 * h) / 3, w, h / 3);
}

/** The canvas font: Rubik for Latin text, Vazirmatn for Kurdish and Arabic. @param {number} px @param {number} [w] weight */
export function font(px, w = 800) {
  return `${w} ${px}px Rubik,Vazirmatn,system-ui,sans-serif`;
}

/** @param {number} w @param {number} h */
function canvas(w, h) {
  const o = document.createElement('canvas');
  o.width = w;
  o.height = h;
  return o;
}
/** @param {HTMLCanvasElement} o @param {CanvasRenderingContext2DSettings} [opts] */
const ctx2d = (o, opts) => /** @type {Ctx} */ (o.getContext('2d', opts));

/** @type {Map<string, HTMLCanvasElement>} */
const flags = new Map();
/** A flat flag, with the sun and optionally a line of text (cached, 8 entries). @param {number} w @param {number} h @param {string} text */
export function flagCanvas(w, h, text) {
  const k = w + '|' + h + '|' + text,
    hit = flags.get(k);
  if (hit) return hit;
  const o = canvas(w, h),
    c = ctx2d(o);
  stripes(c, 0, 0, w, h);
  if (text) {
    drawSun(c, w * 0.5, h * 0.5, h * 0.19);
    let fs = (h / 3) * 0.5;
    c.font = font(fs);
    const m = c.measureText(text).width;
    if (m > w * 0.8) {
      fs *= (w * 0.8) / m;
      c.font = font(fs);
    }
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, (h * 5) / 6);
  } else drawSun(c, w * 0.5, h * 0.5, h * 0.22);
  flags.set(k, o);
  if (flags.size > 8) flags.delete(/** @type {string} */ (flags.keys().next().value));
  return o;
}

/**
 * Draws a flag canvas waving: thin columns shifted on a sine wave, lit or shaded by the slope.
 * @param {Ctx} c @param {HTMLCanvasElement} F flag @param {number} cx centre x @param {number} cy centre y @param {number} ang rotation
 * @param {number} amp wave height @param {number} T animation time 0–1 @param {number} waves number of half waves across
 */
export function ripple(c, F, cx, cy, ang, amp, T, waves) {
  const w = F.width,
    h = F.height,
    col = Math.max(2, Math.round(w / 320));
  /** @type {boolean | null} */
  let fill = null;
  c.save();
  c.translate(cx, cy);
  c.rotate(ang);
  for (let x = 0; x < w; x += col) {
    const ph = (x / w) * Math.PI * waves - T * TAU,
      dy = Math.sin(ph) * amp * (0.35 + (0.65 * x) / w),
      sh = Math.cos(ph);
    c.drawImage(F, x, 0, col, h, x - w / 2, dy - h / 2, col + 1, h);
    const lit = sh > 0;
    if (lit !== fill) {
      fill = lit;
      c.fillStyle = lit ? '#fff' : '#000';
    }
    // Same 8-bit alpha as an rgba() colour with 3 decimals.
    c.globalAlpha = Math.round(+(lit ? sh * 0.14 : -sh * 0.2).toFixed(3) * 255) / 255;
    c.fillRect(x - w / 2, dy - h / 2, col + 1, h);
    c.globalAlpha = 1;
  }
  c.restore();
}

/** The placeholder person shown before a photo is chosen. @param {Ctx} c @param {number} s */
export function sample(c, s) {
  const g = c.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, '#d7e5ef');
  g.addColorStop(1, '#a7c0d3');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
  c.fillStyle = '#6f8291';
  c.beginPath();
  c.ellipse(s * 0.5, s * 1.04, s * 0.38, s * 0.4, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = '#d9ad8b';
  c.beginPath();
  c.ellipse(s * 0.5, s * 0.43, s * 0.15, s * 0.185, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#2f241e';
  c.beginPath();
  c.ellipse(s * 0.5, s * 0.33, s * 0.165, s * 0.12, 0, Math.PI * 0.95, Math.PI * 2.05);
  c.fill();
}

/* Small LRU caches for drawn text; cleared when a font finishes loading. */
/** @type {Map<string, HTMLCanvasElement>} */
const strips = new Map();
/** @type {Map<string, { o: HTMLCanvasElement, x: number, y: number }>} */
const arcs = new Map();
/** @template V @param {Map<string, V>} m @param {string} k @param {() => V} make @param {number} max */
function cached(m, k, make, max) {
  let v = m.get(k);
  if (v) {
    m.delete(k);
    m.set(k, v);
    return v;
  }
  v = make();
  m.set(k, v);
  if (m.size > max) m.delete(/** @type {string} */ (m.keys().next().value));
  return v;
}

/** @type {Map<string, number>} */
const widths = new Map();
/** @type {Ctx | null} */
let measurer = null;
/** The width of a line of text at 100 px, plus 0.3 em of margin (cached). @param {string} text */
export function textWidth(text) {
  return cached(
    widths,
    text,
    () => {
      const m = measurer || (measurer = ctx2d(canvas(1, 1)));
      m.font = font(100);
      return m.measureText(text).width + 30;
    },
    64,
  );
}

/** Forgets drawn text and flags, e.g. after a font loads or the language changes. */
export function clearTextCaches() {
  flags.clear();
  strips.clear();
  arcs.clear();
  widths.clear();
}

/** @param {number} fs @param {string} text @param {string} col @param {string} [stroke] */
function textStrip(fs, text, col, stroke) {
  return cached(strips, [fs, text, col, stroke].join('|'), () => makeStrip(fs, text, col, stroke), 24);
}
/** @param {number} fs @param {string} text @param {string} col @param {string} [stroke] */
function makeStrip(fs, text, col, stroke) {
  const o = document.createElement('canvas'),
    oc = ctx2d(o);
  oc.font = font(fs);
  o.width = Math.ceil(oc.measureText(text).width + fs);
  o.height = Math.ceil(fs * 1.6);
  oc.font = font(fs);
  oc.textAlign = 'center';
  oc.textBaseline = 'middle';
  if (stroke) {
    oc.lineJoin = 'round';
    oc.lineWidth = fs * 0.22;
    oc.strokeStyle = stroke;
    oc.strokeText(text, o.width / 2, o.height / 2);
  }
  oc.fillStyle = col;
  oc.fillText(text, o.width / 2, o.height / 2);
  return o;
}

/**
 * Text along a circle, drawn as thin slices of a flat strip. The result is cached as one small canvas,
 * so animation frames draw it with a single call.
 * @param {Ctx} c @param {number} s canvas size @param {number} rad radius @param {number} fs font size @param {string} text
 * @param {string} col @param {string} [stroke] outline colour @param {boolean} [top] on the top half (reads left to right)
 */
export function arcText(c, s, rad, fs, text, col, stroke, top) {
  if (!text) return;
  const cpu = !!(c.getContextAttributes && c.getContextAttributes().willReadFrequently);
  const a = cached(arcs, [s, rad, fs, text, col, stroke, top, cpu].join('|'), () => makeArc(s, rad, fs, text, col, stroke, top, cpu), 12);
  c.drawImage(a.o, a.x, a.y);
}
/** @param {number} s @param {number} rad @param {number} fs @param {string} text @param {string} col @param {string | undefined} stroke @param {boolean | undefined} top @param {boolean} cpu */
function makeArc(s, rad, fs, text, col, stroke, top, cpu) {
  let o = textStrip(fs, text, col, stroke);
  const max = Math.PI * rad * 0.88;
  if (o.width > max) o = textStrip((fs * max) / o.width, text, col, stroke);
  const th = o.height,
    step = 2,
    R = s / 2,
    hd = Math.hypot(step / 2 + 0.3, th / 2) + 1,
    /** @type {[number, number, number, number][]} */
    sl = [];
  let x0 = s,
    y0 = s,
    x1 = 0,
    y1 = 0;
  for (let x = 0; x < o.width; x += step) {
    const a = top ? -Math.PI / 2 - o.width / rad / 2 + (x + step / 2) / rad : Math.PI / 2 + o.width / rad / 2 - (x + step / 2) / rad,
      px = R + rad * Math.cos(a),
      py = R + rad * Math.sin(a);
    sl.push([x, a, px, py]);
    x0 = Math.min(x0, px - hd);
    y0 = Math.min(y0, py - hd);
    x1 = Math.max(x1, px + hd);
    y1 = Math.max(y1, py + hd);
  }
  x0 = Math.max(0, Math.floor(x0));
  y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(s, Math.ceil(x1));
  y1 = Math.min(s, Math.ceil(y1));
  const out = canvas(Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  const c = ctx2d(out, cpu ? { willReadFrequently: true } : undefined);
  for (const [x, a, px, py] of sl) {
    c.save();
    c.translate(px - x0, py - y0);
    c.rotate(top ? a + Math.PI / 2 : a - Math.PI / 2);
    c.drawImage(o, x, 0, step, th, -step / 2 - 0.3, -th / 2, step + 0.6, th);
    c.restore();
  }
  return { o: out, x: x0, y: y0 };
}

/** Centred white text with a soft outline, shrunk to fit maxW. @param {Ctx} c @param {number} x @param {number} y @param {number} fs @param {string} text @param {number} maxW */
export function flatText(c, x, y, fs, text, maxW) {
  c.save();
  c.font = font(fs);
  const m = c.measureText(text).width;
  if (m > maxW) c.font = font((fs * maxW) / m);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = fs * 0.2;
  c.strokeStyle = 'rgba(0,0,0,.35)';
  c.strokeText(text, x, y);
  c.fillStyle = '#fff';
  c.fillText(text, x, y);
  c.restore();
}

/** A ring path between radii r1 and r2 around the centre (R, R). @param {Ctx} c @param {number} R @param {number} r1 @param {number} r2 */
export function annulus(c, R, r1, r2) {
  c.beginPath();
  c.arc(R, R, r2, 0, TAU);
  c.moveTo(R + r1, R);
  c.arc(R, R, r1, TAU, 0, true);
  c.closePath();
}

/** Fills the corners outside the circle with white. @param {Ctx} c @param {number} s */
export function corners(c, s) {
  const R = s / 2;
  c.beginPath();
  c.rect(0, 0, s, s);
  c.moveTo(R + R, R);
  c.arc(R, R, R, TAU, 0, true);
  c.fillStyle = '#fff';
  c.fill('evenodd');
}

/** A white disc with a coloured rim. @param {Ctx} c @param {number} x @param {number} y @param {number} r @param {string} ring */
export function medal(c, x, y, r, ring) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = '#fff';
  c.fill();
  c.lineWidth = r * 0.12;
  c.strokeStyle = ring;
  c.stroke();
}

/** A rounded band along the bottom of the circle with white text on it. @param {Ctx} c @param {number} s @param {number} rad @param {number} fs @param {string} txt @param {number} w @param {string} col */
export function pill(c, s, rad, fs, txt, w, col) {
  c.font = font(fs);
  const span = Math.min(c.measureText(txt).width / rad + (fs * 1.4) / rad, Math.PI * 0.9);
  c.beginPath();
  c.arc(s / 2, s / 2, rad, Math.PI / 2 - span / 2, Math.PI / 2 + span / 2);
  c.lineWidth = w;
  c.lineCap = 'round';
  c.strokeStyle = col;
  c.stroke();
  arcText(c, s, rad, fs, txt, '#fff');
}
