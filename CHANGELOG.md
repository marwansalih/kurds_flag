# Changelog

## Unreleased

### Changed (Save once there is a photo)
- **Save shows once there is a photo or video.** Before that, the Picture, Story, GIF and Video buttons are hidden: there is nothing to save but the grey sample face, and the only green button is "Add your photo or video". They appear, with Picture green, as soon as your photo or video is in, also when a kept edit comes back, and go again with Start over. This replaces "One green button at a time" below, where Picture was a plain button before a photo.
  - On a phone there is no Save bar until then, so the first screen is the picture, the frames and More options, with nothing covering them.
  - The promise "Your photos and videos never leave your device" shows once: under the picture before a photo, in the footer after. Before a photo the footer, which now fits on a phone's first screen, shows only Privacy.
- A keyboard user who chooses a photo with the start button keeps their place: the focus moves to the camera button that takes its spot, instead of falling back to the top of the page.
- Tests: every test that saves now picks the test photo first (`addPhoto` in `tests/helpers.js`). `tests/simple.spec.js` checks that Save is hidden before a photo, also with Animate on, and shows after. `tests/keep.spec.js` checks that a kept photo brings Save back, a kept video's settings don't until the video is chosen again, and Start over hides it. `tests/a11y.spec.js` checks the focus after choosing a photo with the keyboard. No reference image changed.
- The service worker is now v29.

