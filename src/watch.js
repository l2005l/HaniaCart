// HaniaWatch (cart.hania360.com/watch/): follow a product and hear when any chain we load prices for sells it cheaper.
// Prices come from the chains' own public price files (the same tables HaniaCart reads). A device key, no account.
import { gtin14 } from './gtin.js';
import { okEndpoint, subId, vapid, wake, ilNow } from './push.js';
import { safeUrl, readPrice } from './pricepage.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const bad = (m, s = 400) => json({ error: m }, s);
const marks = (n) => n.map(() => '?').join(',');
const MAX_WATCH = 60;
export const devKey = (req) => { const t = req.headers.get('x-dev') || ''; return /^[A-Za-z0-9_-]{24,48}$/.test(t) ? t : ''; };
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const money = (v) => { const n = +v; return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : 0; };

// Every current price for these barcodes: the chains' default branch plus every branch loaded for a household.
// One row per chain and product (the cheapest branch of that chain).
export async function pricesOf(env, codes) {
  const out = {};
  for (let i = 0; i < codes.length; i += 40) {
    const part = codes.slice(i, i + 40);
    const a = (await env.DB.prepare('SELECT code, name, chain, price, pprice, promo FROM prices WHERE code IN (' + marks(part) + ')').bind(...part).all()).results;
    const b = (await env.DB.prepare('SELECT s.code AS code, s.name AS name, COALESCE(br.label, s.sid) AS chain, s.price AS price, s.pprice AS pprice, s.promo AS promo FROM sprices s LEFT JOIN branches br ON br.sid=s.sid WHERE s.code IN (' + marks(part) + ')').bind(...part).all()).results;
    for (const r of a.concat(b)) {
      const p = r.pprice || r.price; if (!(p > 0)) continue;
      const m = out[r.code] = out[r.code] || {};
      const cur = m[r.chain];
      if (!cur || p < cur.p) m[r.chain] = { chain: r.chain, name: r.name, p, price: r.price, promo: r.promo || '' };
    }
  }
  for (const c in out) out[c] = Object.values(out[c]).sort((x, y) => x.p - y.p);
  return out;
}

async function touch(env, dev) {
  const now = Date.now();
  await env.DB.prepare('INSERT INTO wdev (id,created,seen) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen').bind(dev, now, now).run();
}

async function search(req, env, url) {
  const words = text(url.searchParams.get('q'), 60).split(/\s+/).filter((w) => w.length > 1).slice(0, 5);
  if (!words.length) return json({ results: [] });
  const like = words.map(() => 'name LIKE ?').join(' AND '), args = words.map((w) => '%' + w + '%');
  const { results } = await env.DB.prepare('SELECT code, MAX(name) AS name, MIN(COALESCE(pprice, price)) AS min, COUNT(DISTINCT chain) AS chains FROM (SELECT code, name, chain, price, pprice FROM prices WHERE ' + like + ' UNION ALL SELECT code, name, sid AS chain, price, pprice FROM sprices WHERE ' + like + ') GROUP BY code ORDER BY chains DESC, min ASC LIMIT 25').bind(...args, ...args).all();
  return json({ results: results.map((r) => ({ code: r.code, name: r.name, min: r.min, chains: r.chains })) });
}

async function product(req, env, url) {
  const code = gtin14(url.searchParams.get('code')); if (!code) return bad('code');
  const prices = (await pricesOf(env, [code]))[code] || [];
  const hist = (await env.DB.prepare('SELECT day, min FROM whist WHERE code=? ORDER BY day DESC LIMIT 60').bind(code).all()).results.reverse();
  const dev = devKey(req), mine = dev ? await env.DB.prepare('SELECT target, base FROM wlist WHERE dev=? AND code=?').bind(dev, code).first() : null;
  return json({ code, name: prices[0] ? prices[0].name : '', prices, hist, mine: mine || null });
}

