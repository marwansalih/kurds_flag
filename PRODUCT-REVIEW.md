# Kurds Flag: product and engineering review

Audit of `main` at commit `480435c` (5 December 2026). Every finding below is backed by a measurement or a line of code, cited inline. Nothing has been changed by this review.

## Summary

The app works end to end. On the test run, every export path finished without a page error: picture, Story, GIF, animated video and video clip. The run also covered all four languages, ten frames, offline launch and face centring. The weaknesses are in what happens around the happy path:

1. **Resources are never released.** 19 object URLs were created during one test session and 0 were revoked. Canvas capture streams stay `live` after every video export.
2. **The service worker caches errors and returns the page for missing files.** Offline, a request for a missing script returns `index.html` with status 200. That is exactly how face detection fails offline: with a hidden `Unexpected token '<'` error and no message to the user.
3. **There are no limits on uploads.** A 48-megapixel photo is accepted at full size. Each redraw then costs up to 248 ms, against about 6 ms for a normal photo.
4. **The code is a single 690-line `index.html`** with dense one-line JavaScript, no tests, no linting and no CI. Every push to `main` is a production deploy.
5. **Third parties see every visit.** Google Fonts loads on every visit, and GoatCounter loads on GitHub Pages. Neither is documented for users.

None of these is a reason to rewrite. All of them can be fixed incrementally, in the order given in the roadmap at the end.

## How this was measured

- **Harness:** headless Chromium (Playwright) on a Linux server with software rendering, serving the repository locally. The harness script is kept outside the repository for now. Phase 2 turns it into the Playwright test suite.
- **What it isn't:** a phone. The timings are useful for comparing one part of the app with another, not as absolute numbers. A mid-range Android phone is typically 3 to 6 times slower on canvas work.
- **Not tested on real devices:** iPhone Safari, the installed iPhone app, Android Chrome, Samsung Internet, Firefox and desktop Safari. These are listed as open risks, not as passes.

## Current features (must not break)

| Area | Feature |
|---|---|
| Media | Upload a photo or video, or paste/drag a photo. Drag and pinch to position. Zoom. Hold to compare with the original. Round or square preview |
| Frames | 10 frames: Flag Day, Newroz, Ring, Stripes, Arc, Sun, Wave, Flag, Sash, Corner. Seasonal default frame. Animate switch with speed |
| Adjust | Flag strength 15–100%, frame size, zoom, Enhance photo (only where canvas filters exist), Reset, Undo (button or Ctrl+Z) |
| Text | Show or hide text, three presets per language, free text (36 characters), drawn on a curve or straight depending on the frame |
| Video | Start and length trimming (up to 60 s), play/pause, sound on/off, export with sound |
| Export | PNG 1080 × 1080, Story PNG 1080 × 1920, GIF 480 × 480 with 30 frames, video (MP4 where the browser can record it, otherwise WebM). Save through the share sheet on phones, a download on desktop |
| After export | Instagram and Facebook links, Challenge a friend (Web Share, then clipboard, then WhatsApp) |
| Languages | Sorani and Badini (Kurdish-Arabic script, RTL), Arabic (RTL), English. Chosen from the device language, with a manual menu |
| Face | Automatic face centring after a photo upload (face-api tiny detector, loaded on first use) |
| App | PWA manifest, service worker, install button where `beforeinstallprompt` exists, remembered preferences |
| Growth | Link preview image, live "profiles framed" counter (GoatCounter, shown from 25 saves) |

## Measurements

| Measure | Result | Comment |
|---|---|---|
| First load, bytes transferred | 144 KB (66 KB HTML, 78 KB fonts and CSS from Google) | Small. Face detection (1.5 MB) and the GIF encoder load only when used |
| DOMContentLoaded / load | 527 ms / 827 ms | Local server; real numbers depend on the network |
| Redraw on a zoom change (median, by frame) | Wave 1.2, Arc 3.2, Stripes 4.4, Sun 5.3, Ring 5.9, Corner 5.9, Flag 8.1, Newroz 9.4, Flag Day 12.5, Sash 14.3 ms | Flag Day and Sash rebuild text and ripple strips on every frame. On a phone, about 3–6× this is over the 16 ms frame budget |
| Frame size slider (redraw plus 10 thumbnails) | 12–17 ms per input | Thumbnails are redrawn on every input event |
| Redraw with a 48-megapixel photo | 28, 29, 248 ms | No downscaling on import |
| Animated preview | 59 fps (headless desktop) | Not representative of phones |
| PNG export | 97 ms | Exported from the same canvas as the preview, so it matches the preview by construction |
| GIF export | 723 ms, main thread blocked for up to 377 ms, JS heap 10 → 39 MB | All 30 frames are held in memory at once, on the main thread |
| GIF file | 449 KB | 480 × 480, 30 frames |
| Animated video export | 4.9 s for a 4 s loop, 1.7 MB MP4 | Records in real time |
| Video clip export | 3.9 s for a 3 s clip | Records in real time. On this Chromium build, an `.mp4` file contained VP9/Opus, which some players and Instagram may reject |
| Object URLs | 19 created, 0 revoked | 5 uploads, 3 PNG exports, a GIF, 2 videos, a clip |
| Capture streams after 2 exports | `video:live, video:live` | Tracks are never stopped |
| Accessibility (axe-core) | 2 serious issues (colour contrast) in English, 1 in Sorani | White text on the green buttons (`#fileLbl`, `#pngBtn`) |
| Offline relaunch | Works | `index.html` and the core files are precached |
| Offline PNG and GIF export | Work | |
| Offline face detection | Fails silently | The library was never cached, and the fallback served HTML as JavaScript |
| A 404 while online | Cached as a 404 | `sw.js` caches every response, including errors |

