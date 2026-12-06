globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const { trails } = await import(process.cwd() + "/h/lib/live.js");
for (const q of ["נחל עמוד", "מצדה", "נחל דוד", "שביל הנחש", "הר תבור", "עין גדי", "נחל כזיב"]) { const t = Date.now(); try { const r = await trails(q); console.log("Z Q", q, Date.now() - t + "ms", JSON.stringify(r.routes.map((x) => [x.kind, x.name, x.km, x.coords.length])), JSON.stringify(r.places.map((p) => p.name + "/" + p.kind))); } catch (e) { console.log("Z Q", q, "ERR", e.message); } }
