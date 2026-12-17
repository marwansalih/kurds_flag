# Architecture

## Migration status (issue #15)

**Step 1 (done):**
- **Code split out:** the CSS and JavaScript moved out of `index.html` into `app.css` and `app.js`, an ES module. The site still runs from the repository root without a build, so GitHub Pages keeps working as it is.
- **Service worker:** `sw.js` precaches both files and serves them network-first with the page, so a deploy never pairs a new page with old code.
- **Vite:**
  - `npm run dev` starts a dev server.
  - `npm run build` writes a static build to `dist/`, with every file at the same path as in the repository and no hashes, because `sw.js` precaches by name. The base is relative, so the build works under `/kurds_flag/`.
- **Checks:** `npm run check` runs TypeScript (checks `app.js` through JSDoc, not strict yet), ESLint (recommended rules) and Prettier (tests and config; `app.*` and `index.html` are excluded until they are split).
- **CI:** runs the checks and the whole Playwright suite twice, once against the repository root and once against `dist/`.

**Step 2 (done):**
- **Constants:** moved to `src/constants.js`.
- **Translations:** moved to `i18n/<language>.json`, one file per language with the same 96 keys, loaded by `src/i18n.js` at start-up.
  - They load with `fetch` because importing JSON directly needs iOS 17.2 or later.
  - `index.html` preloads the four files, and the modules when served from the root. The build bundles `src/` into `app.js` and drops the module hints.
  - Start-up over HTTP/2 with 150 ms latency is within 20–50 ms of before.
- **Service worker:** precaches the new files and serves them network-first, like the page and `app.js`.
- **Strict types:** `src/` is checked by TypeScript in strict mode (`tsconfig.strict.json`). The modules stay JavaScript with JSDoc, so the repository root still runs without a build.

**Step 3 (done):**
- **Drawing primitives:** moved to `src/draw.js`, in strict TypeScript: the sun, stripes, flag canvas, waving flag (`ripple`), placeholder person, curved and flat text, rings, corners, medals and pills, with the text and flag caches. `clearTextCaches()` empties all of them when the language changes or a font loads.
- **No visible change:** every frame in all four languages, the thumbnails and the Story were exported before and after, from the root and from `dist/`, and are byte-identical.
- **Service worker:** v12 precaches `src/draw.js` and serves it network-first; `index.html` preloads it when served from the root.

**Step 4 (done):**
- **Frames registry:** the ten frames are entries of `FRAMES` in `src/frames.js` (strict TypeScript), one function per frame, keyed by the names in `STYLES`. A new frame is one new entry plus its name in `STYLES` and its label strings; a test checks the two lists match.
  - `drawFrame(c, size, style, time, text, frameSize)` draws one; an unknown name draws nothing.
  - `overlayFrame(…, opacity)` draws it through a reusable layer canvas and blends it onto the picture. `render()` in `app.js` now only draws the photo and calls it.
  - Frames get the frame size and text as arguments instead of reading the app state.
- **No visible change:** the step 3 exports plus every frame at the largest size, 60% opacity and with the text off (69 files) are byte-identical before and after, from the root and from `dist/`.
- **Service worker:** v13 precaches `src/frames.js` and serves it network-first.

**Step 5 (done):**
- **Media:** `src/media.js` (strict TypeScript) holds the parts of loading and drawing a photo or video that don't touch the page:
  - `sniff()` tells photos from videos by MIME type or first bytes, and spots HEIC;
  - `probeVideo()` reads a video's length before it replaces the current one;
  - `loadImage()` opens a photo, refuses one over the pixel limit and downscales a large one once;
  - `drawMedia()` draws the photo or video with zoom, position and Enhance, or the placeholder person;
  - `faceFocus()` turns a detected face into zoom and position.
- **`app.js` keeps:** the video element, object URL ownership, size checks against the limits, face detection itself and the messages.
- **No visible change:** the step 4 exports, plus a small and a large photo (downscaled and face-centred) loaded, moved with the keyboard and enhanced, are byte-identical before and after, from the root and `dist/`.
- **Service worker:** v14 precaches `src/media.js`.

**Step 6 (done):**
- **Export helpers:** `src/export.js` (strict TypeScript) holds:
  - `gifEncoder()`, with the worker and the on-page fallback for browsers without module workers;
  - `recType()`, which picks the video format to record;
  - `inspectVideo()`, which checks what was actually recorded.
