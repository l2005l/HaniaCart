import { chromium } from "playwright";
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }), p = await c.newPage();
await p.goto("https://go.hania360.com/d/"); await p.waitForTimeout(2500); await p.screenshot({ path: "s/d.png" });
await p.goto("https://go.hania360.com/"); await p.waitForTimeout(3000);
await p.evaluate(() => { const x = [...document.querySelectorAll('[data-act=wdest]')].find((b) => b.textContent.includes("רומא")); x && x.click(); }); await p.waitForTimeout(1200);
for (const t of ["flight", "leave", "plan", "money"]) { await p.evaluate((t) => document.querySelector('.jr [data-go=' + t + ']').click(), t); await p.waitForTimeout(800); }
console.log("Z before", await p.evaluate(() => document.querySelectorAll(".jr .done").length));
p.on("dialog", (d) => d.accept()); await p.evaluate(() => document.querySelector("[data-act=newtrip]").click()); await p.waitForTimeout(1500);
console.log("Z after", await p.evaluate(() => document.querySelectorAll(".jr .done").length));
await p.screenshot({ path: "s/new.png" }); await b.close();
