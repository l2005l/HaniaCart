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

import { parseProduct, safeUrl, num } from '../src/pricepage.js';
test('HaniaWatch by link: read the price from a store page and follow it', async () => {
  assert.equal(num('1,299.90'), 1299.9); assert.equal(num('₪ 89,90'), 89.9); assert.equal(num('1.299,00'), 1299);
  const ld = (o) => '<html><head><title>x</title><script type="application/ld+json">' + JSON.stringify(o) + '</script></head></html>';
  assert.deepEqual(parseProduct(ld({ '@type': 'Product', name: 'מקרר', offers: { '@type': 'Offer', price: '2,490.00', priceCurrency: 'ILS' } })), { name: 'מקרר', price: 2490, cur: 'ILS' });
  assert.equal(parseProduct(ld({ '@graph': [{ '@type': 'WebPage' }, { '@type': 'Product', name: 'נעל', offers: [{ price: 300 }, { price: 249.9 }] }] })).price, 249.9);
  assert.equal(parseProduct('<meta property="og:title" content="חולצה &amp; מכנס"><meta property="product:price:amount" content="79.90"><meta property="product:price:currency" content="ils">').name, 'חולצה & מכנס');
  assert.equal(parseProduct('<html>nothing</html>'), null);
  assert.equal(safeUrl('http://shop.co.il/x'), null); assert.equal(safeUrl('https://127.0.0.1/x'), null); assert.equal(safeUrl('https://localhost/x'), null); assert.equal(safeUrl('https://shop.co.il:8443/x'), null);
  assert.ok(safeUrl('https://www.shop.co.il/p/1#top'));

  const env = { DB: fakeD1() }, db = env.DB.raw;
  let price = 3000;
  const orig = globalThis.fetch;
  globalThis.fetch = async (u) => String(u).includes('shop.co.il') ? new Response('<script type="application/ld+json">' + JSON.stringify({ '@type': 'Product', name: 'טלוויזיה 55', offers: { price, priceCurrency: 'ILS' } }) + '</script>', { status: 200 }) : new Response('', { status: 201 });
  try {
    assert.equal((await call(env, 'POST', '/api/w/link', { url: 'http://shop.co.il/p' })).status, 400);
    const pr = await (await call(env, 'POST', '/api/w/link', { url: 'https://www.shop.co.il/p/tv' })).json();
    assert.equal(pr.name, 'טלוויזיה 55'); assert.equal(pr.price, 3000); assert.equal(pr.host, 'shop.co.il');
    assert.equal((await call(env, 'POST', '/api/w/addlink', { url: 'https://www.shop.co.il/p/tv', target: 2700 })).status, 200);
    let l = await (await call(env, 'GET', '/api/w/list')).json();
    assert.equal(l.links.length, 1); assert.equal(l.links[0].target, 2700);
    db.prepare("INSERT INTO wpush (id,endpoint,dev,ts) VALUES ('s1','https://fcm.googleapis.com/fcm/send/x',?,1)").run(DEV);
    const mon = Date.parse('2026-12-28T10:00:00+02:00');
    assert.equal(await runWatchScan(env, mon + 7 * 3600e3 - 3 * 3600e3), 0, 'price unchanged: nothing to say');
    price = 2650;
    assert.equal(await runWatchScan(env, mon + 14 * 3600e3 - 6 * 3600e3 + 3600e3), 0, 'not read again so soon');
    db.prepare('UPDATE wlink SET checked=0').run();
    assert.equal(await runWatchScan(env, mon), 1);
    const m = JSON.parse(db.prepare("SELECT msg FROM wpush WHERE id='s1'").get().msg);
    assert.match(m.body, /טלוויזיה 55: ₪2650 ב.*shop.co.il/);
    await call(env, 'POST', '/api/w/dellink', { id: l.links[0].id });
    assert.equal((await (await call(env, 'GET', '/api/w/list')).json()).links.length, 0);
  } finally { globalThis.fetch = orig; }
});

