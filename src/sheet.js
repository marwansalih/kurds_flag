// @ts-check
// The result sheet (issue #15, step 7b): the dialog that shows an exported picture, GIF, video or Story with its Save button.
// Focus moves in when it opens, Tab stays inside, and focus returns to the button that opened it (issue #13).
// Checked by TypeScript in strict mode (tsconfig.strict.json).
import { t } from './i18n.js';

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @typedef {'png' | 'gif' | 'video' | 'story'} Kind */

/** Connects to the sheet in index.html. */
export function createSheet() {
  const ov = el('ov'),
    bar = el('bar'),
    msg = el('ovMsg'),
    next = el('next'),
    close = /** @type {HTMLButtonElement} */ (el('ovClose')),
    save = /** @type {HTMLButtonElement} */ (el('ovSave')),
    img = /** @type {HTMLImageElement} */ (el('ovImg')),
    vid = /** @type {HTMLVideoElement} */ (el('ovVid'));
  /** @type {Element | null} */
  let opener = null;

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
      close.textContent = cancellable ? t('cancel') : t('close');
      progress(0);
      close.focus();
    },
    /** Shows a finished export. @param {string} url its object URL @param {Kind} kind */
    show(url, kind) {
      done();
      save.disabled = false;
      close.textContent = t('close');
      if (kind === 'video') {
        vid.src = url;
        vid.hidden = false;
        img.hidden = true;
      } else img.src = url;
      msg.textContent = kind === 'gif' ? t('rGif') : kind === 'video' ? t('rVid') : kind === 'story' ? t('rStory') : t('rPic');
      img.classList.toggle('tall', kind === 'story');
      next.hidden = false;
      /** @type {HTMLElement} */ (next.querySelector('strong')).hidden = kind !== 'png';
      save.focus();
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
