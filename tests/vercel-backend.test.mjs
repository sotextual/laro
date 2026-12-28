import test from 'node:test';
import assert from 'node:assert/strict';
import { askBackend, BACKEND } from '../lib/vercel/backend.ts';

const at = 'https://laro.example';
function call(path, init = {}, answer = Response.json({ ok: true })) {
  const sent = [];
  const send = async (url, options) => { sent.push({ url: String(url), ...options }); if (answer instanceof Error) throw answer; return answer; };
  return askBackend(new Request(`${at}/backend/${path}`, init), path.split('?')[0].split('/'), send).then((response) => ({ response, sent }));
}

test('passes the guest cookie both ways and never the host identity header', async () => {
  const cookie = 'laro_guest=abc; Path=/; HttpOnly; SameSite=Lax; Secure';
  const { response, sent } = await call('state?x=1', { headers: { cookie: 'laro_guest=abc', 'oai-authenticated-user-id': 'forged' } }, new Response('{}', { headers: { 'set-cookie': cookie, 'x-internal': 'no' } }));
  assert.equal(sent[0].url, `${BACKEND}/api/state?x=1`);
  assert.equal(sent[0].headers.get('cookie'), 'laro_guest=abc');
  assert.equal(sent[0].headers.has('oai-authenticated-user-id'), false);
  assert.equal(response.headers.get('set-cookie'), cookie);
  assert.equal(response.headers.has('x-internal'), false);
});

test('changes from another site are refused before they reach the Worker', async () => {
  const { response, sent } = await call('waitlist', { method: 'POST', body: '{}', headers: { origin: 'https://evil.example' } });
  assert.equal(response.status, 403);
  assert.equal(sent.length, 0);
});

test('changes from the page go through without an origin the Worker would refuse', async () => {
  const { response, sent } = await call('waitlist', { method: 'POST', body: '{"a":1}', headers: { origin: at, 'content-type': 'application/json' } }, Response.json({ error: 'x' }, { status: 409 }));
  assert.equal(response.status, 409);
  assert.equal(sent[0].headers.has('origin'), false);
  assert.equal(new TextDecoder().decode(sent[0].body), '{"a":1}');
});

test('a path cannot leave /api, and an unreachable Worker gives a readable error', async () => {
  const { sent } = await call('x', {}, new Response());
  assert.ok(sent[0].url.startsWith(`${BACKEND}/api/`));
  const odd = []; await askBackend(new Request(`${at}/backend/x`), ['..', '@evil.example', 'a/b'], async (u) => { odd.push(new URL(u)); return new Response(); });
  assert.equal(odd[0].origin, BACKEND);
  const { response } = await call('state', {}, new Error('down'));
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /can’t reach/);
});
