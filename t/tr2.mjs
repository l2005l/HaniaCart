const UA = { "user-agent": "Hania360/1 (+https://live.hania360.com)", "content-type": "application/x-www-form-urlencoded" };
const qs = {
  rel: '[out:json][timeout:25];relation["route"="hiking"]["name"~"עמוד"](29.4,34.2,33.4,35.95);out tags 5;',
  way: '[out:json][timeout:25];way["waterway"]["name"="נחל עמוד"](29.4,34.2,33.4,35.95);out tags 5;',
  near: '[out:json][timeout:25];relation["route"="hiking"](around:2500,32.93,35.5);out tags 8;',
};
for (const u of ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]) for (const [k, q] of Object.entries(qs)) {
  const t = Date.now(); try { const r = await fetch(u, { method: "POST", headers: UA, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(30000) }); const x = await r.text(); console.log("Z O", u.split("/")[2], k, r.status, Date.now() - t, x.replace(/\s+/g, " ").slice(0, 400)); } catch (e) { console.log("Z O", u.split("/")[2], k, "ERR", Date.now() - t, e.message); }
}
