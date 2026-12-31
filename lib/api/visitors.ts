// Everything that isn't a career: the waitlist, first-party analytics, the founder's numbers and the headlines.
import { env } from 'cloudflare:workers';
import { DAILY_CAP, EVENTS_INDEX_SQL, EVENTS_SQL, EVENTS_VID_INDEX_SQL, STATS_QUERIES, cleanEvents, learningResult, type LearningRow } from '../analytics';
import { ApiError, db, json } from '../server';
import { unitedHeadlines } from '../united';
import { WAITLIST_SQL, parseSignup, sha256 } from '../waitlist';

const DAY = 864e5;
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Creates tables the first time this Worker instance needs them. A failure is retried on the next request. */
function tables(...statements: string[]) {
  let ready = false;
  return async () => {
    if (ready) return;
    await db().batch(statements.map((sql) => db().prepare(sql)));
    ready = true;
  };
}
const ensureEvents = tables(EVENTS_SQL, EVENTS_INDEX_SQL, EVENTS_VID_INDEX_SQL);
const ensureWaitlist = tables(WAITLIST_SQL);

export async function headlines() {
  return Response.json({ source: 'BBC Sport', items: await unitedHeadlines() }, { headers: { 'Cache-Control': 'public, max-age=600' } });
}

export async function recordEvents(req: Request) {
  const data = cleanEvents(await req.json().catch(() => null));
  if (!data) throw new ApiError(400, 'Please check your request.');
  if (!data.events.length) return json({ ok: true, stored: 0 });
  await ensureEvents();
  const now = Date.now();
  const recent = await db().prepare('SELECT COUNT(*) AS n FROM analytics WHERE vid=? AND received>=?').bind(data.vid, now - DAY).first<{ n: number }>();
  // Over the daily cap: accept quietly so the device stops resending, but store nothing.
  if ((recent?.n || 0) >= DAILY_CAP) return json({ ok: true, stored: 0 });
  const insert = db().prepare('INSERT OR IGNORE INTO analytics (vid,eid,name,at,props,received) VALUES (?,?,?,?,?,?)');
  await db().batch(data.events.map((e) => insert.bind(data.vid, e.i || crypto.randomUUID().replaceAll('-', ''), e.n, e.t, JSON.stringify(e.p || {}), now)));
  return json({ ok: true, stored: data.events.length });
}

/** Aggregate numbers only, and only for someone holding the STATS_KEY secret. Without the secret set, it does not exist. */
export async function stats(req: Request) {
  const key = (env as { STATS_KEY?: string }).STATS_KEY, given = req.headers.get('authorization')?.replace(/^Bearer /, '') || '';
  if (!key || key.length < 24 || !(await sameSecret(given, key))) return json({ error: 'Not found.' }, 404);
  await Promise.all([ensureEvents(), ensureWaitlist()]);
  const days = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get('days')) || 30)), now = Date.now(), since = now - days * DAY;
  const [totals, daily, retention, waitlist, sources, recall, learning] = await Promise.all([
    db().prepare(STATS_QUERIES.totals).bind(since).first(),
    db().prepare(STATS_QUERIES.daily).bind(since).all(),
    db().prepare(STATS_QUERIES.retention).bind(now).first(),
    db().prepare(STATS_QUERIES.waitlist).first(),
    db().prepare(STATS_QUERIES.sources).all(),
    db().prepare(STATS_QUERIES.recall).bind(since).all(),
    db().prepare(STATS_QUERIES.learning).all<LearningRow>(),
  ]);
  return json({
    days, totals, daily: daily.results, retention, waitlist, sources: sources.results, recall: recall.results,
    learning: learningResult(learning.results), generated: new Date(now).toISOString(),
  });
}

/** Compares hashes, and every character of them, so the time taken says nothing about the key. */
async function sameSecret(a: string, b: string) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let difference = 0;
  for (let i = 0; i < x.length; i++) difference |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return difference === 0;
}

export async function joinWaitlist(req: Request) {
  const entry = parseSignup(await req.json().catch(() => null));
  if ('error' in entry) {
    if (entry.error) throw new ApiError(400, entry.error);
    return json({ ok: true });
  }
  await ensureWaitlist();
  const token = hex(crypto.getRandomValues(new Uint8Array(24)));
  const added = await db().prepare('INSERT OR IGNORE INTO waitlist (id,email,learning_for,role,source,remove_hash,created) VALUES (?,?,?,?,?,?,?)')
    .bind(crypto.randomUUID(), entry.email, entry.learningFor, entry.role, entry.source, await sha256(token), Date.now()).run();
  return json({ ok: true, removeToken: added.meta.changes ? token : null });
}

export async function leaveWaitlist(req: Request) {
  const body = await req.json().catch(() => null) as { token?: unknown } | null, token = body?.token;
  if (typeof token !== 'string' || !/^[a-f0-9]{48}$/.test(token)) throw new ApiError(400, 'This removal link is not valid.');
  await ensureWaitlist();
  await db().prepare('DELETE FROM waitlist WHERE remove_hash=?').bind(await sha256(token)).run();
  return json({ ok: true });
}
