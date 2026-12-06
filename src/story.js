// @ts-check
// Share images: the 1080 × 1920 Story (issue #15, step 7), a 1080 × 1350 post and a 1640 × 624 Facebook cover (issue #21).
// Each is the flag with a sunburst, the framed picture in a circle, the title, the call to action and the site address,
// placed by a layout. Checked by TypeScript in strict mode (tsconfig.strict.json).
// The Story's arithmetic is kept exactly as before, so its image is pixel-identical.
import { C, TAU, SITE } from './constants.js';
import { t, isRtl } from './i18n.js';
import { stripes, font } from './draw.js';

/** Splits text into lines no wider than maxW. @param {CanvasRenderingContext2D} c @param {string} text @param {number} maxW */
function wrap(c, text, maxW) {
  const words = text.split(' '),
    /** @type {string[]} */
    lines = [];
  let cur = '';
  for (const w of words) {
    const n = cur ? cur + ' ' + w : w;
    if (c.measureText(n).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = n;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** @typedef {'story' | 'post' | 'cover'} ShareKind */
/** The share images, in the order the size switcher shows them. @type {readonly ShareKind[]} */
export const SHARE_KINDS = ['story', 'post', 'cover'];

/**
 * Where everything goes, in pixels.
 * The picture circle has radius r around (cx, cy); k scales its rays, ring and shadow (1 in the Story).
 * The title is centred on (x, y) in lines of at most maxW, and shrinks until it fits in `lines` lines.
 * Every text sits inside one stripe; the call to action has its own colour, for the white stripe.
 * The address pill hangs from its top centre and is scaled by its own k.
 * @typedef {object} Layout
 * @property {number} W @property {number} H
 * @property {number} cx @property {number} cy @property {number} r @property {number} k
 * @property {{ x: number, y: number, size: number, maxW: number, lh: number, lines: number }} title
 * @property {{ x: number, y: number, size: number, color: string }} cta
 * @property {{ x: number, y: number, k: number }} pill
 * @property {{ x: number, y: number, size: number }} tag
 */

/**
 * The layout of a share image. The cover puts the text beside the picture, inside the middle 1110 px that
 * Facebook shows on phones; right-to-left languages mirror it, as Facebook mirrors its page.
 * @param {ShareKind} kind @param {boolean} rtl
 * @returns {Layout}
 */
export function layout(kind, rtl) {
  if (kind === 'post')
    return {
      W: 1080,
      H: 1350,
      cx: 540,
      cy: 660,
      r: 306,
      k: 0.68,
      title: { x: 540, y: 150, size: 64, maxW: 940, lh: 78, lines: 3 },
      cta: { x: 540, y: 1130, size: 44, color: '#fff' },
      pill: { x: 540, y: 1170, k: 0.68 },
      tag: { x: 540, y: 1290, size: 30 },
    };
  if (kind === 'cover') {
    const m = (/** @type {number} */ x) => (rtl ? 1640 - x : x);
    return {
      W: 1640,
      H: 624,
      cx: m(1100),
      cy: 312,
      r: 198,
      k: 0.44,
      title: { x: m(560), y: 104, size: 52, maxW: 500, lh: 62, lines: 2 },
      cta: { x: m(560), y: 268, size: 40, color: C.green },
      pill: { x: m(560), y: 314, k: 0.6 },
      tag: { x: m(560), y: 520, size: 30 },
    };
  }
  return {
    W: 1080,
    H: 1920,
    cx: 540,
    cy: 960,
    r: 450,
    k: 1,
    title: { x: 540, y: 250, size: 78, maxW: 920, lh: 96, lines: 3 },
    cta: { x: 540, y: 1560, size: 56, color: '#fff' },
    pill: { x: 540, y: 1625, k: 1 },
    tag: { x: 540, y: 1790, size: 40 },
  };
}

/**
 * The title's font size and lines: balanced lines of at most maxW, shrinking the font until they fit in T.lines lines.
 * Leaves the context's font set to the result.
 * @param {CanvasRenderingContext2D} c @param {string} text @param {Layout['title']} T
 * @returns {{ size: number, lines: string[] }}
 */
export function fitTitle(c, text, T) {
  for (let size = T.size; ; size -= 4) {
    c.font = font(size);
    let lines = wrap(c, text, T.maxW);
    if (lines.length > 1) {
      // Balanced lines, unless balancing needs more lines than there is room for.
      const even = wrap(c, text, Math.min(T.maxW, (c.measureText(text).width / lines.length) * 1.12));
      if (even.length <= T.lines) lines = even;
    }
    if (lines.length <= T.lines || size <= 24) return { size, lines: lines.slice(0, T.lines) };
  }
}

/**
 * Draws a share image.
 * @param {ShareKind} kind
 * @param {(c: CanvasRenderingContext2D, size: number) => void} picture draws the framed picture into a square of the given size
 * @returns {HTMLCanvasElement}
 */
export function renderShare(kind, picture) {
  const rtl = isRtl(),
    L = layout(kind, rtl),
    { W, H, cx, cy, r, k } = L,
    o = document.createElement('canvas');
  o.width = W;
  o.height = H;
  const c = /** @type {CanvasRenderingContext2D} */ (o.getContext('2d'));
  stripes(c, 0, 0, W, H);
  c.fillStyle = C.gold;
  for (let i = 0; i < 21; i++) {
    const a = (i * TAU) / 21 - Math.PI / 2,
      hw = (Math.PI / 21) * 0.5;
    c.beginPath();
    c.moveTo(cx + (r + 10 * k) * Math.cos(a - hw), cy + (r + 10 * k) * Math.sin(a - hw));
    c.lineTo(cx + (r + 170 * k) * Math.cos(a), cy + (r + 170 * k) * Math.sin(a));
    c.lineTo(cx + (r + 10 * k) * Math.cos(a + hw), cy + (r + 10 * k) * Math.sin(a + hw));
    c.fill();
  }
  const p = document.createElement('canvas');
  p.width = p.height = Math.round(2 * r);
  picture(/** @type {CanvasRenderingContext2D} */ (p.getContext('2d')), p.width);
  c.save();
  c.shadowColor = 'rgba(0,0,0,.35)';
  c.shadowBlur = 40 * k;
  c.shadowOffsetY = 12 * k;
  c.beginPath();
  c.arc(cx, cy, r + 14 * k, 0, TAU);
  c.fillStyle = '#fff';
  c.fill();
  c.restore();
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, TAU);
  c.clip();
  c.drawImage(p, cx - r, cy - r, 2 * r, 2 * r);
  c.restore();
  c.direction = rtl ? 'rtl' : 'ltr';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const T = L.title,
    { size, lines } = fitTitle(c, /** @type {string} */ (t('storyTitle')), T),
    lh = (T.lh * size) / T.size;
  c.fillStyle = '#fff';
  c.shadowColor = 'rgba(0,0,0,.25)';
  c.shadowBlur = 12 * k;
  lines.forEach((ln, i) => c.fillText(ln, T.x, T.y - ((lines.length - 1) * lh) / 2 + i * lh));
  c.shadowBlur = 0;
  c.fillStyle = L.cta.color;
  c.font = font(L.cta.size);
  c.fillText(t('storyCta'), L.cta.x, L.cta.y);
  const url = SITE.replace('https://', '').replace(/\/$/, ''),
    P = L.pill;
  c.font = font(44 * P.k);
  const uw = c.measureText(url).width + 70 * P.k;
  c.fillStyle = C.gold;
  c.beginPath();
  // Older browsers (Safari before 16) have no roundRect: a plain rectangle there.
  if (typeof c.roundRect === 'function') c.roundRect(P.x - uw / 2, P.y, uw, 96 * P.k, 48 * P.k);
  else c.rect(P.x - uw / 2, P.y, uw, 96 * P.k);
  c.fill();
  c.direction = 'ltr';
  c.fillStyle = '#111412';
  c.fillText(url, P.x, P.y + 50 * P.k);
  c.fillStyle = '#fff';
  c.font = font(L.tag.size, 500);
  c.fillText('#KurdistanFlag', L.tag.x, L.tag.y);
  return o;
}

/** The Story image. @param {(c: CanvasRenderingContext2D, size: number) => void} picture */
export const renderStory = (picture) => renderShare('story', picture);
