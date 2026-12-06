import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), errs = [];
const mk = async () => { const c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL", timezoneId: "Asia/Jerusalem" }); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 160))); return p; };
try {
  const E = await mk(); await E.goto("https://bayit.hania360.com/etz/?v=" + Date.now()); await E.waitForTimeout(1500); await E.click("#tryDemo"); await E.waitForTimeout(1500);
  await E.evaluate(() => document.querySelector('.tabs [data-v=trip]').click()); await E.waitForTimeout(14000); await E.screenshot({ path: "s/trip-a.png" });
  await E.waitForTimeout(6000); await E.screenshot({ path: "s/trip-b.png" });
  console.log("Z T", await E.evaluate(() => document.getElementById("tlead").textContent + " | " + document.getElementById("tplaces").innerText.replace(/\s+/g, " ").slice(0, 300)));
} catch (e) { errs.push("ETZ " + e.message.slice(0, 160)); }
try {
  const L = await mk(); await L.goto("https://live.hania360.com/?v=" + Date.now() + "#trip=" + [[31.462, 35.389], [31.468, 35.384], [31.474, 35.383], [31.478, 35.377], [31.482, 35.37]].map((p) => Math.round(p[0] * 1e4).toString(36) + "." + Math.round(p[1] * 1e4).toString(36)).join("_"));
  await L.waitForTimeout(20000); await L.screenshot({ path: "s/hike-a.png" });
  console.log("Z H", await L.evaluate(() => (document.getElementById("sbody") || {}).innerText || "").then((x) => x.replace(/\s+/g, " ").slice(0, 400)));
  await L.evaluate(() => [...document.querySelectorAll("#sbody button")].find((x) => x.textContent.includes("טיסה")).click()); await L.waitForTimeout(9000); await L.screenshot({ path: "s/hike-fly.png" });
} catch (e) { errs.push("HIKE " + e.message.slice(0, 160)); }
console.log("Z E", JSON.stringify(errs)); await b.close();
