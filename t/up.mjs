import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errs = [];
const page = async () => { const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL", timezoneId: "Asia/Jerusalem" }); const pg = await ctx.newPage(); pg.on("pageerror", (e) => errs.push(e.message.slice(0, 160))); return pg; };
const step = async (name, fn) => { try { await fn(); } catch (e) { errs.push(name + ": " + e.message.slice(0, 160)); } };
let pg = await page();
await step("sport", async () => {
  await pg.goto("https://sport.hania360.com/?v=" + Date.now() + "#world/tables/eng.1"); await pg.waitForTimeout(5000);
  await pg.evaluate(() => { const d = document.querySelector("dialog[open]"); d && d.close(); [...document.querySelectorAll("button")].filter((x) => x.textContent.trim() === "סיום").forEach((x) => x.click()); }); await pg.waitForTimeout(800);
  await pg.screenshot({ path: "s/sport-table.png" });
  await pg.goto("https://sport.hania360.com/#m/200401879213"); await pg.waitForTimeout(4000); await pg.screenshot({ path: "s/sport-match.png" });
  await pg.evaluate(() => { const x = { home: { name: "מכבי תל אביב", score: "2", color: "", id: 7855 }, away: { name: "הפועל באר שבע", score: "1" } }; document.querySelector("body"); }); });
pg = await page();
await step("sky", async () => {
  await pg.goto("https://sky.hania360.com/?v=" + Date.now()); await pg.waitForTimeout(9000); await pg.screenshot({ path: "s/sky-cards.png" });
  const t = await pg.evaluate(() => [...document.querySelectorAll(".card")].map((c) => c.innerText.replace(/\s+/g, " ")).join(" | ")); console.log("Z C", t.slice(0, 500));
  await pg.evaluate(() => [...document.querySelectorAll(".card")].find((c) => c.innerText.includes("בקרוב בשמיים")).click()); await pg.waitForTimeout(1200); await pg.screenshot({ path: "s/sky-events.png" });
  await pg.evaluate(() => [...document.querySelectorAll(".list button")].find((c) => c.innerText.includes("גמינידים")).click()); await pg.waitForTimeout(2500); await pg.screenshot({ path: "s/sky-geminids.png" });
});
pg = await page();
await step("globe", async () => {
  await pg.goto("https://globe.hania360.com/?v=" + Date.now()); await pg.waitForTimeout(4000);
  await pg.click("#dAni"); await pg.waitForTimeout(2500); await pg.screenshot({ path: "s/globe-animals.png" });
  await pg.evaluate(() => document.querySelector("#dAni").click()); await pg.evaluate(() => document.querySelector("#dAni").click());
});
console.log("Z E", JSON.stringify(errs));
await b.close();