### Changed (simpler for everyone)
- **One way to start:** before there is a photo, one green button on the picture, "Add your photo or video". The second button under the picture, "Upload photo or video", is gone: it did the same, and "upload" sounded as if the photo left the phone. Under the picture, a line says your photos and videos never leave your device.
- **One green button at a time:** before there is a photo, Picture is a plain button, so nobody saves the grey sample face by mistake. With your photo, Picture turns green.
- **Words under the icons:** Undo, Redo, Compare and Shape (and Play or Pause and Sound for a video) have their word under the icon. The longer hints ("Hold to see the original", "Round or square preview") are read out as descriptions. The play button now says Play or Pause, as it should.
- **The save window asks one thing at a time:** first Save; the next steps (set it as your profile picture, Instagram, Facebook, Challenge a friend) appear after saving.
- **"Layers" is now "Stickers",** a word everybody knows. Nothing moved: More options → Stickers.
- **Bigger, darker small text:** frame and Moment names 12 → 14 px, notes and the More options line 12.5 → 14 px, other small text 13 → 14 px, labels 14 → 15 px, section titles 14 → 16 px; grey text is darker (contrast on white 7.8 : 1 instead of 5.9 : 1). On phones, the gaps are a little tighter, so the frames, More options and Save still fit on a 390 × 844 screen with a photo.
- Three new short texts in all five languages (Compare, Shape, Sound) and the new name Stickers; the Kurdish and Arabic wording is part of the native-speaker review (#14). The unused "Upload photo or video" text is removed.
- Tests: `tests/simple.spec.js` (8 tests). The curved-text reference images now hide the start button instead of masking it, so they show the drawing alone; only the masked strip changed.
- The service worker is now v28.

### Changed (simpler layout)
- **Three taps up front:** the panel now shows the frames and the Picture and Story buttons. Text, Adjust, Layers and Kurdish Moments moved under one **More options** button, as tabs, on phones and laptops alike. No feature was removed.
  - On a phone with a photo, the picture, the frames, More options and Save fit on the first screen. Opening More options scrolls the tabs into view.
  - On a laptop the panel is a third as long, and Save stays at the bottom of the screen when More options makes the panel long.
- **GIF and Video** appear when they can be used (Animate on, or a video) instead of showing disabled.
- **Change photo** is a camera button on the picture's corner once there is a photo, in place of the big button and the file name under it. The big upload button still shows before there is a photo.
- **Removed duplicate:** the flag button under the preview. Use More options → Layers → Add flag sticker.
- **Kurdish Moments** moved from under the frames to their own tab under More options, so the frames are the one row of looks on the main screen.
- One new text in all five languages, "More options"; the Kurdish and Arabic wording is part of the native-speaker review (#14).
- The service worker is now v27.

### Added (Kurdish Moments, #20)
- **Kurdish Moments:** a row of ready-made looks under the frames in the Frame tab. Each one is your photo with a frame, words and layers: **Newroz** (two suns and the Kurdish year), **Flag Day** (two crossed flags), **Language Day** (the gold words "کوردی · Kurdî"), **Clothes Day** (a flag and a sun) and **Congratulations** (the year in gold).
  - The thumbnails show each one on your photo. The next occasion comes first, and one up to a week past still counts.
  - Tapping one keeps your photo or video and sets the frame, its text and the layers. It is one step: Undo brings back what you had.
  - Everything can be changed afterwards, in Frame, Text and Layers.
  - The words are in all five languages, and the Kurdish year begins at Newroz (2727 from late March 2026). The Kurdish and Arabic wording is part of the native-speaker review (#14).
- The template format is documented in `docs/moments.md` and validated by the tests; golden images cover every template in every language.
- The service worker is now v26, and precaches `src/moments.js`.

### Added (layers, #18)
- **Layers:** a new Layers tab on phones (a section after Text on laptops) with **Add flag sticker**, **Add text** and **Add sun**, up to 10 layers.
  - The list shows the top layer first. Tap one in the list or on the picture to select it.
  - The selected layer can be brought forward, sent back, duplicated or deleted, and has its own strength. A text layer also has its own words (up to 36 letters) and one of the flag's four colours, with a dark outline so it reads on any photo.
  - Each layer moves, resizes, rotates and fades like the flag sticker: drag, pinch, the corner and rotate handles, or the keyboard. On the picture, S selects the top layer and then each one below it.
  - Every export (Picture, Story, GIF and video) draws all layers in order; the frame thumbnails don't.
  - Layers are part of undo and of "Keep my edit". An edit kept before this version comes back with its flag sticker.
- **Changed:** the flag button under the preview adds a flag sticker each time (it used to add or remove the one sticker). To remove one, select it and press Delete, or use Delete in the Layers list. Its name is now "Add flag sticker".
- **Changed:** the sticker strength slider moved from Adjust to Layers, as "Strength" for the selected layer.
- New texts in all five languages, replacing the three sticker-only ones; the Kurdish and Arabic wording is part of the native-speaker review (#14).
- The service worker is now v25.

### Added (trim strip, #19 part 2)
- **Trimming a video** now uses a strip of eight pictures from the clip with a **start** and an **end** handle. They replace the Start and Length sliders.
  - The part kept is bright and framed in gold; the rest is shaded. A line shows where the preview is playing.
  - The handles are sliders underneath, so the keyboard (arrow keys move 0.1 s) and screen readers work as before, and each says its time.
  - At least 1 s and at most 60 s is kept: moving one handle past that moves the other along.
  - In Sorani, Badini and Arabic the strip runs right to left, like the other sliders.
  - The pictures are read with a second, muted copy of the clip, so the preview keeps playing. If a browser can't read them, the strip works without pictures.
- **Changed:** the Length slider is gone; the length shows between the start and end times.
- **Fixed:** the clip length ("15 s") no longer reads "s 15" in right-to-left languages.
- New text "End" in all five languages; the Kurdish and Arabic wording is part of the native-speaker review (#14).
- The service worker is now v24.

### Added (keep my edit, #23)
- **Keep my edit on this device:** a switch in the Adjust tab, off unless you turn it on. It asks first.
  - With it on, the photo (a JPEG of at most 2048 px) and its settings are saved in this browser's IndexedDB a second after each change. They come back the next time the app opens, with a note and **Start over**.
  - Videos are never saved, only their settings. Their position and trim come back when you choose the same video again.
  - Deleted by turning the switch off, **Delete saved edit**, **Start over**, or 30 days without use (at the next start). If the browser refuses to store it, the switch turns itself off and says so.
  - Nothing touches IndexedDB while the switch is off.
- New texts in all five languages, including one more line in the Privacy dialog. The Kurdish and Arabic wording is part of the native-speaker review (#14).
- PRIVACY.md describes what is kept, where, and how it is deleted. The proposal (`docs/proposals/local-saving.md`) records the decisions.
- **Fixed:** text links (Fit photo, Reset adjustments, and the new ones) are a darker green in light mode. The old green had a contrast of 4.2:1; the new one has 5.8:1, above the 4.5:1 minimum.
- The service worker is now v23.

### Added (speed readout, #12)
- Opening the app with `?perf` at the end of the address shows a small readout in the corner: the median redraw time, the frame rate and the share of slow frames. It's for measuring Flag and Sash on real phones (#7), the last open part of #12. Without `?perf` nothing changes.
- The service worker is now v22.

### Added (video sizes, #19 part 1)
- **Video** now opens a short set-up before recording. It shows the size, a still preview and how long it takes ("Takes about 5 seconds"). **Record** starts it.
  - **Sizes:** **Profile** (1080 × 1080, as before), **Story** (1080 × 1920: the moving picture in the Story layout, for Stories, Reels and WhatsApp status) and **Small** (720 × 720, lighter for slower phones).
  - **Remembered:** the chosen size is kept on this device, with the other settings.
  - **Time estimate:** videos still record in real time, so the estimate is the clip's length, or two loops of the animation, plus about a second.
- New texts in all five languages; the Kurdish and Arabic wording is part of the native-speaker review (#14).
- **Changed:** making a video now takes one more tap, Record.
- The service worker is now v21.

### Added (Kurmanji, #22)
- **Kurmanji in Latin script** is the fifth language. The language menu is now: Sorani, Badini, Kurmanji, Arabic, English.
  - 58 texts come back from the earlier Kurmanji version (commit `7f21d33`). The other 47 are new and need a native-speaker review (#14).
  - Letters such as ş use the self-hosted Rubik font, from its Latin Extended subset (19 KB, downloaded only when needed).
- **Changed:** a phone set to Kurdish (`ku`, `kmr`) now opens in Kurmanji instead of Badini. Kurdish in Arabic script (`ku-Arab`) still opens in Badini. A language someone picked themselves always wins.
- **Changed:** someone who chose Kurmanji in the earlier version, and never picked another language since, gets Kurmanji again instead of Badini.
- **Fixed:** the public counter shows Latin digits in every left-to-right language, not only English.
- The service worker is now v20.

### Added (share sizes, #21)
- The Story sheet has a size switcher: **Story** (1080 × 1920, also right for a WhatsApp status), **Post** (1080 × 1350, for Instagram and Facebook posts) and **Facebook cover** (1640 × 624).
  - Each has the flag, the sunburst, your framed picture and the texts, laid out for its size, with every text inside one stripe and long titles shrinking to fit.
  - The cover keeps everything in the part Facebook shows on phones, and is mirrored in Sorani, Badini and Arabic.
  - The Story image is unchanged, pixel for pixel.
- New texts in all four languages; the Sorani, Badini and Arabic wording is part of the native-speaker review (#14).
- The service worker is now v19, so installed apps pick up the new files together.

### Added (flag sticker, #17)
- A flag sticker you can place anywhere on the picture: the flag button under the preview adds or removes it.
  - **Mouse and touch:** drag it to move it, drag a corner handle to resize it, drag the round handle above it to turn it. On a phone, two fingers resize and turn it. Dragging anywhere else still moves the photo.
  - **Keyboard:** when it is selected, the arrow keys move it, + and − resize it, [ and ] turn it, and Delete removes it. Escape goes back to moving the photo, and S selects the sticker again.
  - **Strength:** a "Sticker strength" slider in Adjust fades it.
  - **Exports and undo:** it is in the PNG, Story, GIF and video, and undo and redo cover it.
- New texts in all four languages; the Sorani, Badini and Arabic wording is part of the native-speaker review (#14).

### Fixed
- Phones: the header title no longer runs under the Install button on narrow screens (360–390px phones, in every language). Below 480px the Install button shows only its icon; its name stays available to screen readers and as a tooltip. Below 360px the header is a little tighter, and on 280px screens such as foldable cover displays the logo is hidden, so the title never breaks inside a word.
- Installed app: on its first launch, the face files fetched in the background are now cached for offline use. If the page went idle before the service worker took over, they were downloaded but not cached, so face centring didn't work offline until a later launch. This also made a CI test fail on `main`.

### Changed (code structure)
- Translations are now one JSON file per language in `i18n/`, which is easier for translators to edit. A test checks that every language has the same keys and placeholders. Constants moved to `src/constants.js` (#15, step 2).
- The drawing primitives (sun, stripes, waving flag, curved text, rings) moved to `src/draw.js`, checked in strict TypeScript. Frames look exactly the same (#15, step 3).
- The ten frames are now a registry in `src/frames.js`, one function per frame, so adding a frame touches one place. Frames look exactly the same (#15, step 4).
- Photo and video loading (file type detection, limits, downscaling, face centring) moved to `src/media.js`. Nothing changes for users (#15, step 5).
- GIF encoding and the video format checks moved to `src/export.js`. Nothing changes for users (#15, step 6).
- App state, saved preferences, undo history and the Story image moved to `src/state.js` and `src/story.js`. Saved preferences that can't be read (for example `null`) no longer stop the app from starting (#15, step 7).
- The result dialog moved to `src/sheet.js`. Nothing changes for users (#15, step 7b).
- The app's CSS and JavaScript moved from `index.html` into `app.css` and `app.js`, an ES module. Nothing changes for users. The service worker loads both fresh together with the page, so an update never mixes a new page with old code (#15).
- Development tooling: Vite (dev server and static build), TypeScript type checking, ESLint and Prettier, all run in CI.
- A deploy workflow builds `dist/`, tests it and deploys it to GitHub Pages. It is used once the Pages source is set to GitHub Actions (#16).

### Added (keyboard)
- Redo: a button next to Undo, and Ctrl+Shift+Z or Ctrl+Y. A new change clears the redo history (#13).
- The photo can be positioned with the keyboard: focus the preview, then arrow keys move it (Shift for larger steps), + and − zoom, 0 fits it.
- A Fit photo button next to Reset adjustments resets only the photo's position and zoom.

### Changed (accessibility)
- The Upload buttons can now be reached and used with the keyboard (Enter or Space). Before, keyboard users couldn't add a photo (#13).
- The result dialog moves focus to itself when it opens, keeps Tab inside, and returns focus to the button that opened it when closed.
- Export progress is a real progress bar for screen readers, and the result message is announced.
- On phones the Frame, Adjust and Text tabs follow the standard tabs pattern: arrow keys (mirrored in Kurdish and Arabic), Home and End.
- The Facebook button uses Facebook's current blue (#0866FF) and the Instagram gradient is slightly darker, so their white text meets WCAG AA.
- The green behind white text on the main buttons and the selected text chip is slightly darker (#25863F, 4.6:1 contrast; was 4.2:1), so the text meets WCAG AA. The flag green in frames is unchanged (#13).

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
