// Connects the bundled game to the live server and to the phone. Imported before the game.
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { arcade } from '../lib/arcade';
import { SITE } from '../lib/shell';

// The game asks for "/api/...", which on the website is its own server. Here the page comes from inside the
// app, so those requests go to the live one. Capacitor sends them natively (CapacitorHttp in
// capacitor.config.json), and iOS keeps the guest career's cookie.
const SAVED = 'laro-last-state';
const send = window.fetch.bind(window);
window.fetch = async (input, init) => {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return send(input, init);
  // Offline, the last career this phone saw still opens, as public/sw.js does on the website.
  try {
    const response = await send(SITE + input, init);
    if (response.ok && response.headers.get('content-type')?.includes('json')) keep(await response.clone().text());
    return response;
  } catch (failure) {
    if (input !== '/api/state') throw failure;
    const saved = localStorage.getItem(SAVED);
    if (!saved) throw new Error('You’re offline. Connect once so Laro can open your career.', { cause: failure });
    return new Response(saved, { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
};
/** Opening the career and every change to it reply with the whole career. Other replies are ignored. */
function keep(reply: string) {
  try {
    const { state, version, phrases, role, signedIn, invite } = JSON.parse(reply);
    if (state && phrases) localStorage.setItem(SAVED, JSON.stringify({ state, version, phrases, role, signedIn, invite }));
  } catch { /* storage full */ }
}
// Beacons skip the fetch above, so analytics uses its fetch path instead.
Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });

// Taps you can feel, on the same moments that make a sound.
const quietly = (buzz: Promise<void>) => { buzz.catch(() => { /* this device has no haptics */ }); };
function alsoOn<K extends 'click' | 'result' | 'correct' | 'wrong'>(name: K, buzz: () => void) {
  const original = arcade[name].bind(arcade) as (...args: unknown[]) => void;
  (arcade as unknown as Record<string, unknown>)[name] = (...args: unknown[]) => { buzz(); original(...args); };
}
alsoOn('click', () => quietly(Haptics.impact({ style: ImpactStyle.Light })));
alsoOn('result', () => quietly(Haptics.impact({ style: ImpactStyle.Medium })));
alsoOn('correct', () => quietly(Haptics.notification({ type: NotificationType.Success })));
alsoOn('wrong', () => quietly(Haptics.notification({ type: NotificationType.Error })));
