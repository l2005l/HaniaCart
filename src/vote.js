// HaniaVote (cart.hania360.com/vote/): a quick poll for a family or a group chat. Pick one, pick several, or find a time that suits everyone.
// No accounts. A device key can vote once per poll (and change it), and a secret kept by whoever opened the poll lets them close or delete it.
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const bad = (m, s = 400) => json({ error: m }, s);
const devKey = (req) => { const t = req.headers.get('x-dev') || ''; return /^[A-Za-z0-9_-]{24,48}$/.test(t) ? t : ''; };
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const MODES = ['one', 'multi', 'dates'], DAY = 864e5, KEEP_DAYS = 30, MAX_VOTES = 300, MAX_NEW_PER_DAY = 20;
const rand = (n) => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map((x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); };
const okPoll = (s) => typeof s === 'string' && /^[a-z0-9]{8,12}$/.test(s);

async function load(env, id) { return okPoll(id) ? env.DB.prepare('SELECT * FROM vpoll WHERE id=? AND exp>?').bind(id, Date.now()).first() : null; }
const isOpen = (p, now) => !p.closed && (!p.closes || now < p.closes);

async function view(env, p, dev, now = Date.now()) {
  const opts = (await env.DB.prepare('SELECT i,t FROM vopt WHERE poll=? ORDER BY i').bind(p.id).all()).results;
  const votes = (await env.DB.prepare('SELECT dev,name,picks,ts FROM vvote WHERE poll=? ORDER BY ts').bind(p.id).all()).results;
  const o = opts.map((x) => ({ i: x.i, t: x.t, yes: 0, maybe: 0, names: [], mnames: [] }));
  let mine = null;
  for (const v of votes) {
    let pk = {}; try { pk = JSON.parse(v.picks) || {}; } catch { /* skip */ }
    if (v.dev === dev) mine = { name: v.name, picks: pk };
    for (const x of o) {
      const s = pk[x.i];
      if (s === 2) { x.yes++; if (!p.anon && v.name) x.names.push(v.name); } else if (s === 1) { x.maybe++; if (!p.anon && v.name) x.mnames.push(v.name); }
    }
  }
  const top = Math.max(0, ...o.map((x) => x.yes * 2 + x.maybe)), lead = top > 0 ? o.filter((x) => x.yes * 2 + x.maybe === top).map((x) => x.i) : [];
  return { id: p.id, q: p.q, mode: p.mode, anon: !!p.anon, open: isOpen(p, now), closes: p.closes || 0, created: p.created, total: votes.length, opts: o, lead, mine, owner: p.dev === dev };
}

async function create(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null); if (!b) return bad('json');
  const q = text(b.q, 140), mode = MODES.includes(b.mode) ? b.mode : 'one';
  const seen = new Set(), opts = [];
  for (const x of Array.isArray(b.opts) ? b.opts : []) { const t = text(x, 80); if (t && !seen.has(t)) { seen.add(t); opts.push(t); } if (opts.length >= 10) break; }
  if (!q) return bad('question'); if (opts.length < 2) return bad('options');
  const now = Date.now();
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM vpoll WHERE dev=? AND created>?').bind(dev, now - DAY).first()).n;
  if (n >= MAX_NEW_PER_DAY) return bad('limit', 429);
  const hours = Math.max(0, Math.min(24 * 14, Math.round(+b.hours) || 0)), id = rand(9), adm = rand(20);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO vpoll (id,adm,dev,q,mode,anon,closes,closed,created,exp) VALUES (?,?,?,?,?,?,?,0,?,?)').bind(id, adm, dev, q, mode, b.anon ? 1 : 0, hours ? now + hours * 36e5 : 0, now, now + KEEP_DAYS * DAY),
    ...opts.map((t, i) => env.DB.prepare('INSERT INTO vopt (poll,i,t) VALUES (?,?,?)').bind(id, i, t)),
  ]);
  return json({ id, adm });
}

async function get(req, env, url) {
  const p = await load(env, url.searchParams.get('id')); if (!p) return bad('gone', 404);
  return json(await view(env, p, devKey(req)));
}

