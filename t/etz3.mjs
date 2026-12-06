import { chromium } from "playwright";
const b = await chromium.launch(), errs = [], U = "https://bayit.hania360.com/etz/?v=" + Date.now();
const mk = async () => { const c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }); await c.addInitScript(() => { navigator.share = undefined; window.open = (u) => { window.__wa = u; }; }); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.accept()); return p; };
const add = async (p, first, last, sex, born) => { await p.fill("#pfirst", first); await p.fill("#plast", last); await p.evaluate((s) => document.querySelector('#psex [data-v=' + s + ']').click(), sex); await p.fill("#pborn", born); await p.evaluate(() => document.getElementById("psave").click()); await p.waitForTimeout(900); };
try {
  const A = await mk(); await A.goto(U); await A.waitForTimeout(1500);
  await A.click("#start"); await A.waitForTimeout(400); await add(A, "ליאור", "חניה", "m", "1985-11-25");
  await A.evaluate(() => [...document.querySelectorAll(".node.ghost")].find((x) => x.textContent.includes("אבא")).click()); await A.waitForTimeout(400); await add(A, "חנן", "חניה", "m", "1947-11-08");
  await A.click("#bshare"); await A.waitForTimeout(3500);
  const wa = await A.evaluate(() => window.__wa || ""); const link = decodeURIComponent(wa).match(/https:\/\/bayit\.hania360\.com\/etz\/#t=\S+/); console.log("Z L", link ? link[0].slice(0, 60) + "…" : "NO LINK " + wa.slice(0, 80));
  const B = await mk(); await B.goto(link[0]); await B.waitForTimeout(5000); await B.screenshot({ path: "s/B-open.png" });
  console.log("Z B", await B.evaluate(() => document.getElementById("sub").textContent + " | " + [...document.querySelectorAll(".node:not(.ghost) b")].map((x) => x.textContent).join(",")));
  await B.evaluate(() => { const l = [...document.querySelectorAll(".sheet li")]; if (l[0]) l[0].click(); }); await B.waitForTimeout(800);
  await B.evaluate(() => [...document.querySelectorAll(".node.ghost")].find((x) => /זוג/.test(x.textContent)).click()); await B.waitForTimeout(400); await add(B, "אלינוי", "חניה", "f", "1992-01-26");
  await B.waitForTimeout(4000);
  await A.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await A.waitForTimeout(5000); await A.screenshot({ path: "s/A-after.png" });
  console.log("Z A", await A.evaluate(() => document.getElementById("sub").textContent + " | " + [...document.querySelectorAll(".node:not(.ghost) b")].map((x) => x.textContent).join(",")));
} catch (e) { errs.push("STEP " + e.message.slice(0, 200)); }
console.log("Z E", JSON.stringify(errs)); await b.close();
