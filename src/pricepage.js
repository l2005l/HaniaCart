// Reads the price of one product page the user pasted: the structured data most stores publish for search engines
// (JSON-LD "Product" with an "offers" price, or the product:price meta tags). No logins, no lists, one page per request.

// Only ordinary public https pages: no addresses, no local names, no other ports.
export function safeUrl(raw) {
  let u; try { u = new URL(String(raw || '').trim()); } catch { return null; }
  const h = u.hostname.toLowerCase();
  if (u.protocol !== 'https:' || (u.port && u.port !== '443') || u.username || u.password || String(raw).length > 600) return null;
  if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || /\.(local|localhost|internal|lan|home|corp)$/.test(h)) return null;
  u.hash = '';
  return u;
}

export function num(v) {
  if (v == null) return null;
  let s = String(v).replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.includes(',')) s = /,\d{3}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : null;
}

function offerPrice(o) {
  if (!o) return null;
  if (Array.isArray(o)) { const all = o.map(offerPrice).filter(Boolean); return all.length ? all.sort((a, b) => a.p - b.p)[0] : null; }
  const spec = Array.isArray(o.priceSpecification) ? o.priceSpecification[0] : o.priceSpecification;
  const p = num(o.price != null ? o.price : o.lowPrice != null ? o.lowPrice : spec && spec.price);
  if (p) return { p, cur: String(o.priceCurrency || (spec && spec.priceCurrency) || 'ILS').toUpperCase() };
  return offerPrice(o.offers);
}
function walk(x, out, d = 0) {
  if (!x || typeof x !== 'object' || d > 6) return;
  if (Array.isArray(x)) { x.forEach((y) => walk(y, out, d + 1)); return; }
  const t = [].concat(x['@type'] || []).join(' ');
  if (/Product|ProductGroup/.test(t)) { const o = offerPrice(x.offers) || (x.hasVariant ? offerPrice([].concat(x.hasVariant).map((v) => v && v.offers).filter(Boolean)) : null); if (o) out.push({ name: typeof x.name === 'string' ? x.name : '', p: o.p, cur: o.cur }); }
  for (const k of Object.keys(x)) if (k === '@graph' || k === 'mainEntity' || k === 'itemListElement' || k === 'item') walk(x[k], out, d + 1);
}
const meta = (html, re) => { const m = html.match(re); return m ? m[1] : ''; };
const unesc = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();

export function parseProduct(html) {
  const found = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) { try { walk(JSON.parse(m[1].trim()), found); } catch { /* not JSON */ } }
  const title = unesc(meta(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i) || meta(html, /<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:title["']/i) || meta(html, /<title[^>]*>([^<]*)<\/title>/i));
  if (found.length) { const f = found[0]; return { name: unesc(f.name) || title, price: f.p, cur: f.cur }; }
  const mp = meta(html, /<meta[^>]+(?:property|name)=["'](?:product:price:amount|og:price:amount|twitter:data1)["'][^>]+content=["']([^"']*)["']/i) || meta(html, /<meta[^>]+itemprop=["']price["'][^>]+content=["']([^"']*)["']/i) || meta(html, /<[^>]+itemprop=["']price["'][^>]+content=["']([^"']*)["']/i);
  const price = num(mp);
  if (!price) return null;
  const cur = (meta(html, /<meta[^>]+(?:property|name)=["'](?:product:price:currency|og:price:currency)["'][^>]+content=["']([^"']*)["']/i) || meta(html, /<meta[^>]+itemprop=["']priceCurrency["'][^>]+content=["']([^"']*)["']/i) || 'ILS').toUpperCase();
  return { name: title, price, cur };
}

// One polite request for one page. Returns { name, price, cur } or { error }.
export async function readPrice(rawUrl) {
  const u = safeUrl(rawUrl); if (!u) return { error: 'url' };
  try {
    const r = await fetch(u.href, { headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36 HaniaWatch/1.0', 'accept': 'text/html,application/xhtml+xml', 'accept-language': 'he-IL,he;q=0.9,en;q=0.7' }, redirect: 'follow', signal: AbortSignal.timeout(12000) });
    if (!r.ok) return { error: 'http ' + r.status };
    if (!safeUrl(r.url || u.href)) return { error: 'redirect' };
    const html = (await r.text()).slice(0, 1500000);
    const p = parseProduct(html);
    return p ? p : { error: 'noprice' };
  } catch { return { error: 'fetch' }; }
}
