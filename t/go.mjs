import { chromium } from "playwright";
const b = await chromium.launch(), errs = [];
const c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL", timezoneId: "Asia/Jerusalem" }), p = await c.newPage();
p.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
await p.goto("https://go.hania360.com/?v=" + Date.now()); await p.waitForTimeout(3000); await p.screenshot({ path: "s/g0.png" });
await p.evaluate(() => document.querySelector('[data-act=start]').click()); await p.waitForTimeout(2500); await p.screenshot({ path: "s/g1.png", fullPage: true });
for (const t of ["flight", "leave", "plan", "money", "share"]) { await p.evaluate((t) => { const b = document.querySelector('[data-go=' + t + ']'); if (b) b.click(); else location.hash = t; }, t); await p.waitForTimeout(3500); await p.screenshot({ path: "s/g-" + t + ".png", fullPage: true }); }
console.log("Z E", JSON.stringify(errs)); await b.close();
