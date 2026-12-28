import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';
import { cleanVotes } from '../src/vote.js';

function fakeD1() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(new URL('../migrations/', import.meta.url)).sort()) db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
  const stmt = (sql, args) => ({ bind: (...a) => stmt(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => db.prepare(sql).run(...args) });
  return { prepare: (sql) => stmt(sql, []), batch: async (list) => { for (const s of list) await s.run(); return []; }, raw: db };
}
const A = 'A'.repeat(30), B = 'B'.repeat(30), C = 'C'.repeat(30);
const call = (env, m, p, dev, body) => worker.fetch(new Request('https://cart.hania360.com' + p, { method: m, headers: { 'x-dev': dev, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), env).then(async (r) => ({ s: r.status, j: await r.json() }));

test('HaniaVote: create, vote once each, change a vote, results, close, delete', async () => {
  const env = { DB: fakeD1() };
  assert.equal((await call(env, 'POST', '/api/v/new', A, { q: 'מה אוכלים?', opts: ['פיצה'] })).s, 400);
  const c = await call(env, 'POST', '/api/v/new', A, { q: ' מה אוכלים? ', mode: 'one', opts: ['פיצה', 'סושי', 'פיצה', 'פסטה'] });
  assert.equal(c.s, 200); const { id, adm } = c.j;
  assert.equal((await call(env, 'POST', '/api/v/vote', A, { id, name: 'אמא', picks: { 0: 2, 1: 2 } })).j.opts[0].yes, 1); // one choice only: the second is dropped
  await call(env, 'POST', '/api/v/vote', B, { id, name: 'אבא', picks: { 1: 2 } });
  let g = (await call(env, 'GET', '/api/v/p?id=' + id, C)).j;
  assert.equal(g.total, 2); assert.equal(g.opts[1].yes, 1); assert.equal(g.opts.length, 3); assert.deepEqual(g.lead, [0, 1]); assert.equal(g.mine, null); assert.equal(g.owner, false);
  await call(env, 'POST', '/api/v/vote', B, { id, name: 'אבא', picks: { 0: 2 } }); // a changed vote replaces the old one
  g = (await call(env, 'GET', '/api/v/p?id=' + id, A)).j;
  assert.equal(g.total, 2); assert.equal(g.opts[0].yes, 2); assert.deepEqual(g.opts[0].names.sort(), ['אבא', 'אמא']); assert.deepEqual(g.lead, [0]); assert.equal(g.owner, true);
  assert.equal((await call(env, 'POST', '/api/v/manage', B, { id, adm: 'x'.repeat(20), act: 'close' })).s, 403);
  assert.equal((await call(env, 'POST', '/api/v/manage', A, { id, adm, act: 'close' })).j.open, false);
  assert.equal((await call(env, 'POST', '/api/v/vote', C, { id, picks: { 0: 2 } })).s, 409);
  assert.equal((await call(env, 'POST', '/api/v/manage', A, { id, adm, act: 'open' })).j.open, true);
  assert.equal((await call(env, 'POST', '/api/v/manage', A, { id, adm, act: 'delete' })).s, 200);
  assert.equal((await call(env, 'GET', '/api/v/p?id=' + id, A)).s, 404);
});

test('HaniaVote: anonymous polls hide names; dates mode keeps "maybe"; old polls are cleaned', async () => {
  const env = { DB: fakeD1() };
  const { id } = (await call(env, 'POST', '/api/v/new', A, { q: 'מתי?', mode: 'dates', anon: true, opts: ['יום ג׳', 'יום ד׳'] })).j;
  await call(env, 'POST', '/api/v/vote', B, { id, name: 'דנה', picks: { 0: 2, 1: 1 } });
  const g = (await call(env, 'GET', '/api/v/p?id=' + id, C)).j;
  assert.equal(g.opts[0].yes, 1); assert.equal(g.opts[1].maybe, 1); assert.deepEqual(g.opts[0].names, []); assert.deepEqual(g.lead, [0]);
  assert.equal(await cleanVotes(env, Date.now() + 40 * 864e5), 1);
  assert.equal((await call(env, 'GET', '/api/v/p?id=' + id, A)).s, 404);
});

test('HaniaVote: at most 20 new polls a day from one device', async () => {
  const env = { DB: fakeD1() };
  for (let i = 0; i < 20; i++) assert.equal((await call(env, 'POST', '/api/v/new', A, { q: 'q' + i, opts: ['a', 'b'] })).s, 200);
  assert.equal((await call(env, 'POST', '/api/v/new', A, { q: 'עוד', opts: ['a', 'b'] })).s, 429);
});
