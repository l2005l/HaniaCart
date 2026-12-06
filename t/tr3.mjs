const H = { "user-agent": "Hania360/1 (+https://live.hania360.com)", accept: "application/json" };
const show = async (k, u) => { const t = Date.now(); try { const r = await fetch(u, { headers: H, signal: AbortSignal.timeout(15000) }); const x = await r.text(); console.log("Z W", k, r.status, Date.now() - t, x.replace(/\s+/g, " ").slice(0, 700)); return x; } catch (e) { console.log("Z W", k, "ERR", e.message); } };
await show("wmt-search", "https://hiking.waymarkedtrails.org/api/v1/list/search?query=" + encodeURIComponent("עמוד") + "&limit=5");
await show("wmt-area", "https://hiking.waymarkedtrails.org/api/v1/list/by_area?bbox=35.45,32.85,35.6,33.0&limit=5");
for (const q of ["נחל עמוד", "שביל הנחש", "נחל דוד", "הר תבור"]) await show("nom " + q, "https://nominatim.openstreetmap.org/search?format=geojson&limit=4&countrycodes=il&accept-language=he&polygon_geojson=1&polygon_threshold=0.0003&q=" + encodeURIComponent(q));