## Findings

Severity: **critical** (data loss, crashes or a broken core flow), **high** (a broken secondary flow, a privacy gap, a clear risk on phones), **medium** (quality, maintainability), **low** (polish).

### Reliability and resources

| # | Finding | Evidence | Severity | Effort |
|---|---|---|---|---|
| R1 | Object URLs are never revoked: uploads, results, the download anchor | `index.html` lines 519, 528, 562, 577; harness: 19 created, 0 revoked | High | S |
| R2 | Capture streams are not stopped after recording | Line 641; harness: tracks still `live` | High | S |
| R3 | The previous video keeps its decoder after a photo replaces it: `removeAttribute('src')` without `load()` | `loadFile` | Medium | S |
| R4 | No limit on file size, pixel count or video length on import. A 48 MP photo is drawn at full size | Harness: 248 ms redraw; decoded bitmap about 190 MB | Critical on phones | M |
| R5 | A video file with an empty MIME type (seen on some Android pickers) is rejected as "not a photo or video" | `loadFile` checks only `f.type` | Medium | S |
| R6 | GIF encoding holds 30 frames of 480 × 480 RGBA (about 28 MB) and blocks the main thread | Harness: 377 ms gap, heap +29 MB | Medium | M |
| R7 | Video recording trusts `isTypeSupported`. Container and codec are not checked after recording, so on some builds an `.mp4` holds VP9 | Harness output | High | M |
| R8 | Firefox can only record WebM, which iPhone and Instagram can't play. Users aren't told | Code path `recType()` | Medium | S |
| R9 | Errors in face detection are swallowed (`catch(e){}`), so users never learn why centring didn't happen | `centreFace` | Low | S |

### Offline and PWA

| # | Finding | Evidence | Severity | Effort |
|---|---|---|---|---|
| P1 | Any failed request offline gets `index.html` (status 200, `text/html`) | Harness: `lib/not-here.js` → HTML; page error `Unexpected token '<'` | High | S |
| P2 | Error responses (404, 500) and third-party analytics responses are cached | Harness: a 404 is cached; `sw.js` puts every GET | Medium | S |
| P3 | Network-first for every asset: slow on poor connections, because each asset waits for the network before falling back | `sw.js` | Medium | S |
| P4 | Face library and model aren't available offline unless used online first | Harness | Medium | S |
| P5 | Cache version is bumped by hand (`flag-frame-v5`) and the precache list is hand-maintained. It already misses `og.png` and the face files | `sw.js` | Medium | S, solved by the build in Phase 2 |
| P6 | No "new version available" prompt. An open tab keeps running old code after a deploy | `sw.js` uses `skipWaiting` with no UI | Low | S |
| P7 | Install help relies on `beforeinstallprompt`, which iPhone Safari and Firefox don't fire. iPhone users get no guidance | Code | Medium | S |
| P8 | `hosted` is detected by `github.io` in the hostname. A custom domain would disable the service worker and analytics without any warning | Line 672 | Low | S |

### Privacy and third parties

| # | Finding | Evidence | Severity |
|---|---|---|---|
| X1 | Google Fonts on every visit sends the visitor's IP and user agent to Google, and the service worker then caches Google's responses | Harness requests | High (privacy promise) |
| X2 | GoatCounter loads on GitHub Pages and counts views and named events: upload type, style, language, exports, saves, opening Instagram or Facebook, face centred. It receives IP and user agent, uses no cookies and receives no media. Not disclosed in the app | Lines 675–679 | Medium |
| X3 | The Claude-specific `window.claude.use('downloads')` hook ships in the public build. It is harmless outside claude.ai but has no purpose there | Line 558 | Low |
| X4 | Media never leaves the device: no `fetch` or `XMLHttpRequest` carries user data; face detection runs locally | Reviewed all network calls | Confirmed good |
| X5 | No privacy page that explains the above to users | — | Medium |

### Accessibility and UX

