// @ts-check
// Export helpers: GIF encoding and video format checks (issue #15, step 6). Checked by TypeScript in strict mode.
// Everything is encoded in the browser; nothing is uploaded.

/** Whether this browser can start module workers (older Safari can't). */
export const moduleWorkers = (() => {
  let ok = false;
  try {
    new Worker(
      'data:text/javascript,',
      /** @type {WorkerOptions} */ ({
        get type() {
          ok = true;
          return 'module';
        },
      }),
    ).terminate();
  } catch (e) {}
  return ok;
})();

/** @typedef {{ add(d: Uint8ClampedArray, w: number, h: number): Promise<void>, finish(): Promise<Uint8Array>, stop(): void }} GifEncoder */

/**
 * A GIF encoder. Frames are encoded in a worker (gif-worker.js) with at most two frames in flight;
 * browsers without module workers encode here, still one frame at a time.
 * @param {Uint8ClampedArray} sample pixels to build the 256-colour palette from @param {number} delay frame delay in ms
 * @returns {Promise<GifEncoder>}
 */
export async function gifEncoder(sample, delay) {
  if (!moduleWorkers) {
    const { GIFEncoder, quantize, applyPalette } = await import('../gifenc.esm.js');
    const palette = quantize(sample, 256),
      enc = GIFEncoder();
    return {
      async add(d, w, h) {
        enc.writeFrame(applyPalette(d, palette), w, h, { palette, delay, repeat: 0 });
        await new Promise((r) => setTimeout(r));
      },
      async finish() {
        enc.finish();
        return enc.bytes();
      },
      stop() {},
    };
  }
  // Relative to the page, as before: in the build this module is bundled into app.js.
  const w = new Worker('gif-worker.js', { type: 'module' });
  let inflight = 0;
  /** @type {(() => void) | null} */
  let next = null;
  /** @type {((b: Uint8Array) => void) | null} */
  let done = null;
  /** @type {Promise<never>} */
  const failure = new Promise((_, no) => {
    const fail = (/** @type {Event} */ e) => {
      if (e.preventDefault) e.preventDefault();
      no(new Error('GIF worker failed'));
    };
    w.onerror = fail;
    w.onmessageerror = fail;
  });
  failure.catch(() => {});
  /** @template T @param {Promise<T>} p */
  const race = (p) => Promise.race([p, failure]);
  w.onmessage = ({ data: m }) => {
    if (m.type === 'frame') {
      inflight--;
      if (next) {
        const r = next;
        next = null;
        r();
      }
    } else if (m.type === 'done' && done) done(m.bytes);
  };
  w.postMessage({ type: 'start', sample, delay }, [sample.buffer]);
  return {
    async add(d, width, height) {
      while (inflight >= 2)
        await race(
          new Promise((r) => {
            next = () => r(undefined);
          }),
        );
      inflight++;
      w.postMessage({ type: 'frame', data: d, width, height }, [d.buffer]);
      await new Promise((r) => setTimeout(r));
    },
    finish() {
      /** @type {Promise<Uint8Array>} */
      const p = new Promise((r) => {
        done = r;
      });
      w.postMessage({ type: 'finish' });
      return race(p).finally(() => w.terminate());
    },
    stop() {
      w.terminate();
    },
  };
}

/** The best video type MediaRecorder offers here: MP4 with H.264 first, then WebM; '' if it can't record. */
export function recType() {
  if (!window.MediaRecorder) return '';
  for (const x of [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm',
  ])
    if (MediaRecorder.isTypeSupported(x)) return x;
  return '';
}

/**
 * What was actually recorded: the container from the file's first bytes, and whether it is H.264 in MP4,
 * the one combination iPhone and Instagram reliably play (issue #6).
 * @param {Blob} blob @returns {Promise<{ ext: 'mp4' | 'webm', mime: string, compat: boolean }>}
 */
export async function inspectVideo(blob) {
  const b = new Uint8Array(await blob.slice(0, 65536).arrayBuffer()),
    txt = String.fromCharCode(...b.subarray(0, Math.min(b.length, 65536)));
  if (txt.slice(4, 8) === 'ftyp') return { ext: 'mp4', mime: 'video/mp4', compat: txt.includes('avc1') };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: 'webm', mime: 'video/webm', compat: false };
  return { ext: 'webm', mime: blob.type || 'video/webm', compat: false };
}
