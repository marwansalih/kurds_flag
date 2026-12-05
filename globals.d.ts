// Browser features the app uses that TypeScript's DOM types don't include (issue #15).
interface Window {
  webkitAudioContext?: typeof AudioContext; // Safari before 14.1
  goatcounter?: { count(e: { path: string; title?: string; event?: boolean }): void }; // privacy-friendly page counts, hosted site only
}
interface Navigator {
  standalone?: boolean; // iOS: opened from the home screen
}
