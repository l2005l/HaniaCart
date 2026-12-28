import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';
import { runWatchScan, quietNow } from '../src/watch.js';

function fakeD1() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(new URL('../migrations/', import.meta.url)).sort()) db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
  const stmt = (sql, args) => ({ bind: (...a) => stmt(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => db.prepare(sql).run(...args) });
  return { prepare: (sql) => stmt(sql, []), raw: db };
}
const DEV = 'd'.repeat(30);
const call = (env, method, path, body, dev = DEV) => worker.fetch(new Request('https://cart.test' + path, { method, headers: dev ? { 'x-dev': dev, 'content-type': 'application/json' } : {}, body: body === undefined ? undefined : JSON.stringify(body) }), env);
const CODE = '07290000000031';

test('HaniaWatch: search every chain, follow, alert once, stay quiet on Shabbat', async () => {
  const env = { DB: fakeD1() }, db = env.DB.raw;
  const ins = db.prepare('INSERT INTO prices (chain,code,store,name,price,unit,promo,pprice,ts) VALUES (?,?,?,?,?,?,?,?,1)');
  ins.run('שופרסל', CODE, 'x', 'חלב 3% 1 ליטר', 7.2, '', '', null); ins.run('רמי לוי', CODE, 'x', 'חלב 3% 1 ליטר', 6.4, '', '', null);
  let r = await (await call(env, 'GET', '/api/w/search?q=' + encodeURIComponent('חלב'))).json();
  assert.equal(r.results[0].code, CODE); assert.equal(r.results[0].chains, 2); assert.equal(r.results[0].min, 6.4);
  assert.equal((await call(env, 'GET', '/api/w/list', undefined, '')).status, 400, 'needs a device key');
  assert.equal((await call(env, 'POST', '/api/w/add', { code: CODE, name: 'חלב 3%', target: 6 })).status, 200);
  r = await (await call(env, 'GET', '/api/w/list')).json();
  assert.equal(r.items.length, 1); assert.equal(r.items[0].now.chain, 'רמי לוי'); assert.equal(r.items[0].base, 6.4);
  const mon = Date.parse('2026-12-28T10:00:00+02:00'), sat = Date.parse('2026-12-26T10:00:00+02:00'), night = Date.parse('2026-12-28T03:00:00+02:00');
  db.prepare("INSERT INTO wpush (id,endpoint,dev,ts) VALUES ('s1','https://fcm.googleapis.com/fcm/send/x',?,1)").run(DEV);
  const orig = globalThis.fetch; globalThis.fetch = async () => new Response('', { status: 201 });
  try {
    assert.equal(await runWatchScan(env, mon), 0, 'not at the target yet');
    db.prepare("UPDATE prices SET price=5.9 WHERE chain='רמי לוי'").run();
    assert.equal(await runWatchScan(env, sat), 0, 'no alert on Shabbat');
    assert.equal(await runWatchScan(env, night), 0, 'none at night');
    assert.equal(await runWatchScan(env, mon), 1);
    const m = JSON.parse(db.prepare("SELECT msg FROM wpush WHERE id='s1'").get().msg);
    assert.match(m.body, /חלב 3%: ₪5.9 ברמי לוי/);
    assert.equal(await runWatchScan(env, mon), 0, 'told once');
    db.prepare("UPDATE prices SET price=5.5 WHERE chain='רמי לוי'").run();
    assert.equal(await runWatchScan(env, mon), 1, 'told again only when cheaper still');
  } finally { globalThis.fetch = orig; }
  const p = await (await call(env, 'GET', '/api/w/product?code=' + CODE)).json();
  assert.equal(p.prices[0].p, 5.5); assert.equal(p.hist.length, 2); assert.equal(p.mine.target, 6);
  await call(env, 'POST', '/api/w/del', { code: CODE });
  assert.equal((await (await call(env, 'GET', '/api/w/list')).json()).items.length, 0);
  assert.equal(quietNow(Date.parse('2026-12-25T13:00:00+02:00')), true, 'Friday afternoon');
  assert.equal(quietNow(Date.parse('2026-12-28T09:00:00+02:00')), false);
});
