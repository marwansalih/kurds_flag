# Kurdistan Flag Frame

Add the Kurdistan flag to a profile picture or video: https://marwansalih.github.io/kurds_flag/

- Interface in Kurdish Sorani, Kurdish Badini (Arabic script), Kurmanji (Latin script), Arabic and English, picked from the phone's language
- 10 frames, including seasonal Flag Day (17 December) and Newroz frames
- Animate switch; export as PNG, Story (1080 × 1920, also for WhatsApp status), GIF or video (MP4/WebM)
- Share sizes: the Story sheet also makes a 4:5 post (1080 × 1350) and a Facebook cover (1640 × 624)
- Undo (button or Ctrl+Z), Enhance photo switch
- Flag strength slider (15–100%)
- Kurdish Moments: ready-made looks for Newroz, Flag Day, Kurdish Language Day, Kurdish Clothes Day and congratulations, on your own photo, with the next occasion first; change anything afterwards
- Layers: add flag stickers, your own texts in the flag's colours, and suns; move, resize, rotate and fade each one (drag, pinch, corner and rotate handles, or the keyboard) and change their order in the Layers list; they are in every export
- Upload a video: the frame is added to the clip, with sound. A trim strip shows pictures of the clip with start and end handles (up to 60 s kept)
- Video sizes: Profile (1080 square), Story (1080 × 1920, the moving picture in the Story layout) or Small (720 square, lighter for slower phones), with the time it takes shown before recording
- Faces are centred automatically after a photo upload (runs on the device)
- Share sheet after saving: open Instagram or Facebook, or challenge a friend
- Live "profiles framed" counter from GoatCounter (`kurdsflag`), no cookies. See [PRIVACY.md](PRIVACY.md)
- Keep my edit on this device (off unless you turn it on): the photo and its settings come back next time; delete it at any time, and it expires after 30 days without use. Videos are never kept
- Installable app (PWA), works offline; photos and videos never leave the device

## Development

The site is static files: `index.html`, `app.css` and `app.js` (an ES module), plus `sw.js` and assets. GitHub Pages serves the repository root, and no build is needed. `package.json` only holds development tooling:

```sh
npm install
npm run dev          # Vite dev server
npm run check        # type check (TypeScript), lint (ESLint), formatting (Prettier)
npm run build        # static build in dist/, same file layout, works under /kurds_flag/
npm test             # Playwright tests; npm run test:dist runs them against dist/
```

Interface text is in `i18n/<language>.json` (English, Sorani, Badini, Kurmanji, Arabic), one file per language with the same keys.

The move to modules and TypeScript is in progress (see [ARCHITECTURE.md](ARCHITECTURE.md), issue #15). Tests and CI are described in [TESTING.md](TESTING.md). How a change goes live, the one-time GitHub settings and how to roll back are in [DEVELOPMENT.md](DEVELOPMENT.md).

Third-party code: [gifenc](https://github.com/mattdesl/gifenc) (MIT, `gifenc-LICENSE.md`) and
[@vladmandic/face-api](https://github.com/vladmandic/face-api) (MIT, `lib/face-api-LICENSE`).
Fonts: [Rubik](https://github.com/googlefonts/rubik) for Latin text, with its Latin Extended subset for Kurmanji letters such as ş (`fonts/OFL-Rubik.txt`) and [Vazirmatn](https://github.com/rastikerdar/vazirmatn) for Kurdish and Arabic (`fonts/OFL-Vazirmatn.txt`), both SIL Open Font License, from Fontsource 5.3.0.
