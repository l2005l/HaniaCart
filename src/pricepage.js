// Reads the price of one product page the user pasted: the structured data most stores publish for search engines
// (JSON-LD "Product" with an "offers" price, or the product:price meta tags). No logins, no lists, one page per request.

// Only ordinary public https pages: no addresses, no local names, no other ports.
export function safeUrl(raw) {
  let u; try { u = new URL(String(raw || '').trim()); } catch { return null; }
  const h = u.hostname.toLowerCase();
  if (u.protocol !== 'https:' || (u.port && u.port !== '443') || u.username || u.password || String(raw).length > 2000) return null;
  // Ad and tracking tags never change the product, so they are dropped (the link stays short and the same product keeps one id).
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|gad_|gclid|gbraid|wbraid|fbclid|msclkid|srsltid|mc_|_ga|ref$|cmpid)/i.test(k)) u.searchParams.delete(k);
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

// Shopify stores publish every product as JSON at /products/<handle>.js (prices in agorot); used when the page itself has no readable price.
export function parseShopify(j, variant) {
  if (!j || !Array.isArray(j.variants) || !j.variants.length) return null;
  const v = (variant && j.variants.find((x) => String(x.id) === String(variant))) || j.variants.find((x) => x.available !== false) || j.variants[0];
  const price = num(v.price != null ? (typeof v.price === 'number' ? v.price / 100 : v.price) : null);
  return price ? { name: unesc(j.title) + (v.title && v.title !== 'Default Title' && j.variants.length > 1 ? ' · ' + unesc(v.title) : ''), price, cur: 'ILS' } : null;
}
const HDR = { 'user-agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36 HaniaWatch/1.0', 'accept-language': 'he-IL,he;q=0.9,en;q=0.7' };
async function shopify(u) {
  const m = u.pathname.match(/^\/(?:[a-z]{2}\/)?products\/([^/]+?)(?:\.js)?\/?$/i); if (!m) return null;
  try {
    const r = await fetch(u.origin + '/products/' + m[1] + '.js', { headers: { ...HDR, accept: 'application/json' }, redirect: 'follow', signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    return parseShopify(await r.json(), u.searchParams.get('variant'));
  } catch { return null; }
}

// One polite request for one page. Returns { name, price, cur } or { error }.
export async function readPrice(rawUrl) {
  const u = safeUrl(rawUrl); if (!u) return { error: 'url' };
  let err = 'fetch';
  try {
    const r = await fetch(u.href, { headers: { ...HDR, accept: 'text/html,application/xhtml+xml' }, redirect: 'follow', signal: AbortSignal.timeout(12000) });
    if (!safeUrl(r.url || u.href)) return { error: 'redirect' };
    if (r.ok) {
      const p = parseProduct((await r.text()).slice(0, 1500000));
      if (p) return p;
      err = 'noprice';
    } else err = r.status === 403 || r.status === 429 || r.status === 503 ? 'blocked' : 'http ' + r.status;
  } catch { err = 'fetch'; }
  const sp = await shopify(u);
  return sp || { error: err };
}
