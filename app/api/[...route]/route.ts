// The HTTP API. This file only decides who answers; the answers are in lib/api/.
import { CAREER_ACTIONS, joinCareer, runCareerAction } from '@/lib/api/career';
import { playRecording, savePhrase } from '@/lib/api/phrases';
import { headlines, joinWaitlist, leaveWaitlist, recordEvents, stats } from '@/lib/api/visitors';
import { ApiError, getContext, json, readObject, sameOrigin, snapshot } from '@/lib/server';

export const dynamic = 'force-dynamic';

// These work for visitors who have never opened the game, so they need no career.
const PUBLIC_POSTS: Record<string, (req: Request) => Promise<Response>> = {
  '/api/waitlist': joinWaitlist,
  '/api/waitlist/remove': leaveWaitlist,
  '/api/events': recordEvents,
};
const AUDIO = '/api/audio/';
const notFound = () => json({ error: 'Not found.' }, 404);

export async function GET(req: Request) {
  try {
    const path = new URL(req.url).pathname;
    if (path === '/api/stats') return await stats(req);
    if (path === '/api/united') return await headlines();
    if (path === '/api/state') {
      const c = await getContext(req, true);
      return json(snapshot(c), 200, c);
    }
    if (path.startsWith(AUDIO)) return await playRecording(await getContext(req), decodeURIComponent(path.slice(AUDIO.length)));
    return notFound();
  } catch (e) {
    return failure(e);
  }
}

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const path = new URL(req.url).pathname;
    if (Object.hasOwn(PUBLIC_POSTS, path)) return await PUBLIC_POSTS[path](req);
    const c = await getContext(req);
    if (path === '/api/phrases') return await savePhrase(c, req);
    if (path === '/api/join') return await joinCareer(c, await readObject(req));
    const action = path.slice('/api/'.length);
    if (Object.hasOwn(CAREER_ACTIONS, action)) return await runCareerAction(c, action, await readObject(req));
    return notFound();
  } catch (e) {
    // Drain a body rejected before it was read; Wrangler's dev proxy fails the next request on that connection otherwise.
    await req.text().catch(() => {});
    return failure(e);
  }
}

function failure(e: unknown) {
  if (e instanceof ApiError) return json({ error: e.message }, e.status);
  if (e instanceof SyntaxError) return json({ error: 'Please check your request.' }, 400);
  console.error('Laro API:', e instanceof Error ? e.message : 'Unknown error');
  return json({ error: 'Something went wrong. Try again.' }, 500);
}
