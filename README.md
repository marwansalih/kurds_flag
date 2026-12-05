# Kurdistan Flag Frame

Add the Kurdistan flag to a profile picture or video: https://marwansalih.github.io/kurds_flag/

- Interface in Kurdish Sorani, Kurdish Badini (Arabic script), English and Arabic, picked from the phone's language
- 10 frames, including seasonal Flag Day (17 December) and Newroz frames
- Animate switch; export as PNG, Story (1080 × 1920), GIF or video (MP4/WebM)
- Undo (button or Ctrl+Z), Enhance photo switch
- Flag strength slider (15–100%)
- Upload a video: the frame is added to the clip, with start/length trimming (up to 60 s) and sound
- Faces are centred automatically after a photo upload (runs on the device)
- Share sheet after saving: open Instagram or Facebook, or challenge a friend
- Live "profiles framed" counter from GoatCounter (`kurdsflag`), no cookies. See [PRIVACY.md](PRIVACY.md)
- Installable app (PWA), works offline; photos and videos never leave the device

## Development

The site is plain static files with no build step. Tests and CI are described in [TESTING.md](TESTING.md); `package.json` only holds test tooling.

Third-party code: [gifenc](https://github.com/mattdesl/gifenc) (MIT, `gifenc-LICENSE.md`) and
[@vladmandic/face-api](https://github.com/vladmandic/face-api) (MIT, `lib/face-api-LICENSE`).
Fonts: [Rubik](https://github.com/googlefonts/rubik) for Latin text (`fonts/OFL-Rubik.txt`) and [Vazirmatn](https://github.com/rastikerdar/vazirmatn) for Kurdish and Arabic (`fonts/OFL-Vazirmatn.txt`), both SIL Open Font License, from Fontsource 5.3.0.
