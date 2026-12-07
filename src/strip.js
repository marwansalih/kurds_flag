// @ts-check
// Pictures for the video trim strip (issue #19, part 2). Checked by TypeScript in strict mode.
// Frames are read with a second, muted video element, so the preview keeps playing. Everything gives up quietly:
// the strip and its handles work without pictures.

/**
 * Grabs n frames at evenly spaced times, each as a square canvas of `side` px cropped from the middle.
 * onFrame runs after each frame, so the strip can fill in as they arrive.
 * `done` resolves with the frames (null where one couldn't be read) when all are read, on an error or timeout, or after stop().
 * Call stop() before the video's object URL is revoked.
 * @param {string} url @param {number} n @param {number} side @param {(frames: (HTMLCanvasElement | null)[]) => void} [onFrame]
 * @returns {{ done: Promise<(HTMLCanvasElement | null)[]>, stop: () => void }}
 */
export function grabFrames(url, n, side, onFrame) {
  const v = document.createElement('video'),
    /** @type {(HTMLCanvasElement | null)[]} */
    out = Array(n).fill(null);
  let stopped = false;
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  const stop = () => {
    if (stopped) return;
    stopped = true;
    v.removeAttribute('src');
    v.load();
  };
  /** Waits for an event; false on an error, a timeout or stop(). @param {string} ev @param {number} ms @returns {Promise<boolean>} */
  const wait = (ev, ms) =>
    new Promise((resolve) => {
      const end = (/** @type {boolean} */ ok) => {
        clearTimeout(timer);
        v.removeEventListener(ev, yes);
        v.removeEventListener('error', no);
        resolve(ok && !stopped);
      };
      const yes = () => end(true),
        no = () => end(false),
        timer = setTimeout(no, ms);
      v.addEventListener(ev, yes);
      v.addEventListener('error', no);
    });
  const done = (async () => {
    const loaded = wait('loadeddata', 5000);
    v.src = url;
    if (!(await loaded)) return out;
    const d = v.duration,
      w = v.videoWidth,
      h = v.videoHeight;
    if (!isFinite(d) || d <= 0 || !w || !h) return out;
    const k = Math.max(side / w, side / h);
    for (let i = 0; i < n; i++) {
      const seeked = wait('seeked', 3000);
      v.currentTime = Math.min(d - 0.05, ((i + 0.5) * d) / n);
      if (!(await seeked)) break;
      const c = document.createElement('canvas');
      c.width = c.height = side;
      /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')).drawImage(v, (side - w * k) / 2, (side - h * k) / 2, w * k, h * k);
      out[i] = c;
      if (onFrame) onFrame(out);
    }
    return out;
  })().finally(stop);
  return { done, stop };
}

/**
 * Draws the frames side by side across the canvas: the first at the start, which is the right in right-to-left languages.
 * Each frame is cropped to its cell. Cells without a frame stay empty.
 * @param {HTMLCanvasElement} c @param {(HTMLCanvasElement | null)[]} frames @param {boolean} rtl
 */
export function drawStrip(c, frames, rtl) {
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')),
    n = frames.length,
    W = c.width,
    H = c.height;
  x.clearRect(0, 0, W, H);
  frames.forEach((f, i) => {
    if (!f) return;
    const j = rtl ? n - 1 - i : i,
      x0 = Math.round((j * W) / n),
      cw = Math.round(((j + 1) * W) / n) - x0,
      k = Math.max(cw / f.width, H / f.height),
      sw = cw / k,
      sh = H / k;
    x.drawImage(f, (f.width - sw) / 2, (f.height - sh) / 2, sw, sh, x0, 0, cw, H);
  });
}
