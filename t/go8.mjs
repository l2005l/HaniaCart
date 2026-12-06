import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), errs = [];
const c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL", timezoneId: "Asia/Jerusalem" }), p = await c.newPage();
p.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
await p.goto("http://localhost:8080/index.html"); await p.waitForTimeout(3000);
await p.evaluate(() => { const x = [...document.querySelectorAll('[data-act=wdest]')].find((b) => b.textContent.includes("בודפשט")); x.click(); }); await p.waitForTimeout(1500);
for (const t of ["family", "flight", "leave", "money", "share"]) { await p.evaluate((t) => { const e = document.querySelector('.jr [data-go=' + t + ']'); e && e.click(); }, t); await p.waitForTimeout(2500); await p.screenshot({ path: "s/" + t + ".png", fullPage: true }); }
const o = await p.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > innerWidth + 2 && getComputedStyle(e).position !== "fixed").slice(0, 6).map((e) => e.className + ":" + Math.round(e.getBoundingClientRect().right)));
console.log("Z over", JSON.stringify(o)); console.log("Z E", JSON.stringify(errs.slice(0, 8))); await b.close();
