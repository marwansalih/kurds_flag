# Changelog

## Unreleased

### Changed (performance)
- Curved frame text is drawn once and reused, so animated Flag Day, Newroz, Ring, Rings, Arc and Sun frames redraw 2–6 times faster (#12).
- Sliders and dragging redraw at most once per screen refresh, and the frame thumbnails update when a slider is released instead of on every step (#12).
- Text drawn before a font finished loading is redrawn with the right font.

### Changed (Kurdish font)
- Kurdish and Arabic text now uses Vazirmatn (SIL OFL, self-hosted), which has every Kurdish letter. Before, the letters ڕ ۆ ڵ ێ ە came from each device's own font, so Kurdish words mixed two fonts. Rubik stays for Latin text (#35).

### Changed
- Privacy (#11):
  - The Rubik font is now served from this site instead of Google Fonts.
  - GoatCounter records page views and saved files only; the other events are removed.
  - The Claude-specific code is removed from the public app.
  - New `PRIVACY.md`, and a Privacy note in the footer in all four languages.

### Fixed
- Face centring offline (#9):
  - The installed app downloads the face files in the background, so centring works offline.
  - When centring can't run, a short message says so instead of failing silently, and it retries on the next photo.
  - Detection gives up after 20 s, and starts only after the new photo is on screen.
- Service worker (#8):
  - Offline, a missing file is now an error instead of the app page, which broke face detection offline.
  - Error responses and other sites (fonts, analytics) are no longer cached.
  - The face detection files are cached on first use.
  - After a deploy, a "New version available — Reload" prompt appears instead of the update switching silently.
- Video export (#6):
  - The file is named after the container actually recorded.
  - Browsers that can only save WebM, or MP4 without H.264, show a notice that iPhone and Instagram may not play it.
  - A recording that fails or contains no data shows an error instead of offering a broken file.
- GIF export no longer freezes the page or holds all frames in memory: frames are encoded one at a time in a worker (`gif-worker.js`), with an on-page fallback, and the export can be cancelled. The GIF itself is byte-for-byte unchanged (#5).
- Upload limits and checks (#3):
  - Photos over 40 MB or 50 megapixels and videos over 500 MB or 10 minutes are refused with a clear message, and the current photo or video is kept.
  - Photos larger than 2160 px are downscaled on import, so editing stays fast.
  - Files with no type (some Android pickers) are recognised from their contents.
  - HEIC photos the browser can't open, and empty files, get their own messages.
  - Videos over 60 s show that only 60 s is used.
  - Long messages now wrap on narrow screens.
- Uploaded photos and videos, export previews and downloads no longer leak memory: old object URLs are released, the canvas capture track is stopped after recording or cancelling, and a replaced video releases its decoder. A failed upload releases its URL (#2).

### Added
- Install guidance (#10):
  - On iPhone and iPad, Install opens a two-step guide (Share, then Add to Home Screen). In Instagram or Facebook's in-app browser, the guide first says to open the page in Safari.
  - "Got it" hides it for good, and nothing shows once the app is installed.
  - The manifest gains `id`, `lang`, `dir` and two screenshots.
- Export tests: the PNG must match the preview exactly, and the Story layout is checked in all four languages (#4). Golden screenshots of curved Kurdish and Arabic text follow once fonts are self-hosted (#11).
- Automated smoke tests (Playwright) around the current app, and CI on every pull request (#1). No change to the app itself.

## 2026-12-04
- Kurdish Badini and Arabic interface, Story export, undo and Enhance photo (`480435c`).
