// The iPhone app (mobile/) bundles this same game. mobile/shell.ts sets the flag before the game renders;
// on the website it is never set.
export const SITE = 'https://playlaro.jnd11.workers.dev';
export function inApp(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.shell === 'ios';
}
/** Where links to the game should point. Inside the app, `location.origin` is an address only the app can open. */
export function siteOrigin(): string { return inApp() ? SITE : location.origin; }
