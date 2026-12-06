import { chromium } from "playwright";
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }), p = await c.newPage(), net = [];
p.on("response", (r) => { const u = r.url(); if (/emrld|stay22|travelpayouts|tp\.media|tpk|tpm/.test(u)) net.push(r.status() + " " + u.slice(0, 140)); });
await p.goto("https://go.hania360.com/"); await p.waitForTimeout(4000);
await p.evaluate(() => { const x = [...document.querySelectorAll('[data-act=wdest]')].find((b) => b.textContent.includes("בודפשט")); x && x.click(); }); await p.waitForTimeout(1500);
await p.evaluate(() => document.querySelector('.jr [data-go=plan]').click()); await p.waitForTimeout(5000);
const links = await p.evaluate(() => [...document.querySelectorAll("a[data-partner]")].map((a) => a.dataset.partner + " " + a.href.slice(0, 160)));
console.log("Z links", JSON.stringify(links));
// what happens on a click: catch the popup url
for (const k of ["booking", "tiqets", "esim", "gyg"]) {
  const a = await p.$("a[data-partner=" + k + "]"); if (!a) { console.log("Z none", k); continue; }
  const [pop] = await Promise.all([c.waitForEvent("page", { timeout: 8000 }).catch(() => null), a.click({ force: true }).catch(() => null)]);
  if (pop) { await pop.waitForTimeout(4000); console.log("Z click", k, pop.url().slice(0, 220)); await pop.close(); } else console.log("Z click", k, "no popup");
}
console.log("Z net", JSON.stringify(net.slice(0, 15))); await b.close();
