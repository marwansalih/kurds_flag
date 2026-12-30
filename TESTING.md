# Testing

## Automated tests

The tests drive the real app in Chromium through its public UI. They don't change the app and need no build.

```sh
npm install
npx playwright install chromium   # first time only
npm test
```

`npm test` starts a small local server (`tests/serve.mjs`, port 4173) that serves the repository root as GitHub Pages does. To look at the app in a browser yourself, run `npm run serve`.

`npm run test:dist` builds the site with Vite and runs the same tests against `dist/`. `npm run check` runs the type check, lint and format check. CI runs all three.

| Test | What it checks |
|---|---|
| loads | Page loads with all 10 frames and the main controls, with no page or console errors |
| frames | Each frame draws over the photo and differs from the other frames |
| photo upload | A JPEG replaces the placeholder |
| bad files | A corrupt image and a text file each show a message and are not used |
| PNG | Download is a PNG of 1080 × 1080 |
| Story | Download is a PNG of 1080 × 1920 |
| GIF | Download is a 480 × 480 GIF with more than one frame |
| animated video | Download is an MP4 or WebM file with the right signature |
| clip | An uploaded WebM clip exports as a video |
| languages | English, Sorani, Badini, Kurmanji and Arabic set `lang` and `dir`, and the choice survives a reload |
| resources (`tests/resources.spec.js`) | After 5 uploads and 8 exports only the current media keeps an object URL; a failed upload releases its URL and keeps the current photo; no canvas capture track stays live after a video export or a cancelled one; clip sound still works on a second export; a video replaced by a photo is fully released |
| limits (`tests/limits.spec.js`) | 48 MP photo accepted and drawn from a 2160 px copy; over 50 MP, over 40 MB, video over 500 MB and over 10 minutes refused with the right message, keeping the current media; 90 s video accepted with the 60 s note; files with no type recognised; empty file and HEIC messages |
| exports (`tests/export.spec.js`) | The PNG is pixel-for-pixel the preview for every frame, and with Enhance, text off and lower flag strength; Story is 1080 × 1920 in every language, with the stripes, the photo circle and its white edge in place; the size switcher makes a 1080 × 1350 post and a 1640 × 624 Facebook cover in every language (the cover mirrored in right-to-left ones), keeps focus on the switcher and reopens on the Story; in every language and size the title fits its lines and its stripe, without dropping words or shrinking far, and the call to action fits; golden images of the curved Flag Day text in all five languages, with the start button hidden (update with `--update-snapshots` after an intended change, and check the images by eye) |
| GIF (`tests/gif.spec.js`) | 30 frames at 480 × 480, looping, delay following the speed; longest pause under 100 ms and heap growth under 10 MB while encoding; cancel works; worker and on-page fallback produce equivalent files (exact match with the old encoder was checked by hand) |
| video (`tests/video.spec.js`) | Extension matches the container; WebM-only browsers get the notice while recording and with the result; MP4 without H.264 gets the notice; empty recordings and recorder errors show an error and no Save; a clip export contains an audio track |
| service worker (`tests/pwa.spec.js`) | Offline relaunch, upload and PNG export; offline missing file is a network error, not HTML; 404s and other sites are not cached; face files cached on first use; a new deploy shows the Reload prompt and Reload activates it; no prompt on the first visit. Installed app (simulated) fetches face files in the background and centres offline, also when the page goes idle before the service worker takes over; an offline browser tab shows the face message. Uses the server's hosted mode `/h/<name>/` and `/__bump/<name>` |
| install (`tests/install.spec.js`) | iPhone user agent: Install opens the guide, Got it and Escape close it, dismissal is remembered, hidden when installed; Instagram in-app browser adds the Open in Safari step; Chrome's own prompt is used; manifest fields and screenshot sizes; on 280–390px phones the header title stays clear of the Install and language buttons and never breaks inside a word, in all five languages |
| accessibility (`tests/a11y.spec.js`) | Result dialog: focus moves in, Tab and Shift+Tab stay inside, Escape and Close return focus; GIF progress is a progressbar that reaches 100 and the result is in a status region; axe with the dialog open, and with the share size switcher open in Sorani; More options folds and unfolds, and its tabs follow the tabs pattern in English and Arabic (arrow keys mirrored); keyboard only: choose a photo (the focus moves to the camera button), pick a frame, save a PNG; arrow keys, + and − and 0 move, zoom and fit the photo; Fit keeps the frame size; undo and redo with buttons and keys, and a new change clears redo |
| deploy consistency (`tests/pwa.spec.js`) | A new deploy of the page and `app.js` is used together while the old service worker is still running (`/__app/<name>` in the test server) |
| video sizes (`tests/video.spec.js`) | Video opens the set-up (sizes, preview, time, Record focused); Profile, Story and Small record at 1080 × 1080, 1080 × 1920 and 720 × 720 with the right file names; the estimate is within 20% of the real recording time; the chosen size is remembered after a reload; axe in the set-up (Kurmanji) |
| translations (`tests/i18n.spec.js`) | Every language has exactly the English keys, the same kinds of values and the same `{placeholders}`, and no empty text; the preloaded translation files are used, not downloaded twice; a language file that fails to load falls back to English text; Kurmanji letters such as ş load the self-hosted Rubik Latin Extended subset |
| drawing (`tests/draw.spec.js`) | `src/draw.js` works on its own: sun and flag colours, empty curved text draws nothing, the flag cache returns the same canvas until `clearTextCaches()`. The frames registry has exactly the styles in `STYLES`, each draws, and an unknown name draws nothing. `src/media.js` recognises JPEG, PNG, HEIC, AVIF, MP4 and WebM by their first bytes and places a face in the upper middle |
| state (`tests/state.spec.js`) | `src/state.js` on its own: language detection, seasonal frame, unreadable saved preferences, only preference keys restored, undo history limit and redo cleared by a new change |
| sticker (`tests/sticker.spec.js`) | Transform maths (hit testing with rotation, clamping, handle drags); mouse: add, move, corner resize, rotate handle, strength, deselect by moving the photo, reselect, remove with the Layers list's Delete; keyboard keys, Escape, S, Delete, undo/redo; two-finger touch resize and turn without zooming the photo; sticker pixels in the PNG, Story, GIF and video |
| Kurdish Moments (`tests/moments.spec.js`) | The format: every template passes `checkMoments()` (texts checked in all five language files), and broken ones are refused with the right message (id, date, frame, text, too many layers, kind, place, size, turn, strength, slot, colour, a slot on a flag, an id used twice); the order on four dates and the Kurdish year around Newroz; applying a template keeps the photo, sets the frame, its text and the layers (the year filled in), the thumbnails show the photo; the frame text and a layer's words can be changed; undo takes back each change and then the whole template; on a 360 px phone the row scrolls without widening the page; golden images of all five templates in all five languages, on a fixed date |
| layers (`tests/layers.spec.js`) | Add a flag, a text and a sun: the list shows the top one first and selects the newest; select from the list; bring forward and send back, disabled at the ends; duplicate (just below right, selected); delete (nothing selected, focus stays in the list) and undo; S selects the top layer and then each one below, Escape deselects; a text layer: its words, a longer text widens the box at the same height, colour swatches, + enlarges the letters, undo; the PNG draws every layer in stacking order (two overlapping flags, one turned: the top one's stripe colour, before and after Send back), the sun and the text; the list on a 360 px phone in English and Sorani: nothing sticks out, every button is at least 40 px, axe |
| trim strip (`tests/trim.spec.js`) | The strip shows a picture in each of its 8 cells; the handles start at the whole clip, are named Start and End and say their time; the end handle moves on its own, the start stops 1 s before it; the window sits between the handles; arrow keys move a handle 0.1 s; the playhead stays in the kept part; in Arabic the strip runs right to left (first picture on the right) and passes axe; choosing a photo while pictures are read stops cleanly |
| keep my edit (`tests/keep.spec.js`) | Off by default: IndexedDB stays empty after an edit and a reload; turning it on asks first, and Cancel and Escape leave it off; with it on, the photo, frame, text and zoom come back after a reload, unmoved by face centring; layers come back, and an edit kept before layers comes back with its flag sticker; the stored photo is a JPEG of at most 2048 px; a kept photo brings Save back with it; a video keeps only its settings (no Save until it is chosen again), and its trim comes back with the same video; the switch, Delete saved edit and Start over each delete the database, and Start over hides Save again; an edit 31 days old is deleted at start-up without being shown; a refused write turns the switch off with a message; axe with the question and the note in all five languages |
| simpler for everyone (`tests/simple.spec.js`) | Before a photo: one start button (on the picture), the privacy line, the footer with only Privacy, and no Save buttons, also with Animate on; with a photo: the camera button changes it, the promise moves to the footer, and Save shows with Picture as the green button. Every other test that saves picks the test photo first (`addPhoto` in `tests/helpers.js`). The save window shows the next steps only after Save, for the picture and a Story. The play button says Play or Pause. On a 390 × 844 phone in all five languages: the tools are named by the words under them, in one row, with their hints as descriptions, and More options sits above the Save bar |
| performance (`tests/perf.spec.js`) | Prints redraw and slider timings for every frame (loose limits, so slower CI machines pass); thumbnails follow a slider when it is released and the preview follows it while dragging; `?perf` shows the speed readout, which ignores taps and is hidden from screen readers, and without `?perf` there is none |
| privacy (`tests/privacy.spec.js`) | Hosted: only GoatCounter hosts besides this site; fonts load from this site; every Arabic-script character in `index.html` is drawn by Vazirmatn; no Claude code; only `save-*` events; privacy note in all five languages |
| accessibility | axe-core finds no serious or critical problems in all five languages, light and dark mode, the desktop layout, the phone layout, and each tab under More options on a phone (blocking) |

Every test fails if the page throws an error or logs a console error. Requests to other sites (GoatCounter in hosted mode) are stubbed, so the tests don't need the internet.

CI (`.github/workflows/ci.yml`) runs the same tests on every pull request and on every push to `main`. If a run fails, the HTML report is attached to the run.

### Not covered automatically

- Real phones: iPhone Safari, the installed iPhone app, Android Chrome, Samsung Internet. See the manual checklist below (issue #7).
- Firefox and Safari engines: not run yet.
- Saving through Web Share (touch devices) and the Instagram/Facebook links.
- Face centring with a real face (no face photo fixture is committed). The tests check that detection runs or reports why not.
- Whether exported video plays in Instagram or iPhone Photos.

## Manual device checklist

Run on each device after a change to uploads or exports, and record the results in the pull request with the device, OS version and browser version.

1. Open the site. The language matches the phone's language.
2. Upload a photo from the camera roll. The face is centred.
3. Try every frame and Animate, then under More options the text, the flag strength slider and Enhance.
4. Save a picture. It appears in Photos or Downloads and looks like the preview.
5. Save a Story and a GIF.
6. Save an animated video, and a video from an uploaded clip. Both play in Photos, with sound for the clip.
7. Upload the saved picture or video in Instagram.
8. Install the app, then open it in airplane mode. Upload and save a picture.
9. Repeat steps 1 and 4 in each language.
10. Keep my edit (#23): turn it on under More options → Adjust, edit a photo, close the app and open it again. The edit comes back. Then Start over: it's gone. On iPhone, also try the installed app.
11. Speed (#12): open the site with `?perf` at the end of the address, for example `https://marwansalih.github.io/kurds_flag/?perf`. Choose a photo, turn on Animate, and pick Flag, then Sash, then Flag Day. Write down the readout in the bottom corner for each: the redraw time, frames per second and the share of slow frames. Smooth means close to the screen's rate (usually 60 fps) with few slow frames.
12. Trim strip (#19): upload a clip longer than a minute. The strip shows pictures of the clip. Drag both handles, then save a video: it starts and ends where the handles are.
13. Stickers (#18): under More options → Stickers, add a flag, a text and a sun. Drag, pinch and turn each one with your fingers; type your own text and pick a colour; change the order with the arrows. Save a picture and a Story: every layer is there, in the same order.
14. Kurdish Moments (#20): under More options → Kurdish Moments, tap each Moment with your own photo. The frame, words and layers change, your photo stays; change the words, then Undo to go back. Check the words with a native speaker (#14).
15. Simpler layout: with a photo, the first screen shows the picture, the frames, More options and the Picture and Story buttons without scrolling. The camera button on the picture's corner changes the photo. More options opens Text, Adjust, Stickers and Kurdish Moments, and the open tab is in view. Turn on Animate: GIF and Video appear.
16. Simpler for everyone: open the app fresh. The only green button is "Add your photo or video" on the picture, with the privacy line under the picture, and there is no Save button yet. Choose a photo: the Save buttons appear, with Picture green. Tap Picture: the window shows only Close and Save; after Save, the next steps appear. Ask an older relative to make their picture without help, and note where they hesitate. Try it with the phone's text size set to large.