async function list(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  await touch(env, dev);
  const rows = (await env.DB.prepare('SELECT code, name, target, base, added FROM wlist WHERE dev=? ORDER BY added').bind(dev).all()).results;
  const best = await pricesOf(env, rows.map((r) => r.code));
  const hist = {};
  for (const r of rows) hist[r.code] = (await env.DB.prepare('SELECT day, min FROM whist WHERE code=? ORDER BY day DESC LIMIT 30').bind(r.code).all()).results.reverse();
  const push = await env.DB.prepare('SELECT 1 AS x FROM wpush WHERE dev=? LIMIT 1').bind(dev).first();
  const links = (await env.DB.prepare('SELECT id, url, host, name, price, cur, target, base, checked, fails, added, grp FROM wlink WHERE dev=? ORDER BY added').bind(dev).all()).results;
  const groups = (await env.DB.prepare('SELECT id, name, target, base, added FROM wgrp WHERE dev=? ORDER BY added').bind(dev).all()).results;
  for (const l of links) l.hist = (await env.DB.prepare('SELECT day, price AS min FROM wlhist WHERE dev=? AND id=? ORDER BY day DESC LIMIT 30').bind(dev, l.id).all()).results.reverse();
  return json({ links, groups, items: rows.map((r) => Object.assign({}, r, { now: (best[r.code] || [])[0] || null, chains: (best[r.code] || []).length, hist: hist[r.code] })), push: !!push });
}

async function add(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null); if (!b) return bad('body');
  const code = gtin14(b.code), name = text(b.name, 80); if (!code || !name) return bad('product');
  await touch(env, dev);
  const have = await env.DB.prepare('SELECT 1 AS x FROM wlist WHERE dev=? AND code=?').bind(dev, code).first();
  if (!have) { const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM wlist WHERE dev=?').bind(dev).first()).n; if (n >= MAX_WATCH) return bad('full', 409); }
  const now = ((await pricesOf(env, [code]))[code] || [])[0], base = now ? now.p : money(b.base);
  await env.DB.prepare('INSERT INTO wlist (dev,code,name,target,base,told,added) VALUES (?,?,?,?,?,NULL,?) ON CONFLICT(dev,code) DO UPDATE SET target=excluded.target, told=NULL').bind(dev, code, name, money(b.target), base, Date.now()).run();
  return json({ ok: true });
}
async function del(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null), code = b && gtin14(b.code); if (!code) return bad('code');
  await env.DB.prepare('DELETE FROM wlist WHERE dev=? AND code=?').bind(dev, code).run();
  return json({ ok: true });
}

async function pushKey(req, env) { return json({ key: (await vapid(env)).pub }); }
async function sub(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null), ep = b && b.sub && b.sub.endpoint; if (!okEndpoint(ep)) return bad('endpoint');
  await env.DB.prepare('INSERT INTO wpush (id,endpoint,dev,ts) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET dev=excluded.dev, ts=excluded.ts').bind(await subId(ep), ep, dev, Date.now()).run();
  return json({ ok: true });
}
async function unsub(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null); if (!b || typeof b.endpoint !== 'string') return bad('endpoint');
  await env.DB.prepare('DELETE FROM wpush WHERE id=? AND dev=?').bind(await subId(b.endpoint), dev).run();
  return json({ ok: true });
}
async function msg(req, env) {
  const b = await req.json().catch(() => null); if (!b || typeof b.endpoint !== 'string') return bad('endpoint');
  const r = await env.DB.prepare('SELECT msg FROM wpush WHERE id=?').bind(await subId(b.endpoint)).first();
  return json(r && r.msg ? JSON.parse(r.msg) : {});
}
async function test(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null), ep = b && b.endpoint; if (!okEndpoint(ep)) return bad('endpoint');
  await env.DB.prepare('UPDATE wpush SET msg=? WHERE id=? AND dev=?').bind(JSON.stringify({ title: 'HaniaWatch', body: 'ההתראות עובדות. נעדכן כשמחיר של מוצר שאתם עוקבים אחריו יורד.', url: '/watch/' }), await subId(ep), dev).run();
  if (!(await wake(env, ep))) return bad('gone', 410);
  return json({ ok: true });
}

