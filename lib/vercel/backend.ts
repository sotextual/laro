import { isSameOrigin } from '../identity.ts';

/** The live Cloudflare copy of Laro. It owns the careers, recordings and waitlist. */
export const BACKEND = 'https://laro-fc.jnd11.workers.dev';

// Only what the API reads. The host's identity header must never pass, because anyone could forge it here.
const SEND = ['accept', 'authorization', 'content-type', 'cookie'];
const RETURN = ['cache-control', 'content-type', 'set-cookie', 'x-content-type-options'];

/** Answers an /api request on Vercel by asking the Worker, so both addresses share one career and one waitlist. */
export async function askBackend(req: Request, path: string[], send: typeof fetch = fetch): Promise<Response> {
  const reject = (status: number, error: string) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
  const read = req.method === 'GET';
  // The Worker compares the page's address with its own, which is different here, so the check happens on this side.
  const host = req.headers.get('host') || new URL(req.url).host;
  if (!read && !isSameOrigin(req.headers.get('origin'), `https://${host}`)) return reject(403, 'Please use the game page to make changes.');
  const target = new URL(`/api/${path.map(encodeURIComponent).join('/')}`, BACKEND);
  target.search = new URL(req.url).search;
  const headers = new Headers();
  for (const name of SEND) { const value = req.headers.get(name); if (value) headers.set(name, value); }
  try {
    const answer = await send(target, { method: req.method, headers, body: read ? undefined : await req.arrayBuffer(), redirect: 'manual', cache: 'no-store' });
    const back = new Headers();
    for (const name of RETURN) { const value = answer.headers.get(name); if (value) back.set(name, value); }
    return new Response(answer.body, { status: answer.status, headers: back });
  } catch {
    return reject(502, 'Laro can’t reach your career right now. Try again in a moment.');
  }
}