| # | Finding | Evidence | Severity |
|---|---|---|---|
| A1 | White text on `#278E43` buttons fails WCAG AA for 15 px bold text | axe-core, 2 serious issues | Medium |
| A2 | The result dialog doesn't move focus in, doesn't trap focus and doesn't return focus when closed | No `.focus()` anywhere in the code | Medium |
| A3 | Tabs have `role="tab"` but no `tabpanel` and `aria-controls`, and no arrow-key navigation | Lines 176–178 | Low |
| A4 | Photo position can only be changed by dragging. There are no keyboard or button controls to nudge or fit | Code | Medium |
| A5 | Thumbnails don't show the photo's enhancement or text state consistently. Minor | — | Low |
| U1 | No redo (undo exists) | — | Low |
| U2 | Export progress exists for GIF and video. Errors are shown, but there is no estimate for long clips | — | Low |
| U3 | All 10 frames and every slider are visible at once on desktop. Progressive disclosure is only partial (tabs on phones) | — | Low |

### Localisation

| # | Finding | Severity |
|---|---|---|
| L1 | Sorani, Badini and Arabic strings were written without native-speaker review. Badini spelling is the least certain | High (credibility) |
| L2 | Kurmanji (Latin) existed in commit `7f21d33` and was replaced at the owner's request. Its strings can be restored when Kurmanji comes back as a fifth language | — |
| L3 | Strings live inside the HTML file, so translators must edit code | Medium |
| L4 | Arabic and Kurdish digits aren't used for slider values. Numbers show as Latin digits in RTL layouts. Acceptable, but should be a decision | Low |

### Code and delivery

| # | Finding | Severity |
|---|---|---|
| C1 | One file, about 450 lines of dense one-line JavaScript, one shared global state object | Medium |
| C2 | No package.json, linting, formatting, type checking, unit tests or browser tests | High |
| C3 | Pages deploys straight from `main` with no CI, and every commit so far went directly to `main` | High |
| C4 | Site URL is hard-coded in two places (`SITE`, the `og:` tags) | Low |
| C5 | Third-party code is vendored without version pinning metadata: gifenc 1.0.3 (MIT), @vladmandic/face-api 1.7.15 (MIT) | Low |

## Where I recommend changing the roadmap

1. **Put tests before stabilisation.** Before fixing anything, add a minimal `package.json` with Playwright smoke tests and a CI workflow around the current single file, with no build step yet. Every Phase 1 fix then lands with a regression test, and the later move to modules is verified by the same tests. Otherwise Phase 1 is fixed blind and Phase 2 can silently undo it.
2. **Use Vite with TypeScript, after the tests and without a framework.** I agree with no React. Vite brings real benefits:
   - hashed file names, so the service worker can precache an exact file list (this fixes P5 for good)
   - a dev server
   - TypeScript
   
   The cost: GitHub Pages must switch from "deploy from branch" to "GitHub Actions". That is one settings change by you. A lighter alternative is native ES modules with JSDoc and `tsc --checkJs`, with no bundler. That works too, but the precache list stays hand-maintained. I recommend Vite.
3. **Write the service worker by hand instead of using Workbox or vite-plugin-pwa.** It's about 80 lines and adds no dependencies. A small Vite plugin writes the precache list at build time.
4. **Build a single flag sticker before a layers panel.** A full layers panel on a phone is a lot of interface for an audience that mostly wants three taps. Ship one movable, resizable, rotatable sticker first, measure use, then decide on multiple layers.
5. **Make face-detection files available offline only when it makes sense.** Download them on first use, plus a background download when the app runs installed. Don't precache 1.5 MB for every visitor.
6. **Export video in real time for now.** WebCodecs with an MP4 muxer would export faster than real time and guarantee H.264. Support on iPhone needs checking on a device first. Evaluate it in Phase 4, not before.
7. **Analytics is your decision.** Options: keep GoatCounter and disclose it, keep page views but drop named events, or remove it along with the counter. I recommend keeping page views and saves, disclosing them on a privacy page, and dropping the rest.

## Risks

- **No real phones were tested.** MediaRecorder, audio capture and canvas filters behave differently on iPhone Safari. Device testing needs you or volunteers, and is planned per issue.
- **Translations** need native reviewers for Sorani, Badini and Arabic.
- **Deployment change:** moving to a build step changes how Pages deploys. If the switch is done in the wrong order, the live site serves the raw source. The migration PR will include exact steps.
- **Size of the face library:** it stays at about 1.5 MB. Replacing it is possible but out of scope.

## Proposed order of work

See the GitHub issues labelled `P0`, `P1` and `P2`, and the phases in `ARCHITECTURE.md`. Nothing beyond these two documents will be implemented until the plan is approved.

| Priority | Issues |
|---|---|
| P0 (stabilisation) | #1 safety net and CI · #2 resource cleanup · #3 upload limits · #4 photo export · #5 GIF export · #6 video export · #7 real-device tests |
| P1 (foundation and editor) | #8 service worker · #9 offline face detection · #10 install guidance · #11 privacy · #12 rendering performance · #13 accessibility and editor polish · #14 translation review · #15 Vite + TypeScript · #16 deploy via Actions · #17 flag sticker · #18 layers |
| P2 (expansion) | #19 video editing · #20 Kurdish Moments templates · #21 social presets · #22 Kurmanji · #23 local project saving (evaluate) |
