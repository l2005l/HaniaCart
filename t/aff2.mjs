import { chromium } from "playwright";
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }), p = await c.newPage();
await p.goto("https://go.hania360.com/d/?x=" + Date.now()); await p.waitForTimeout(2000);
console.log("Z dcolor", await p.evaluate(() => getComputedStyle(document.querySelector("a")).color));
await p.goto("https://go.hania360.com/"); await p.waitForTimeout(3500);
await p.evaluate(() => { const x = [...document.querySelectorAll('[data-act=wdest]')].find((b) => b.textContent.includes("בודפשט")); x && x.click(); }); await p.waitForTimeout(1500);
await p.evaluate(() => scrollTo(0, document.querySelector('[data-k=ready]').getBoundingClientRect().top + scrollY - 200)); await p.waitForTimeout(400); await p.screenshot({ path: "s/ready.png" });
await p.evaluate(() => document.querySelector('.jr [data-go=plan]').click()); await p.waitForTimeout(3000);
await p.evaluate(() => document.querySelector('.words').scrollIntoView({ block: "center" })); await p.waitForTimeout(400); await p.screenshot({ path: "s/words2.png" });
const links = await p.evaluate(() => [...document.querySelectorAll("a[data-partner]")].map((a) => a.dataset.partner + " " + a.href));
console.log("Z links", JSON.stringify(links));
for (const l of links.filter((x) => /tp\.media/.test(x))) { const u = l.split(" ")[1]; const q = await c.newPage(); await q.goto(u).catch(() => {}); await q.waitForTimeout(3500); console.log("Z lands", l.split(" ")[0], q.url().slice(0, 200)); await q.close(); }
await b.close();
