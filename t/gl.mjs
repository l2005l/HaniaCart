import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }), c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }), p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message.slice(0, 150)));
await p.goto("https://go.hania360.com/?v=" + Date.now()); await p.waitForTimeout(3000);
await p.evaluate(() => { const x = [...document.querySelectorAll('[data-act=wdest]')].find((b) => b.textContent.includes("רומא")); x && x.click(); }); await p.waitForTimeout(1500);
await p.evaluate(() => { S.fDep = "10:00"; S.ticketNo = "W62328"; S.rDep = "18:30"; S.rNo = "W62329"; S.rAir = "W6"; render(1); }); await p.waitForTimeout(800);
// door-to-door glide on plan step
await p.evaluate(() => { S.tab = 'plan'; S.pday = -1; render(1); }); await p.waitForTimeout(3200);
await p.screenshot({ path: "s/d1.png" });
await p.evaluate(() => { S.tab = 'flight'; render(1); }); await p.waitForTimeout(800);
await p.evaluate(() => openJourney('flight')); await p.waitForTimeout(9000);
await p.screenshot({ path: "s/f1.png" });
await p.evaluate(() => { const bb = document.querySelector('.jy-play'); bb && bb.click(); }); await p.waitForTimeout(3000);
await p.screenshot({ path: "s/f2.png" });
await p.evaluate(() => { const r = document.querySelector('.jy-ctl input'); r.value = 999; r.dispatchEvent(new Event('input')); document.querySelector('.jy-play').click(); }); await p.waitForTimeout(2500);
await p.screenshot({ path: "s/f3.png" });
await p.evaluate(() => { const x = document.querySelector('[data-a="ret"]'); x && x.click(); }); await p.waitForTimeout(6000);
await p.screenshot({ path: "s/f4.png" });
console.log("Z E", JSON.stringify(errs)); await b.close();
