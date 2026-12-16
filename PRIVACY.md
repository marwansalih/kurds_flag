# Privacy

Kurdistan Flag Frame (https://marwansalih.github.io/kurds_flag/) is a static website. It has no server code, no accounts and no sign-in.

## Your photos and videos

- They never leave your device. Frames, pictures, GIFs and videos are made in your browser.
- They are not uploaded or sent anywhere. When you close the page, they are gone, unless you turn on "Keep my edit on this device" (below).
- Face centring also runs on your device. Its files are downloaded from this website.

## If you turn on "Keep my edit on this device"

This switch, under More options → Adjust, is off unless you turn it on, and it asks first.

- **What is kept:** only your latest edit: the photo as a JPEG of at most 2048 × 2048 pixels, and its settings (frame, sliders, position, zoom, text, layers). Videos are never kept, only their settings; you choose the video again.
- **Where:** in this browser's IndexedDB storage on this device. Other websites can't read it. Anyone who uses this browser on this device can see it.
- **Never uploaded.**
- **Deleted** when you:
  - turn the switch off;
  - choose **Delete saved edit**;
  - choose **Start over**;
  - clear this site's data in your browser.
- **After 30 days without use:** it is deleted the next time you open the app, before anything is shown. Safari may delete it sooner: it clears a website's storage after 7 days without a visit, unless the app is on your home screen.
- If the browser refuses to store it (for example, storage is full), the switch turns itself off and says so.

## What is stored on your device

- `localStorage`: your settings (language, frame, sliders, text, whether "Keep my edit" is on) and whether you have dismissed the iPhone install guide. No photos or videos.
- IndexedDB: nothing, unless you turn on "Keep my edit on this device" (above).
- The service worker cache: the app's own files, so it works offline. No photos or videos.

You can remove all of it by clearing this site's data in your browser settings.

## Other sites contacted

| Site | When | What it receives | Why |
|---|---|---|---|
| GoatCounter (`gc.zgo.at`, `kurdsflag.goatcounter.com`) | On the live site only | Page views (page address, referring site, screen size, browser, country derived from the IP address) and one event per saved file (`save-png`, `save-gif`, `save-mp4` or `save-webm`) | Visitor statistics and the public "profiles framed" counter |

GoatCounter sets no cookies. Its privacy policy is at https://www.goatcounter.com/help/privacy.

Nothing else is contacted. Fonts are served from this website.

## Links you choose to open

The result screen links to Instagram and Facebook, and offers sharing. Those open only when you tap them, and those services' own policies apply.

## Changes

Changes to this page are recorded in [CHANGELOG.md](CHANGELOG.md).