test('HaniaWatch groups: the same product in several stores, one alert on the cheapest', async () => {
  const env = { DB: fakeD1() }, db = env.DB.raw;
  const prices = { 'a.co.il': 3000, 'b.co.il': 3100 };
  const orig = globalThis.fetch;
  globalThis.fetch = async (u) => { const h = new URL(String(u)).hostname.replace('www.', ''); return prices[h] ? new Response('<script type="application/ld+json">' + JSON.stringify({ '@type': 'Product', name: 'מקרר', offers: { price: prices[h], priceCurrency: 'ILS' } }) + '</script>') : new Response('', { status: 201 }); };
  try {
    const add = async (host, grp) => (await call(env, 'POST', '/api/w/addlink', { url: 'https://www.' + host + '/p', grp, target: 0 })).status;
    assert.equal(await add('a.co.il'), 200);
    const g = await (await call(env, 'POST', '/api/w/grp', { name: 'מקרר סמסונג', target: 2800, link: (await (await call(env, 'GET', '/api/w/list')).json()).links[0].id })).json();
    assert.equal(await add('b.co.il', g.id), 200);
    const l = await (await call(env, 'GET', '/api/w/list')).json();
    assert.equal(l.groups.length, 1); assert.deepEqual(l.links.map((x) => x.grp), [g.id, g.id]);
    db.prepare("INSERT INTO wpush (id,endpoint,dev,ts) VALUES ('s1','https://fcm.googleapis.com/fcm/send/x',?,1)").run(DEV);
    const mon = Date.parse('2026-12-28T10:00:00+02:00');
    db.prepare('UPDATE wlink SET checked=0').run();
    assert.equal(await runWatchScan(env, mon), 0, 'not at the target');
    prices['b.co.il'] = 2750; db.prepare('UPDATE wlink SET checked=0').run();
    assert.equal(await runWatchScan(env, mon), 1);
    const m = JSON.parse(db.prepare("SELECT msg FROM wpush WHERE id='s1'").get().msg);
    assert.match(m.body, /מקרר סמסונג: ₪2750 ב.*b\.co\.il/);
    db.prepare('UPDATE wlink SET checked=0').run();
    assert.equal(await runWatchScan(env, mon), 0, 'told once');
    await call(env, 'POST', '/api/w/grpedit', { grp: g.id, del: true });
    const after = await (await call(env, 'GET', '/api/w/list')).json();
    assert.equal(after.groups.length, 0); assert.equal(after.links.length, 2); assert.deepEqual(after.links.map((x) => x.grp), ['', '']);
  } finally { globalThis.fetch = orig; }
});

test('watch.hania360.com opens HaniaWatch', async () => {
  const r = await worker.fetch(new Request('https://watch.hania360.com/'), { DB: fakeD1() });
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://watch.hania360.com/watch/');
});

test('price page: tracking tags dropped, Shopify JSON fallback', async () => {
  const { safeUrl, parseShopify, readPrice } = await import('../src/pricepage.js');
  const u = safeUrl('https://www.homecenter.co.il/products/17?variant=49&utm_source=google&gclid=abc&gad_source=1&country=IL');
  assert.equal(u.search, '?variant=49&country=IL');
  const j = { title: 'טאבון', variants: [{ id: 48, price: 169990, available: true, title: 'A' }, { id: 49, price: 154990, available: true, title: 'B' }] };
  assert.equal(parseShopify(j, '49').price, 1549.9);
  assert.equal(parseShopify(j, null).price, 1699.9);
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => String(url).endsWith('.js')
    ? new Response(JSON.stringify(j), { headers: { 'content-type': 'application/json' } })
    : new Response('<html><title>x</title></html>', { status: 200 });
  try { const r = await readPrice('https://shop.co.il/products/abc?variant=49'); assert.equal(r.price, 1549.9); } finally { globalThis.fetch = real; }
  globalThis.fetch = async () => new Response('no', { status: 403 });
  try { assert.equal((await readPrice('https://shop.co.il/x')).error, 'blocked'); } finally { globalThis.fetch = real; }
});