const linkId = async (href) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(href)))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
// Paste a product page: what do we see there?
async function linkProbe(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null), u = b && safeUrl(b.url); if (!u) return bad('url');
  const r = await readPrice(u.href); if (r.error) return bad(r.error, 422);
  return json({ url: u.href, host: u.hostname.replace(/^www\./, ''), name: text(r.name, 100), price: r.price, cur: r.cur });
}
async function linkAdd(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null), u = b && safeUrl(b.url); if (!u) return bad('url');
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM wlink WHERE dev=?').bind(dev).first()).n; if (n >= 30) return bad('full', 409);
  const r = await readPrice(u.href); if (r.error) return bad(r.error, 422);
  await touch(env, dev);
  const grp = b.grp && (await env.DB.prepare('SELECT id FROM wgrp WHERE dev=? AND id=?').bind(dev, text(b.grp, 20)).first()) ? text(b.grp, 20) : '';
  const id = await linkId(u.href), now = Date.now(), { day } = ilNow(now);
  await env.DB.prepare('INSERT INTO wlink (dev,id,url,host,name,price,cur,target,base,told,checked,fails,added,grp) VALUES (?,?,?,?,?,?,?,?,?,NULL,?,0,?,?) ON CONFLICT(dev,id) DO UPDATE SET target=excluded.target, told=NULL, grp=excluded.grp')
    .bind(dev, id, u.href, u.hostname.replace(/^www\./, ''), text(b.name, 100) || text(r.name, 100) || u.hostname, r.price, r.cur, money(b.target), r.price, now, now, grp).run();
  await env.DB.prepare('INSERT INTO wlhist (dev,id,day,price) VALUES (?,?,?,?) ON CONFLICT(dev,id,day) DO UPDATE SET price=excluded.price').bind(dev, id, day, r.price).run();
  return json({ ok: true, id });
}
async function linkDel(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null); if (!b || typeof b.id !== 'string') return bad('id');
  await env.DB.prepare('DELETE FROM wlink WHERE dev=? AND id=?').bind(dev, b.id.slice(0, 20)).run();
  await env.DB.prepare('DELETE FROM wlhist WHERE dev=? AND id=?').bind(dev, b.id.slice(0, 20)).run();
  return json({ ok: true });
}

const gid = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
// A group: "the same product in several stores". Pages are added to it by hand, so nobody guesses that two products match.
async function grpAdd(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null), name = text(b && b.name, 60); if (!name) return bad('name');
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM wgrp WHERE dev=?').bind(dev).first()).n; if (n >= 20) return bad('full', 409);
  await touch(env, dev);
  const id = gid();
  await env.DB.prepare('INSERT INTO wgrp (dev,id,name,target,base,told,added) VALUES (?,?,?,?,0,NULL,?)').bind(dev, id, name, money(b.target), Date.now()).run();
  if (typeof b.link === 'string') await env.DB.prepare('UPDATE wlink SET grp=? WHERE dev=? AND id=?').bind(id, dev, b.link.slice(0, 20)).run();
  return json({ ok: true, id });
}
async function grpSet(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null); if (!b || typeof b.id !== 'string') return bad('id');
  const g = b.grp ? await env.DB.prepare('SELECT id FROM wgrp WHERE dev=? AND id=?').bind(dev, text(b.grp, 20)).first() : null;
  await env.DB.prepare('UPDATE wlink SET grp=?, told=NULL WHERE dev=? AND id=?').bind(g ? g.id : '', dev, b.id.slice(0, 20)).run();
  return json({ ok: true });
}
async function grpEdit(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null); if (!b || typeof b.grp !== 'string') return bad('grp');
  if (b.del) {
    await env.DB.prepare("UPDATE wlink SET grp='' WHERE dev=? AND grp=?").bind(dev, b.grp.slice(0, 20)).run();
    await env.DB.prepare('DELETE FROM wgrp WHERE dev=? AND id=?').bind(dev, b.grp.slice(0, 20)).run();
  } else await env.DB.prepare('UPDATE wgrp SET target=?, told=NULL, name=COALESCE(NULLIF(?,\'\'), name) WHERE dev=? AND id=?').bind(money(b.target), text(b.name, 60), dev, b.grp.slice(0, 20)).run();
  return json({ ok: true });
}

