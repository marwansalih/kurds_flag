# Proposal: keep the current edit on this device (issue #23)

Status: **implemented with the recommended answers**: the photo is saved, it expires after 30 days, and the switch is in the Adjust tab. Merging the pull request that implements it approves this proposal.

### What changed from the draft

- **30 days:** a browser can't delete a site's data while the site is closed. So an edit not used for 30 days is deleted the next time the app opens, before anything is shown. Safari may delete it sooner: it clears a website's storage after 7 days without a visit, unless the app is on the home screen.
- **Delete saved edit** also turns the switch off. Otherwise the edit still on screen would be saved again a second later.
- **Videos:** when the same video (same file name) is chosen again, its position, zoom and trim come back too.
- **Start over** keeps the switch on, so the next photo is kept.

## Problem

Closing the tab, or the phone unloading it in the background, loses the edit: the photo, its position and zoom, the frame, the text and the sticker. People who come back have to start again.

Keeping the edit means storing the user's photo in the browser. Today [PRIVACY.md](../../PRIVACY.md) promises: "When you close the page, they are gone." The project rule is: "Do not store sensitive media in browser storage without an explicit user-facing feature and clear consent". So this can only be an opt-in feature with clear consent and a clear way to delete.

## Proposal

**Off by default.** Nothing is saved unless the person turns it on.

1. **The control:** a switch in the Adjust tab, **"Keep my edit on this device"**, off by default.
   - Turning it on shows a short confirmation once: "Your photo will be saved in this browser on this device, so your edit is still here next time. It is never uploaded. You can delete it at any time." It has two buttons: **Keep it** and **Cancel**.
2. **What is saved:** only the current edit, one at a time:
   - the photo, as a JPEG of at most 2048 × 2048 px (usually under 1 MB);
   - the settings: frame, sizes, flag strength, position, zoom, text, Enhance and sticker.
3. **Videos:** never saved. If the edit is a video, only the settings are kept, and the next visit asks for the video again.
4. **Where:** IndexedDB, in one store with one entry. Other websites can't read it. Anyone who can use this browser on this device can.
5. **When it is saved:** a second after each change, and when the page is hidden.
6. **Deleting it:** any of these deletes the saved edit immediately and completely:
   - turning the switch off;
   - choosing **Delete saved edit** under the switch;
   - not opening the app for **30 days**;
   - clearing the site's data in the browser.
7. **Coming back:** the saved edit opens as it was. A small note says "Your saved edit" and offers **Start over**, which also deletes it.
8. **Limits:**
   - If the browser refuses to store the photo (storage full, private browsing), the switch turns itself off and says so. The app keeps working.
   - We don't request persistent storage, so the browser may clear the edit when the device is short of space.
9. **Privacy text:** PRIVACY.md and the in-app Privacy dialog get one more line, in all languages: "If you turn on 'Keep my edit', your photo is saved in this browser until you delete it, or for 30 days." The promise that photos never leave the device stays true.

## What doesn't change

- **No uploads and no accounts:** nothing leaves the device.
- **Preferences:** `localStorage` keeps only the small preferences it holds today.
- **Without the switch:** the app behaves exactly as now.

## Risks

- **Shared devices:** the next person using the browser could see the photo.
  - The confirmation says it's saved "on this device".
  - The 30-day expiry and **Start over** limit this.
- **Users who assume it's on:** the feature is opt-in, so they must turn it on themselves.
- **Storage errors:** each one is handled and reported, and never blocks the app.

## Tests, if implemented

- **Nothing stored by default:** without the switch, IndexedDB stays empty after an edit and a reload. The privacy tests check this.
- **Saving and restoring:**
  - With the switch on, the edit is restored exactly after a reload.
  - A video edit restores only its settings.
- **Deleting:** turning it off, **Delete saved edit**, **Start over** and the 30-day expiry each leave IndexedDB empty.
- **Storage refused:** a simulated quota error turns the switch off and shows the message.
- **Accessibility:** the switch, the confirmation and the note pass axe in all four languages.

## Questions for approval

1. Save the photo, or only the settings? Settings only would avoid storing media, but people would have to pick the photo again.
2. Is 30 days the right expiry?
3. Should the switch sit in the Adjust tab, or next to Save in the result sheet?

**Recommendation:** approve the photo version as described, with the 30-day expiry and the switch in the Adjust tab.
