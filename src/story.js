// @ts-check
// The 1080 × 1920 Story image (issue #15, step 7). Checked by TypeScript in strict mode (tsconfig.strict.json).
// Arithmetic is kept exactly as before, so the image is pixel-identical.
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

/**
 * Draws the Story: the flag with a sunburst, the framed picture in a circle, the title, the call to action and the site address.
 * @param {(c: CanvasRenderingContext2D, size: number) => void} picture draws the framed picture into a square of the given size
 * @returns {HTMLCanvasElement}
 */
export function renderStory(picture) {
  const W = 1080,
    H = 1920,
    o = document.createElement('canvas');
  o.width = W;
  o.height = H;
  const c = /** @type {CanvasRenderingContext2D} */ (o.getContext('2d'));
  stripes(c, 0, 0, W, H);
  const cy = H / 2,
    r = 450;
  c.fillStyle = C.gold;
  for (let i = 0; i < 21; i++) {
    const a = (i * TAU) / 21 - Math.PI / 2,
      hw = (Math.PI / 21) * 0.5;
    c.beginPath();
    c.moveTo(W / 2 + (r + 10) * Math.cos(a - hw), cy + (r + 10) * Math.sin(a - hw));
    c.lineTo(W / 2 + (r + 170) * Math.cos(a), cy + (r + 170) * Math.sin(a));
    c.lineTo(W / 2 + (r + 10) * Math.cos(a + hw), cy + (r + 10) * Math.sin(a + hw));
    c.fill();
  }
  const p = document.createElement('canvas');
  p.width = p.height = 900;
  picture(/** @type {CanvasRenderingContext2D} */ (p.getContext('2d')), 900);
  c.save();
  c.shadowColor = 'rgba(0,0,0,.35)';
  c.shadowBlur = 40;
  c.shadowOffsetY = 12;
  c.beginPath();
  c.arc(W / 2, cy, r + 14, 0, TAU);
  c.fillStyle = '#fff';
  c.fill();
  c.restore();
  c.save();
  c.beginPath();
  c.arc(W / 2, cy, r, 0, TAU);
  c.clip();
  c.drawImage(p, W / 2 - r, cy - r, 2 * r, 2 * r);
  c.restore();
  const rtl = isRtl();
  c.direction = rtl ? 'rtl' : 'ltr';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = font(78);
  const title = /** @type {string} */ (t('storyTitle'));
  let lines = wrap(c, title, 920);
  if (lines.length > 1) lines = wrap(c, title, Math.min(920, (c.measureText(title).width / lines.length) * 1.12));
  lines = lines.slice(0, 3);
  c.fillStyle = '#fff';
  c.shadowColor = 'rgba(0,0,0,.25)';
  c.shadowBlur = 12;
  lines.forEach((ln, i) => c.fillText(ln, W / 2, 250 - (lines.length - 1) * 48 + i * 96));
  c.shadowBlur = 0;
  c.font = font(56);
  c.fillText(t('storyCta'), W / 2, 1560);
  const url = SITE.replace('https://', '').replace(/\/$/, '');
  c.font = font(44);
  const uw = c.measureText(url).width + 70;
  c.fillStyle = C.gold;
  c.beginPath();
  // Older browsers (Safari before 16) have no roundRect: a plain rectangle there.
  if (typeof c.roundRect === 'function') c.roundRect(W / 2 - uw / 2, 1625, uw, 96, 48);
  else c.rect(W / 2 - uw / 2, 1625, uw, 96);
  c.fill();
  c.direction = 'ltr';
  c.fillStyle = '#111412';
  c.fillText(url, W / 2, 1675);
  c.fillStyle = '#fff';
  c.font = font(40, 500);
  c.fillText('#KurdistanFlag', W / 2, 1790);
  return o;
}
