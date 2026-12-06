import { chromium } from "playwright";
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1.5, locale: "he-IL", timezoneId: "Asia/Jerusalem" });
const errs = []; pg.on("pageerror", (e) => errs.push(e.message)); pg.on("response", (r) => r.status() >= 400 && errs.push(r.status() + " " + r.url().slice(0, 120)));
const tabs = ["world/abroad", "il/cup", "p/400000325609", "il/league", "il/europe", "world/games", "t/7855", "t/300000000359", "m/200401879213"];
for (const t of tabs) { await pg.goto("https://sport.hania360.com/?v=" + Date.now() + "#" + t, { waitUntil: "networkidle" }).catch(() => {}); await pg.waitForTimeout(3500); await pg.screenshot({ path: "s/" + t.replace(/\//g, "_") + ".png", fullPage: false }); console.log("Z S", t, (await pg.innerText("body")).replace(/\s+/g, " ").slice(0, 260)); }
console.log("Z E", JSON.stringify(errs.slice(0, 8)));
await b.close();
