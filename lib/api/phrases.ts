import { env } from 'cloudflare:workers';
import { CATALOG } from '../catalog';
import { ApiError, db, json, owner, type Context } from '../server';
import type { Category } from '../types';

const CATEGORIES: Category[] = ['Lambing', 'Barkada', 'Family', 'Pop culture', 'Matchday'];
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const AUDIO_TYPE = /^audio\/(webm|ogg|mpeg|mp4|wav|x-wav|aac)/;
type Saved = { id: string; audio: string | null };

/** A recording can only be played from the career it belongs to. */
export async function playRecording(c: Context, id: string) {
  const phrase = await db().prepare('SELECT audio FROM phrases WHERE id=? AND club=?').bind(id, c.club).first<{ audio: string | null }>();
  const file = phrase?.audio ? await env.BUCKET?.get(phrase.audio) : null;
  if (!file) throw new ApiError(404, 'Recording not found.');
  return new Response(file.body, {
    headers: {
      'Content-Type': file.httpMetadata?.contentType || 'audio/webm',
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Adds a phrase, or changes one. `source` is the built-in phrase being personalized; `id` is the creator's own phrase
 * being edited; with neither, it is a new phrase.
 */
export async function savePhrase(c: Context, req: Request) {
  owner(c);
  const form = await req.formData().catch(() => { throw new ApiError(400, 'Please check your request.'); });
  const text = (key: string, max: number) => {
    const value = form.get(key), trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed || trimmed.length > max) throw new ApiError(400, `Please check ${key}.`);
    return trimmed;
  };
  const source = String(form.get('source') || '') || null, editId = String(form.get('id') || '') || null;
  if (source && !CATALOG.some((p) => p.id === source)) throw new ApiError(400, 'Unknown phrase.');
  const phrase = text('phrase', 180), meaning = text('meaning', 240), context = text('context', 1400), category = text('category', 30);
  if (!/\p{L}/u.test(phrase)) throw new ApiError(400, 'Please check phrase.');
  if (!(CATEGORIES as string[]).includes(category)) throw new ApiError(400, 'Choose a category.');

  const existing = await findSaved(c, source, editId);
  if (editId && !existing) throw new ApiError(404, 'Phrase not found.');
  const uploaded = await storeRecording(form.get('audio')), audio = uploaded ?? existing?.audio ?? null;
  if (existing) {
    await db().prepare('UPDATE phrases SET phrase=?,meaning=?,context=?,category=?,audio=? WHERE id=? AND club=?')
      .bind(phrase, meaning, context, category, audio, existing.id, c.club).run();
  } else {
    await db().prepare('INSERT INTO phrases (id,club,phrase,meaning,context,category,audio,source,created) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(crypto.randomUUID(), c.club, phrase, meaning, context, category, audio, source, Date.now()).run();
  }
  // Nothing points at the replaced recording any more, and it is someone's voice, so it doesn't stay behind.
  if (uploaded && existing?.audio) await env.BUCKET?.delete(existing.audio).catch(() => console.error('Laro API: a replaced recording was not deleted.'));
  return json({ ok: true }, 201);
}

async function findSaved(c: Context, source: string | null, editId: string | null): Promise<Saved | null> {
  if (source) return db().prepare('SELECT id,audio FROM phrases WHERE club=? AND source=?').bind(c.club, source).first<Saved>();
  if (editId) return db().prepare('SELECT id,audio FROM phrases WHERE club=? AND id=? AND source IS NULL').bind(c.club, editId).first<Saved>();
  return null;
}

/** Puts an uploaded recording in the bucket and returns its key, or null when the form had none. */
async function storeRecording(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > MAX_AUDIO_BYTES || !AUDIO_TYPE.test(file.type)) throw new ApiError(400, 'Use an audio file under 8 MB (WebM, MP3, M4A, OGG, or WAV).');
  if (!env.BUCKET) throw new ApiError(503, 'Audio storage is unavailable.');
  const key = `recordings/${crypto.randomUUID()}`;
  await env.BUCKET.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  return key;
}
