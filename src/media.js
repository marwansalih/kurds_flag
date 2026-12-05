// @ts-check
// Media loading and drawing (issue #15, step 5). Checked by TypeScript in strict mode (tsconfig.strict.json).
// Everything stays in the browser: files are read through object URLs and never uploaded.
import { LIM } from './constants.js';
import { sample } from './draw.js';

/** A photo (possibly downscaled to a canvas) or the playing video. @typedef {HTMLImageElement | HTMLCanvasElement | HTMLVideoElement} Media */
/** How the photo sits in the square. @typedef {{ zoom: number, ox: number, oy: number, enhance: boolean }} Placement */

/** Whether canvas filters work here (not in Safari before 18). */
export const CAN_FILTER = 'filter' in CanvasRenderingContext2D.prototype;

/** Width and height of a photo or video, or [0, 0] before it has loaded. @param {Media | null} m @returns {[number, number]} */
export function mediaSize(m) {
  if (!m) return [0, 0];
  const v = /** @type {Partial<HTMLVideoElement & HTMLImageElement>} */ (m);
  return [v.videoWidth || v.naturalWidth || m.width || 0, v.videoHeight || v.naturalHeight || m.height || 0];
}

/**
 * Draws the photo or video filling the square s × s (cover), zoomed and moved; the placeholder person without one.
 * @param {CanvasRenderingContext2D} c @param {number} s @param {Media | null} m @param {Placement} p
 */
export function drawMedia(c, s, m, p) {
  const [mw, mh] = mediaSize(m);
  if (!m || !mw) {
    sample(c, s);
    return;
  }
  const k = Math.max(s / mw, s / mh) * p.zoom,
    w = mw * k,
    h = mh * k;
  if (p.enhance && CAN_FILTER) c.filter = 'brightness(1.05) contrast(1.08) saturate(1.2)';
  c.drawImage(m, (s - w) / 2 + p.ox * s, (s - h) / 2 + p.oy * s, w, h);
  if (CAN_FILTER) c.filter = 'none';
}

/**
 * Zoom and position that put a detected face in the upper middle of the square, at about a third of its height.
 * @param {{ x: number, y: number, width: number, height: number }} b face box in media pixels
 * @param {number} mw @param {number} mh media size @param {number} S square size
 * @returns {{ zoom: number, ox: number, oy: number }}
 */
export function faceFocus(b, mw, mh, S) {
  const k0 = Math.max(S / mw, S / mh);
  const z = Math.min(3, Math.max(1, (0.36 * S) / (b.height * 1.25 * k0)));
  const k = k0 * z,
    w = mw * k,
    h = mh * k;
  const fx = (b.x + b.width / 2) * k,
    fy = (b.y + b.height / 2) * k;
  let x0 = S * 0.5 - fx,
    y0 = S * 0.46 - fy;
  x0 = Math.min(0, Math.max(S - w, x0));
  y0 = Math.min(0, Math.max(S - h, y0));
  return { zoom: z, ox: (x0 - (S - w) / 2) / S, oy: (y0 - (S - h) / 2) / S };
}

const HEIF = /^(heic|heix|hevc|heim|heis|mif1|msf1)$/;
/**
 * The kind of file from its MIME type, or from its first bytes when the type is empty or generic (some Android pickers).
 * heic: probably a HEIC/HEIF photo, which most browsers other than Safari can't show.
 * @param {File} f @returns {Promise<{ kind: '' | 'image' | 'video', heic: boolean }>}
 */
export async function sniff(f) {
  const type = f.type || '',
    heic = /hei[cf]/i.test(type) || /\.hei[cf]$/i.test(f.name || '');
  if (/^image\//.test(type)) return { kind: 'image', heic };
  if (/^video\//.test(type)) return { kind: 'video', heic: false };
  /** @type {Uint8Array} */
  let b;
  try {
    b = new Uint8Array(await f.slice(0, 12).arrayBuffer());
  } catch (e) {
    return { kind: '', heic };
  }
  const str = (/** @type {number} */ i, /** @type {number} */ n) => String.fromCharCode(...b.slice(i, i + n));
  if ((b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || str(1, 3) === 'PNG' || str(0, 4) === 'GIF8' || (str(0, 4) === 'RIFF' && str(8, 4) === 'WEBP'))
    return { kind: 'image', heic: false };
  if (str(4, 4) === 'ftyp') {
    const brand = str(8, 4);
    if (HEIF.test(brand) || brand === 'avif') return { kind: 'image', heic: brand !== 'avif' };
    return { kind: 'video', heic: false };
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { kind: 'video', heic: false };
  return { kind: '', heic };
}

/**
 * Reads a video's length with a separate element, so a rejected video doesn't replace the current one.
 * @param {string} url object URL of the file @returns {Promise<'ok' | 'long' | 'error'>} long: over LIM.videoSeconds
 */
export function probeVideo(url) {
  return new Promise((r) => {
    const p = document.createElement('video');
    p.preload = 'metadata';
    p.muted = true;
    const done = (/** @type {'ok' | 'long' | 'error'} */ v) => {
      p.onloadedmetadata = p.onerror = null;
      p.removeAttribute('src');
      p.load();
      r(v);
    };
    p.onloadedmetadata = () => done(isFinite(p.duration) && p.duration > LIM.videoSeconds ? 'long' : 'ok');
    p.onerror = () => done('error');
    p.src = url;
  });
}

/**
 * Loads a photo file. Photos over LIM.photoSide are drawn once into a smaller canvas, so every redraw stays fast;
 * their object URL is then released and url is null. Otherwise the caller owns url and releases it later.
 * Errors are i18n keys: eBig (over LIM.photoPixels), eHeic (a HEIC photo the browser can't open) or ePhoto.
 * @param {File} f @param {boolean} heic
 * @returns {Promise<{ media: HTMLImageElement | HTMLCanvasElement, url: string | null } | { error: 'eBig' | 'eHeic' | 'ePhoto' }>}
 */
export function loadImage(f, heic) {
  return new Promise((resolve) => {
    const im = new Image();
    /** @type {string | null} */
    let u = URL.createObjectURL(f);
    const drop = () => {
      if (u) URL.revokeObjectURL(u);
      u = null;
    };
    im.onload = () => {
      const w = im.naturalWidth,
        h = im.naturalHeight;
      if (w * h > LIM.photoPixels) {
        drop();
        resolve({ error: 'eBig' });
        return;
      }
      /** @type {HTMLImageElement | HTMLCanvasElement} */
      let media = im;
      if (Math.max(w, h) > LIM.photoSide) {
        const k = LIM.photoSide / Math.max(w, h),
          c = document.createElement('canvas');
        c.width = Math.round(w * k);
        c.height = Math.round(h * k);
        const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
        x.imageSmoothingQuality = 'high';
        x.drawImage(im, 0, 0, c.width, c.height);
        media = c;
        drop();
      }
      resolve({ media, url: u });
    };
    im.onerror = () => {
      drop();
      resolve({ error: heic ? 'eHeic' : 'ePhoto' });
    };
    im.src = /** @type {string} */ (u);
  });
}