async function vote(req, env) {
  const dev = devKey(req); if (!dev) return bad('device');
  const b = await req.json().catch(() => null); if (!b) return bad('json');
  const p = await load(env, b.id); if (!p) return bad('gone', 404);
  const now = Date.now(); if (!isOpen(p, now)) return bad('closed', 409);
  const valid = new Set((await env.DB.prepare('SELECT i FROM vopt WHERE poll=?').bind(p.id).all()).results.map((r) => r.i));
  const picks = {}; let yes = 0;
  for (const [k, v] of Object.entries(b.picks && typeof b.picks === 'object' ? b.picks : {})) {
    const i = +k, s = +v; if (!valid.has(i) || (s !== 1 && s !== 2)) continue;
    if (p.mode !== 'dates' && s === 1) continue;
    picks[i] = s; if (s === 2) yes++;
  }
  if (p.mode === 'one' && yes > 1) { let kept = false; for (const k of Object.keys(picks)) { if (picks[k] === 2 && !kept) kept = true; else delete picks[k]; } }
  if (!Object.keys(picks).length) return bad('empty');
  const have = await env.DB.prepare('SELECT 1 AS x FROM vvote WHERE poll=? AND dev=?').bind(p.id, dev).first();
  if (!have && (await env.DB.prepare('SELECT COUNT(*) AS n FROM vvote WHERE poll=?').bind(p.id).first()).n >= MAX_VOTES) return bad('full', 409);
  await env.DB.prepare('INSERT INTO vvote (poll,dev,name,picks,ts) VALUES (?,?,?,?,?) ON CONFLICT(poll,dev) DO UPDATE SET name=excluded.name, picks=excluded.picks, ts=excluded.ts').bind(p.id, dev, text(b.name, 30), JSON.stringify(picks), now).run();
  return json(await view(env, p, dev));
}

// Close, reopen or delete: only with the poll's own secret.
async function manage(req, env) {
  const dev = devKey(req);
  const b = await req.json().catch(() => null); if (!b) return bad('json');
  const p = await load(env, b.id); if (!p) return bad('gone', 404);
  if (!b.adm || b.adm !== p.adm) return bad('forbidden', 403);
  if (b.act === 'delete') { await env.DB.batch([env.DB.prepare('DELETE FROM vvote WHERE poll=?').bind(p.id), env.DB.prepare('DELETE FROM vopt WHERE poll=?').bind(p.id), env.DB.prepare('DELETE FROM vpoll WHERE id=?').bind(p.id)]); return json({ ok: true }); }
  if (b.act === 'close') await env.DB.prepare('UPDATE vpoll SET closed=1 WHERE id=?').bind(p.id).run();
  else if (b.act === 'open') await env.DB.prepare('UPDATE vpoll SET closed=0, closes=0 WHERE id=?').bind(p.id).run();
  else return bad('act');
  return json(await view(env, { ...p, closed: b.act === 'close' ? 1 : 0, closes: b.act === 'open' ? 0 : p.closes }, dev));
}

const ROUTES = { 'POST /api/v/new': create, 'GET /api/v/p': get, 'POST /api/v/vote': vote, 'POST /api/v/manage': manage };
export async function voteApi(req, env, url) {
  const h = ROUTES[req.method + ' ' + url.pathname]; if (!h) return null;
  try { return await h(req, env, url); } catch { return bad('server', 500); }
}

// Polls disappear a month after they were opened.
export async function cleanVotes(env, now = Date.now()) {
  const old = (await env.DB.prepare('SELECT id FROM vpoll WHERE exp<? LIMIT 200').bind(now).all()).results.map((r) => r.id);
  for (const id of old) await env.DB.batch([env.DB.prepare('DELETE FROM vvote WHERE poll=?').bind(id), env.DB.prepare('DELETE FROM vopt WHERE poll=?').bind(id), env.DB.prepare('DELETE FROM vpoll WHERE id=?').bind(id)]);
  return old.length;
}
