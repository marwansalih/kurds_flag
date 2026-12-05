# Changelog

## Unreleased

### Fixed
- Uploaded photos and videos, export previews and downloads no longer leak memory: old object URLs are released, the canvas capture track is stopped after recording or cancelling, and a replaced video releases its decoder. A failed upload keeps the current photo (#2).

### Added
- Automated smoke tests (Playwright) around the current app, and CI on every pull request (#1). No change to the app itself.

## 2026-12-04
- Kurdish Badini and Arabic interface, Story export, undo and Enhance photo (`480435c`).