- **`app.js` keeps:** the export buttons, rendering the frames, the result sheet and the recorder. These are UI and move in the last step.
- **Paths:** the worker and the fallback encoder load from the same paths as before, from the root and from `dist/` (where `src/` is bundled into `app.js`).
- **Service worker:** v15 precaches `src/export.js`.

**Step 7a (done):**
- **State:** `src/state.js` (strict TypeScript) holds the app state, the saved preferences (`localStorage`, small settings only), language detection, the seasonal default frame and the undo history (`History`).
- **Story:** `src/story.js` draws the Story image; it is pixel-identical.
- **Service worker:** v16 precaches both.

**Step 7b (done):**
- **Result sheet:** `src/sheet.js` (strict TypeScript) is the dialog that shows an export. It handles opening and closing, the focus trap, the progress bar, finished results, messages and errors.
- **`app.js` is now the wiring:** it connects the modules to the page (event handlers, the export buttons, the recorder and face detection), as an ES module checked by TypeScript.
- **Service worker:** v17 precaches `src/sheet.js`.

**Migration status:** the planned steps are done. Splitting the remaining wiring further is optional and can happen when a feature needs it.

**Layers (#17, #18):** `st.layers` is a list, bottom first, of flag stickers, texts and suns: `{kind, x, y, s, r, a}`, plus `text` and `color` for a text. `src/sticker.js` (strict TypeScript) holds their transform maths (hit testing, move, resize, rotate), their box (a flag is 3:2, a sun square, a text as wide as its words at its font size, so resizing a text changes its font size), checks layers read back from storage (`cleanLayers`), and draws them. `render()` draws every layer in order on top of the frame, so every export includes them; the frame thumbnails leave them out. The pointer picks the selected layer's handles first, then the topmost layer under it, otherwise the photo. The selection outline and handles are an SVG over the preview, never drawn on the canvas, so they can't appear in exports or recordings. The Layers list (a fourth tab on phones) shows the top layer first and acts on the selected one. Layers are part of the undo history and of "Keep my edit" (an edit kept before layers, with one `sticker`, comes back as one flag layer), but not of the saved preferences, because their positions belong to the current photo.

**Simpler layout:** the panel shows what most people need: the frames and, once there is a photo or video, Save (Picture and Story). Everything else waits under **More options**, a disclosure button (`#moreBtn`, `aria-expanded`) that unfolds `#moreBox`: Text, Adjust, Stickers (the layers of #18) and Kurdish Moments, as WAI-ARIA tabs on every screen size (`selectTab`). Opening it scrolls just enough to show the tabs above the sticky Save bar. GIF and Video are hidden until they can be used (Animate on, or a video), instead of sitting there disabled. There is one start button, on the picture (`#addPill`, a label for the file input), with the privacy promise under the tools (`#safe`) until there is a photo; after that, the camera button on the picture's corner (`#chgPill`) changes it, and the note about a restored edit (`#kept`) sits under the tools. `body.has` marks that there is a photo or video: before it, CSS hides the Save section (`#ex`: Picture, Story, GIF and Video), so there is nothing to save but the sample face and the start button is the only green one. `loaded()` adds it, also for a kept edit that comes back, and Start over removes it. While `#safe` makes the privacy promise, the footer hides its copy (`footer .say`) and keeps only the Privacy link; when the start button had the focus, `loaded()` moves it to the camera button in its place. The tool buttons carry their word under the icon, which is their accessible name; the longer hints (`#cmpD`, `#cropD`, `#muteD`, hidden) are their descriptions. The result sheet shows its next steps (`#next`) only after a save succeeds (`sheet.saved()`). The toolbar's flag button is gone: Stickers → Add flag sticker does the same.

**Kurdish Moments (#20):** `src/moments.js` (strict TypeScript) holds the templates: a frame, a frame text and layers, whose words are names of translations. `momentState()` turns one into the frame, text and layers to apply in the current language, filling in `{year}` and `{kyear}`; `checkMoments()` validates the format; `orderMoments()` puts the next occasion first. Applying a template is one undo step and keeps the photo. The Moments row is under the frames in the Frame tab; its thumbnails draw each template on the user's photo, alongside the frame thumbnails. The format and how to add a template are in `docs/moments.md`.

**Trim strip (#19, part 2):** `src/strip.js` (strict TypeScript) reads 8 frames of the clip with a second, muted video element (`grabFrames`), so the preview keeps playing, and draws them across the strip's canvas (`drawStrip`), mirrored in right-to-left languages. The trim is still `vStart` and `vLen`. The two handles are range inputs laid over the strip; `trimTo` keeps 1 s to `MAXVID` between them, moving the other handle along when needed. Reading stops before the clip's object URL is revoked (`stripStop`). The strip is drawn again when it gets a size (a `ResizeObserver`: on phones it starts hidden in the Adjust tab) and when the language changes.

**Keep my edit (#23):** `src/keep.js` (strict TypeScript) stores one edit in IndexedDB (`kf-edit`, store `edit`, key `current`): the photo as a JPEG of at most 2048 px, the settings, the file name and the time. `app.js` touches IndexedDB only while the `keep` preference is on: it saves a second after each change (`keepSoon`, from `save()`, `commit()`, `loaded()` and the trim sliders) and when the page is hidden, and restores at start-up (`restore()`). With it off, start-up deletes any leftover database. Deleting removes the whole database. A generation counter (`keepGen`) makes a save that was under way when the edit was deleted delete it again. A video keeps only its settings. Its position and trim are applied when a video with the same file name is chosen again (`pendingVid`).

**Video sizes (#19, part 1):** the Video button opens a set-up in the result sheet (`sheet.setup`): the size, a still preview of the first frame and the time it takes. Recording starts with Record. Profile records the preview canvas, as before. Story and Small record a second canvas, which `paint()` redraws from the preview on every frame (`recFrame`). For Story that is the Story layout drawn once, without the picture, with the preview clipped into its circle. The estimate is the clip's length, or two animation loops, plus a second to seek and finish. The chosen size is a saved preference (`vsize`).

**Kurmanji (#22):** the fifth language, `i18n/kmr.json`, in Latin script and left to right. `isRtl()` lists the right-to-left languages (Sorani, Badini, Arabic) instead of treating every language but English as one. Kurmanji letters outside basic Latin, such as ş, come from Rubik's Latin Extended subset, which the browser downloads only when such a letter is shown. Device languages `ku` and `kmr` now pick Kurmanji, and Kurdish in Arabic script (`ku-Arab`) picks Badini.

**Share sizes (#21):** `src/story.js` draws the Story, a 4:5 post and a Facebook cover from one renderer, `renderShare(kind, picture)`, with a layout per size (`layout(kind, rtl)`): the picture circle, and where the title, call to action, address pill and hashtag go. Every text sits inside one stripe. The title shrinks until it fits its lines (`fitTitle`). The cover keeps its texts and picture in the middle 1110 px that Facebook shows on phones, and mirrors in right-to-left languages. The Story's arithmetic is unchanged, so it stays pixel-identical. The result sheet shows a size switcher for these three.

Each step converts its code to strict TypeScript and Prettier formatting. Deploying `dist/` needs the Pages source switched to GitHub Actions (#16; see "Deployment change" below).

## 1. Architecture before the migration (commit `480435c`)

A static site served by GitHub Pages from the root of `main`. There is no build step, no server and no backend.

```
kurds_flag/
├── index.html                 markup, CSS and all application JavaScript (690 lines)
├── sw.js                      service worker: precache 6 files, network-first for everything
├── manifest.webmanifest       PWA manifest
├── gifenc.esm.js              vendored GIF encoder (gifenc 1.0.3, MIT), loaded on demand
├── lib/face-api.esm.js        vendored face detector incl. TensorFlow.js (@vladmandic/face-api 1.7.15, MIT), loaded on demand
├── lib/model/…                tiny face detector weights (190 KB)
├── og.png, icon-*.png         link preview and app icons
└── README.md, PRODUCT-REVIEW.md, ARCHITECTURE.md
```

### Runtime structure inside `index.html`

| Block (approximate lines) | Responsibility |
|---|---|
| 232–295 | Constants, translations (`T`, four languages), global state `st`, `localStorage` preferences, language and seasonal defaults |
| 296–435 | Rendering: drawing primitives (sun, stripes, text on a curve), 10 frame painters in one `frame()` switch, `render()` = photo + frame layer composited with flag strength |
| 436–479 | UI wiring: frame picker, chips, sliders, tabs, compare, reset, language |
| 480–543 | Media: image and video loading, face centring (lazy `import()`), trimming, audio graph (Web Audio → MediaStreamDestination) |
| 544–555 | Pointer gestures: drag, pinch, wheel |
| 556–670 | Export: result sheet, save (Claude hook, then Web Share, then download), Story, GIF (gifenc on the main thread), video (canvas `captureStream` + MediaRecorder) |
| 590–600 | Undo history (JSON snapshots of `st`) |
| 670–690 | Animation loop, install prompt, service worker registration, GoatCounter, counter, boot |

### Data flow

```
File input / drop / paste
      │  (object URL; one per owner: current media and last result, revoked when replaced)
      ▼
HTMLImageElement or <video>  ──►  st.media
      │
      ▼
render(ctx, size, style, t, text)
  1. white fill
  2. photo(): cover-fit + zoom + offset (+ optional canvas filter)
  3. frame(): draws the chosen frame onto an offscreen layer canvas
  4. composite the layer with globalAlpha = flag strength
      │
      ├─► preview canvas 1080 × 1080 (draw() marks it dirty; the animation loop redraws at most once per frame; curved text is cached per text, size and colour)
      ├─► thumbnails 150 × 150 × 10
      ├─► PNG: canvas.toBlob
      ├─► Story: new 1080 × 1920 canvas, 900 px render clipped to a circle
      ├─► GIF: 30 renders at 480 px, one at a time → gif-worker.js (gifenc quantise + encode), on-page fallback
      └─► Video: preview canvas captureStream(30) + audio track → MediaRecorder
```

No user media leaves the browser. Network requests are:
- the app's own static files
- GoatCounter (script, page view, save events, counter JSON), on GitHub Pages only. See PRIVACY.md

## 2. Proposed direction

### Principles

1. **Incremental:** every step keeps the app working and deployable. No rewrite.
2. **Tests first:** a Playwright smoke suite around the current file comes before any refactor.
3. **Vanilla TypeScript modules with no UI framework.** The app is one focused editor, and a framework adds weight without solving a problem we have.
4. **Local-first:** media stays in memory. `localStorage` holds preferences only. IndexedDB is used only if saving projects is added later, with explicit consent.
5. **No new runtime dependencies without a written reason.** Development dependencies are fine.

### Target stack

| Concern | Choice | Why |
|---|---|---|
| Language | TypeScript (strict) | Catches state and canvas mistakes; documents the frame and layer model |
| Build | Vite | Static output for Pages, hashed assets, dev server, simple config |
| Rendering | Canvas 2D | Already works; sufficient for frames, stickers and text |
| Heavy work | Web Workers + `OffscreenCanvas` where supported | GIF encoding and large-image downscaling off the main thread; falls back to the main thread elsewhere |
| GIF | gifenc (kept) | Small, MIT, works in a worker |
| Face | @vladmandic/face-api (kept for now) | Works; 1.5 MB, lazy. A replacement is a later, separate decision |
| Video | MediaRecorder + `captureStream` (kept) | WebCodecs + MP4 muxer to be evaluated in Phase 4 after iPhone tests |
| Service worker | Hand-written, about 80 lines; precache list generated by a small Vite plugin | No Workbox dependency; full control of the strategies below |
| Fonts | Self-hosted woff2, OFL: Rubik (Latin) and Vazirmatn (Kurdish and Arabic) | Privacy and offline use |
| Tests | Vitest (pure logic), Playwright (browser flows), axe-core (accessibility) | |
| Quality | ESLint, Prettier, `tsc --noEmit` | |
| CI/CD | GitHub Actions: checks on every PR; deploy to Pages on `main` through the Actions Pages flow | Needs a one-time switch in Pages settings by the owner |

### Target structure

```
kurds_flag/
├── public/                     copied as-is
│   ├── icons/  fonts/  models/  og.png
├── src/
│   ├── main.ts                 boot: language, state, UI, service worker
│   ├── app/state.ts            typed state + change notifications
│   ├── app/history.ts          undo/redo
│   ├── localization/           en.json, ckb.json, bdn.json, ar.json (+ kmr.json later), i18n.ts
│   ├── editor/canvas/render.ts compositing pipeline
│   ├── editor/frames/          one file per frame: ring.ts, flagday.ts, …, index.ts registry
│   ├── editor/layers/          sticker and text layers (Phase 3)
│   ├── editor/primitives/      sun.ts, stripes.ts, curvedText.ts, ripple.ts
│   ├── media/image/            load, validate, downscale (worker)
│   ├── media/video/            load, validate, trim, audio graph
│   ├── media/face/             lazy face centring
│   ├── export/                 png.ts, story.ts, gif.ts (+ worker), video.ts, save.ts
│   ├── ui/                     panel, tabs, sheet (accessible dialog), toast, install-help
│   ├── pwa/sw.ts               service worker source
│   └── utils/                  objectUrls.ts (tracked create/revoke), limits.ts, platform.ts
├── tests/
│   ├── unit/                   Vitest
│   └── e2e/                    Playwright (+ axe)
├── .github/workflows/ci.yml, deploy.yml
├── index.html  vite.config.ts  tsconfig.json  package.json
└── docs: README, PRODUCT-REVIEW, ARCHITECTURE, DEVELOPMENT, TESTING, PRIVACY, CHANGELOG
```

### Key designs

**Resource lifecycle.** A small `objectUrls` registry hands out URLs tagged by owner (`upload`, `result`, `download`). Replacing media or closing the result sheet revokes that owner's URLs. Recording stops every track of the capture stream in `onstop`. `vid.removeAttribute('src'); vid.load()` releases the decoder.

**Import limits** (implemented in #3, `loadFile` in `index.html`):
- Photos: at most 40 MB file size and 50 MP. Anything over 2160 px on the long side is drawn once into a 2160 px canvas, which then replaces the image.
- Videos: at most 500 MB and 10 minutes (read with a separate video element first, so a refused video doesn't replace the current one), with up to 60 s exported, as before.
- Unknown or empty MIME types fall back to sniffing the file's first bytes.

**Service worker strategies**

| Request | Strategy |
|---|---|
| Navigation (HTML) | Network-first with a 3 s timeout, falling back to the cached `index.html` |
| Hashed build assets (JS, CSS, fonts, icons) | Precached at install; cache-first |
| Face library and model | Cache on first use; also fetched in the background when the app runs installed (`display-mode: standalone`) |
| Anything else from our origin | Network, falling back to the cache. **Never** falls back to `index.html` |
| Third-party (analytics) | Not intercepted, not cached |
| Error responses | Never cached |
| Updates | The new worker waits; the page shows "New version available: Reload"; reload sends `SKIP_WAITING` |

**Layers (Phase 3).** One editor model:
- `Document = { background: Media, frame: FrameRef, layers: Layer[] }`
- `Layer = Sticker | Text`, each with `{x, y, scale, rotation, opacity, z}`

Rendering iterates layers after the frame. Hit-testing picks the topmost layer under the pointer, otherwise the photo moves. Phase 3 started with a single flag sticker (#17); the layers list followed (#18). As built, the stacking order is the order of `st.layers`, not a `z` field, and the sizes are `s` (see "Layers" above).

**Localisation.** Strings move to one JSON file per language, with the same keys as today. Each language declares `dir`, `lang`, font and digits. Adding Kurmanji means adding `kmr.json` (Latin script, LTR), restored from commit `7f21d33`.

### Deployment change (Phase 2)

Today Pages serves the repository root. With Vite, the site is built in GitHub Actions and deployed with `actions/deploy-pages`. The order matters:
1. Merge the PR that adds the build and the deploy workflow.
2. The owner switches **Settings → Pages → Source** to **GitHub Actions**.
3. Run the deploy workflow.

If step 2 is skipped, Pages keeps serving the unbuilt source. That still works, because the root needs no build (step 1 of #15). The workflow is `.github/workflows/deploy.yml`. It runs the checks and the Playwright suite against `dist/` before deploying.

## 3. Phases

| Phase | Content | Exit criteria |
|---|---|---|
| 0. Safety net | package.json, Playwright smoke tests and CI around the current file | CI green on a PR; smoke tests cover upload, every frame, PNG, GIF, video and languages |
| 1. Stabilisation | Issues labelled P0 plus service worker fixes, privacy page, self-hosted fonts | Harness shows 0 leaked URLs and stopped tracks; offline face detection works or explains why not; no third-party requests other than disclosed analytics |
| 2. Foundation | Vite + TypeScript, modules as above, lint, Vitest, deploy via Actions | Same tests pass; Lighthouse PWA and accessibility scores recorded in CI |
| 3. Editor | Flag sticker, redo, keyboard positioning, export settings, accessible dialog | Usable with keyboard and screen reader; mobile gestures don't conflict |
| 4. Expansion | Kurdish Moments templates, social formats, Kurmanji, video presets, WebCodecs evaluation | Measured on real devices |
| 5. Growth | Community templates, campaigns | Decided by usage |
