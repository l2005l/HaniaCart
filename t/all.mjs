import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL", timezoneId: "Asia/Jerusalem" }), p = await c.newPage();
await p.goto("https://go.hania360.com/"); await p.waitForTimeout(3500); await p.screenshot({ path: "s/welcome.png", fullPage: true });
await p.evaluate(() => { const x = [...document.querySelectorAll('[data-act=wdest]')].find((b) => b.textContent.includes("בודפשט")); x && x.click(); }); await p.waitForTimeout(1500);
for (const t of ["family", "flight", "leave", "plan", "money", "share"]) { await p.evaluate((t) => { const e = document.querySelector('.jr [data-go=' + t + ']'); e && e.click(); }, t); await p.waitForTimeout(2500); await p.screenshot({ path: "s/" + t + ".png", fullPage: true }); }
await b.close();