const ROUTES = { 'GET /api/w/search': search, 'GET /api/w/product': product, 'GET /api/w/list': list, 'POST /api/w/add': add, 'POST /api/w/del': del, 'POST /api/w/link': linkProbe, 'POST /api/w/addlink': linkAdd, 'POST /api/w/dellink': linkDel, 'POST /api/w/grp': grpAdd, 'POST /api/w/grpset': grpSet, 'POST /api/w/grpedit': grpEdit,
  'GET /api/w/key': pushKey, 'POST /api/w/sub': sub, 'POST /api/w/unsub': unsub, 'POST /api/w/msg': msg, 'POST /api/w/test': test };
export async function watchApi(req, env, url) {
  const h = ROUTES[req.method + ' ' + url.pathname]; if (!h) return null;
  try { return await h(req, env, url); } catch { return bad('server', 500); }
}

// Shabbat: from Friday noon to Saturday night nothing is sent; otherwise only between 8 and 21.
export function quietNow(now = Date.now()) {
  const { day, hour } = ilNow(now), wd = new Date(day + 'T12:00:00Z').getUTCDay();
  return wd === 6 || (wd === 5 && hour >= 12) || hour < 8 || hour >= 21;
}

// Hourly: note today's lowest price of every followed product, and tell each device once about a product that reached its
// target (or fell 5% under the price it had when it was added), and again only if it gets cheaper still.
export async function runWatchScan(env, now = Date.now()) {
  const codes = (await env.DB.prepare('SELECT DISTINCT code FROM wlist').all()).results.map((r) => r.code);
  const best = codes.length ? await pricesOf(env, codes) : {}, { day } = ilNow(now);
  for (const c of codes) {
    const b = (best[c] || [])[0]; if (!b) continue;
    await env.DB.prepare('INSERT INTO whist (code,day,min,chain) VALUES (?,?,?,?) ON CONFLICT(code,day) DO UPDATE SET min=MIN(min, excluded.min), chain=CASE WHEN excluded.min<min THEN excluded.chain ELSE chain END').bind(c, day, b.p, b.chain).run();
  }
  await env.DB.prepare('DELETE FROM whist WHERE day < ?').bind(ilNow(now - 120 * 864e5).day).run();
  const quiet = quietNow(now), perDev = {};
  const rows = (await env.DB.prepare('SELECT dev, code, name, target, base, told FROM wlist').all()).results;
  for (const w of rows) {
    const b = (best[w.code] || [])[0]; if (!b) continue;
    const hit = w.target ? b.p <= w.target : w.base && b.p <= w.base * 0.95;
    if (!hit) { if (w.told != null) await env.DB.prepare('UPDATE wlist SET told=NULL WHERE dev=? AND code=?').bind(w.dev, w.code).run(); continue; }
    if (w.told != null && !(b.p < w.told - 0.001)) continue;
    if (quiet) continue; // wait for the morning, and do not mark it as told
    (perDev[w.dev] = perDev[w.dev] || []).push({ w, b });
    await env.DB.prepare('UPDATE wlist SET told=? WHERE dev=? AND code=?').bind(b.p, w.dev, w.code).run();
  }
  // Pages followed by link: look again at the ones not read for six hours (a few at a time, so no store is bothered).
  const due = (await env.DB.prepare('SELECT * FROM wlink WHERE checked < ? AND fails < 12 ORDER BY checked LIMIT 20').bind(now - 6 * 3600e3).all()).results;
  for (const l of due) {
    const r = await readPrice(l.url);
    if (r.error) { await env.DB.prepare('UPDATE wlink SET checked=?, fails=fails+1 WHERE dev=? AND id=?').bind(now, l.dev, l.id).run(); continue; }
    await env.DB.prepare('UPDATE wlink SET price=?, cur=?, checked=?, fails=0 WHERE dev=? AND id=?').bind(r.price, r.cur, now, l.dev, l.id).run();
    await env.DB.prepare('INSERT INTO wlhist (dev,id,day,price) VALUES (?,?,?,?) ON CONFLICT(dev,id,day) DO UPDATE SET price=MIN(price, excluded.price)').bind(l.dev, l.id, day, r.price).run();
    if (l.grp) continue; // a grouped page is judged with the rest of its group, below
    const hit = l.target ? r.price <= l.target : l.base && r.price <= l.base * 0.95;
    if (!hit) { if (l.told != null) await env.DB.prepare('UPDATE wlink SET told=NULL WHERE dev=? AND id=?').bind(l.dev, l.id).run(); continue; }
    if (l.told != null && !(r.price < l.told - 0.001)) continue;
    if (quiet) continue;
    (perDev[l.dev] = perDev[l.dev] || []).push({ w: { name: l.name, target: l.target }, b: { p: r.price, chain: l.host } });
    await env.DB.prepare('UPDATE wlink SET told=? WHERE dev=? AND id=?').bind(r.price, l.dev, l.id).run();
  }
  for (const g of (await env.DB.prepare('SELECT * FROM wgrp').all()).results) {
    const ls = (await env.DB.prepare('SELECT host, price FROM wlink WHERE dev=? AND grp=? AND price IS NOT NULL ORDER BY price').bind(g.dev, g.id).all()).results;
    if (!ls.length) continue;
    const low = ls[0];
    if (!g.base) { await env.DB.prepare('UPDATE wgrp SET base=? WHERE dev=? AND id=?').bind(low.price, g.dev, g.id).run(); g.base = low.price; }
    const hit = g.target ? low.price <= g.target : low.price <= g.base * 0.95;
    if (!hit) { if (g.told != null) await env.DB.prepare('UPDATE wgrp SET told=NULL WHERE dev=? AND id=?').bind(g.dev, g.id).run(); continue; }
    if (g.told != null && !(low.price < g.told - 0.001)) continue;
    if (quiet) continue;
    (perDev[g.dev] = perDev[g.dev] || []).push({ w: { name: g.name, target: g.target }, b: { p: low.price, chain: low.host } });
    await env.DB.prepare('UPDATE wgrp SET told=? WHERE dev=? AND id=?').bind(low.price, g.dev, g.id).run();
  }
  let sent = 0;
  for (const dev in perDev) {
    const f = perDev[dev], one = f[0].w.name + ': ₪' + f[0].b.p + ' ב' + f[0].b.chain + (f[0].w.target ? ' (היעד שלכם ₪' + f[0].w.target + ')' : '');
    const m = { title: f.length === 1 ? '📉 ירד מחיר' : '📉 ' + f.length + ' מוצרים ירדו במחיר', body: f.length === 1 ? one : one + ' ועוד ' + (f.length - 1), url: '/watch/' };
    const subs = (await env.DB.prepare('SELECT id, endpoint FROM wpush WHERE dev=?').bind(dev).all()).results;
    for (const s of subs) {
      await env.DB.prepare('UPDATE wpush SET msg=? WHERE id=?').bind(JSON.stringify(m), s.id).run();
      if (!(await wake(env, s.endpoint))) await env.DB.prepare('DELETE FROM wpush WHERE id=?').bind(s.id).run(); else sent++;
    }
  }
  return sent;
}
