import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }), c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }), p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message.slice(0, 150)));
await p.goto("https://go.hania360.com/?v=" + Date.now()); await p.waitForTimeout(3000);
await p.evaluate(() => { const x = [...document.querySelectorAll('[data-act=wdest]')].find((b) => b.textContent.includes("רומא")); x && x.click(); }); await p.waitForTimeout(1500);
await p.evaluate(() => { S.fDep = "10:00"; S.ticketNo = "W62328"; S.rDep = "18:30"; S.rNo = "W62329"; S.rAir = "W6"; S.tab = 'flight'; render(1); }); await p.waitForTimeout(800);
await p.evaluate(() => openJourney('flight')); await p.waitForTimeout(7000);
const rd = () => p.evaluate(() => document.querySelector('[data-k="d"]')?.textContent);
for (const leg of ['flight', 'ret']) {
  if (leg === 'ret') { await p.evaluate(() => document.querySelector('[data-m="ret"]').click()); await p.waitForTimeout(3000); }
  console.log("Z", leg, "before:", await rd());
  await p.evaluate(() => document.querySelector('.jy-play').click()); await p.waitForTimeout(4000);
  console.log("Z", leg, "after4s:", await rd());
  await p.screenshot({ path: "s/r-" + leg + ".png" });
}
console.log("Z E", JSON.stringify(errs)); await b.close();
