// @ts-check
// The result sheet (issue #15, step 7b): the dialog that shows an exported picture, GIF, video or Story with its Save button.
// Focus moves in when it opens, Tab stays inside, and focus returns to the button that opened it (issue #13).
// One decision at a time: first Save; the next steps (set it as your profile picture, share it) come after saving.
// Checked by TypeScript in strict mode (tsconfig.strict.json).
import { t } from './i18n.js';

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @typedef {'png' | 'gif' | 'video' | 'story' | 'post' | 'cover'} Kind */

/** Connects to the sheet in index.html. */
export function createSheet() {
  const ov = el('ov'),
    bar = el('bar'),
    msg = el('ovMsg'),
    next = el('next'),
    sizes = el('sizes'),
    vsizes = el('vsizes'),
    rec = /** @type {HTMLButtonElement} */ (el('ovRec')),
    close = /** @type {HTMLButtonElement} */ (el('ovClose')),
    save = /** @type {HTMLButtonElement} */ (el('ovSave')),
    img = /** @type {HTMLImageElement} */ (el('ovImg')),
    vid = /** @type {HTMLVideoElement} */ (el('ovVid'));
  /** @type {Element | null} */
  let opener = null;
  /** What the sheet shows now, for the next steps after saving. @type {Kind} */
  let shown = 'png';

  const focusables = () =>
    /** @type {HTMLElement[]} */ ([...ov.querySelectorAll('button,a[href],video[controls]')]).filter(
      (e) => !(/** @type {HTMLButtonElement} */ (e).disabled) && e.offsetParent !== null,
    );
  ov.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = focusables();
    if (!f.length) return;
    const a = f[0],
      z = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === a || !ov.contains(document.activeElement))) {
      e.preventDefault();
      z.focus();
    } else if (!e.shiftKey && document.activeElement === z) {
      e.preventDefault();
      a.focus();
    }
  });

  /** Export progress 0–1 on the bar, announced as a percentage. @param {number} f */
  const progress = (f) => {
    const v = Math.round(Math.min(1, Math.max(0, f)) * 100);
    el('barI').style.width = v + '%';
    bar.setAttribute('aria-valuenow', String(v));
  };
  /** Hides the progress bar; the sheet is no longer busy. */
  const done = () => {
    bar.hidden = true;
    ov.removeAttribute('aria-busy');
  };
  /** Hides the sheet and returns focus to the button that opened it. */
  const hide = () => {
    ov.classList.remove('on');
    ov.removeAttribute('aria-busy');
    const o = opener;
    opener = null;
    if (o && o.isConnected) /** @type {HTMLElement} */ (o).focus();
  };

  return {
    isOpen: () => ov.classList.contains('on'),
    progress,
    done,
    hide,
    /** Opens it busy, with an empty preview. @param {string} title @param {boolean} cancellable the close button cancels the export */
    open(title, cancellable) {
      if (!ov.classList.contains('on')) opener = document.activeElement;
      el('ovT').textContent = title;
      ov.classList.add('on');
      ov.setAttribute('aria-busy', 'true');
      save.disabled = true;
      msg.textContent = '';
      bar.hidden = false;
      img.hidden = false;
      img.removeAttribute('src');
      vid.hidden = true;
      next.hidden = true;
      sizes.hidden = true;
      vsizes.hidden = true;
      rec.hidden = true;
      save.hidden = false;
      close.textContent = cancellable ? t('cancel') : t('close');
      progress(0);
      close.focus();
    },
    /**
     * The video set-up (issue #19): the size choice, a still preview and the time it takes, with Record.
     * Nothing records until Record is pressed. @param {string} title @param {string} text
     */
    setup(title, text) {
      if (!ov.classList.contains('on')) opener = document.activeElement;
      el('ovT').textContent = title;
      ov.classList.add('on');
      done();
      vid.hidden = true;
      next.hidden = true;
      sizes.hidden = true;
      vsizes.hidden = false;
      save.hidden = true;
      rec.hidden = false;
      close.textContent = t('close');
      msg.textContent = text;
      rec.focus();
    },
    /** A still preview in the set-up: round for a profile video, tall for a Story. @param {string} url @param {boolean} tall */
    preview(url, tall) {
      img.hidden = false;
      img.src = url;
      img.classList.toggle('tall', tall);
      img.classList.remove('post', 'cover');
    },
    /**
     * Shows a finished export. The share images (Story, post, cover) also show the size switcher.
     * @param {string} url its object URL @param {Kind} kind
     * @param {string} [title] a new title, when switching sizes @param {boolean} [keepFocus] leave focus where it is (on the size switcher)
     */
    show(url, kind, title, keepFocus) {
      done();
      save.disabled = false;
      close.textContent = t('close');
      if (title) el('ovT').textContent = title;
      if (kind === 'video') {
        vid.src = url;
        vid.hidden = false;
        img.hidden = true;
      } else img.src = url;
      const R = { gif: 'rGif', video: 'rVid', story: 'rStory', post: 'rPost', cover: 'rCover', png: 'rPic' };
      msg.textContent = t(R[kind]);
      img.classList.toggle('tall', kind === 'story');
      img.classList.toggle('post', kind === 'post');
      img.classList.toggle('cover', kind === 'cover');
      sizes.hidden = !(kind === 'story' || kind === 'post' || kind === 'cover');
      sizes.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
      shown = kind;
      next.hidden = true;
      if (!keepFocus) save.focus();
    },
    /** After a successful save: the next steps. "Now set it as your profile picture" is for the picture only. */
    saved() {
      next.hidden = false;
      /** @type {HTMLElement} */ (next.querySelector('strong')).hidden = shown !== 'png';
    },
    /** A message under the preview. @param {string} text */
    message(text) {
      msg.textContent = text;
    },
    /** Stops the progress and shows an error. @param {string} text */
    fail(text) {
      done();
      msg.textContent = text;
      close.textContent = t('close');
    },
    /** Hides it and empties the preview, stopping a video. */
    clear() {
      hide();
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      img.removeAttribute('src');
    },
  };
}
