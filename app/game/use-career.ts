import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { CareerEvent, Snapshot } from '@/lib/types';

export type ActionResult = Snapshot & { event?: CareerEvent; correct?: boolean };
/** Every API reply is either the data asked for or an `error` to show the player. */
type Reply<T> = T & { error?: string };

const newRequestId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * The saved career, and the only way to change it. Every change carries the version this tab last saw
 * and a fresh request ID: the server rejects a stale version (409) and never applies the same ID twice.
 */
export function useCareer() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  // Async code reads the ref, so it sends the latest version instead of the one it closed over.
  const latest = useRef(snapshot);
  useLayoutEffect(() => { latest.current = snapshot; }, [snapshot]);

  const readLatest = useCallback(() => latest.current, []);

  const load = useCallback(async () => {
    const response = await fetch('/api/state', { cache: 'no-store' }), body = await response.json() as Reply<Snapshot>;
    if (!response.ok) throw new Error(body.error || 'Could not open your career.');
    setSnapshot(body);
    return body;
  }, []);

  /** Sends one change. The caller saves the returned snapshot, now or once an animation has finished. */
  const request = useCallback(async (path: string, body: Record<string, unknown> = {}) => {
    if (!latest.current) throw new Error('Your career is still connecting.');
    let response: Response;
    try {
      response = await fetch(`/api/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, version: latest.current.version, requestId: newRequestId() }),
      });
    } catch {
      throw new Error('You’re offline. Your career is saved; reconnect to keep playing.');
    }
    const result = await response.json() as Reply<ActionResult>;
    if (!response.ok) {
      if (response.status === 409) await load();
      throw new Error(result.error || 'Try again.');
    }
    return result;
  }, [load]);

  const act = useCallback(async (path: string, body?: Record<string, unknown>) => {
    const result = await request(path, body);
    setSnapshot(result);
    return result;
  }, [request]);

  return { snapshot, readLatest, setSnapshot, load, request, act };
}

/** Accepts a `?join=` invite, if the address has one. Returns whether it did. */
export async function acceptInvite() {
  const invite = new URLSearchParams(location.search).get('join');
  if (!invite) return false;
  const response = await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ invite }) });
  const body = await response.json() as Reply<object>;
  if (!response.ok) throw new Error(body.error);
  return true;
}
