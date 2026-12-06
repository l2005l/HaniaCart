import { chromium } from "playwright";
import fs from "fs";
const W = "https://hania360-home.lior-hania.workers.dev";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const shoot = async (name, vp) => {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, locale: "he-IL", timezoneId: "Asia/Jerusalem", serviceWorkers: "block", geolocation: { latitude: 31.77, longitude: 35.21 }, permissions: ["geolocation"] });
  const pg = await ctx.newPage(), errs = [];
  pg.on("pageerror", (e) => errs.push("err " + e.message)); pg.on("console", (m) => m.type() === "error" && errs.push("con " + m.text().slice(0, 160)));
  await pg.route("https://live.hania360.com/**", async (route) => {
    const u = new URL(route.request().url()), f = "h/public/_a/live.hania360.com" + u.pathname;
    if (u.pathname !== "/" && fs.existsSync(f)) return route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: f.endsWith(".mjs") || f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : f.endsWith(".png") ? "image/png" : undefined });
    let r; try { r = await fetch(W + u.pathname + (u.search ? u.search + "&" : "?") + "app=live", { redirect: "manual" }); } catch { return route.fulfill({ status: 404, body: "" }); } return route.fulfill({ status: r.status, body: Buffer.from(await r.arrayBuffer()), contentType: r.headers.get("content-type") || undefined });
  });
  await pg.goto("https://live.hania360.com/", { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(16000); await pg.screenshot({ path: "s/" + name + "-1.png" });
  console.log("Z T", name, await pg.evaluate(() => document.getElementById("ticker").innerText.replace(/\s+/g, " ")));
  await pg.evaluate(() => document.getElementById("tour").click()); await pg.waitForTimeout(14000); await pg.screenshot({ path: "s/" + name + "-2tour.png" });
  await pg.evaluate(() => document.getElementById("tour").click()); await pg.evaluate(() => document.getElementById("bhome").click()); await pg.waitForTimeout(5000);
  // tap a city marker
  const wx = await pg.$(".wx"); if (wx) { await wx.evaluate((x) => x.click()); await pg.waitForTimeout(4000); await pg.screenshot({ path: "s/" + name + "-3city.png" }); }
  await pg.evaluate(() => { const c = [...document.querySelectorAll(".chip")].find((x) => x.textContent.includes("גשם")); c && c.click(); });
  await pg.waitForTimeout(6000); await pg.screenshot({ path: "s/" + name + "-4rain.png" });
  console.log("Z E", name, JSON.stringify(errs.slice(0, 10)));
  await ctx.close();
};
for (const [n, v] of [["m", { width: 400, height: 860 }], ["d", { width: 1400, height: 860 }]]) { try { await shoot(n, v); } catch (e) { console.log("Z E fail", n, e.message.slice(0, 300)); } }
await b.close();
