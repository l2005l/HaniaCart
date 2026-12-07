import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const issues = [];
async function run(name, setup) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "he-IL", timezoneId: "Asia/Jerusalem" }), p = await c.newPage();
  p.on("pageerror", (e) => issues.push(name + " PAGEERR " + e.message.slice(0, 160)));
  p.on("console", (m) => { if (m.type() === "error") issues.push(name + " CONSOLE " + m.text().slice(0, 140)); });
  p.on("response", (r) => { if (r.status() >= 400 && !/favicon|tiles|glyphs|stay22|fonts/.test(r.url())) issues.push(name + " HTTP" + r.status() + " " + r.url().slice(0, 100)); });
  await p.goto("https://go.hania360.com/?v=" + Date.now()); await p.waitForTimeout(2500);
  await p.evaluate(setup); await p.waitForTimeout(1200);
  for (const tab of ["family", "flight", "leave", "plan", "budget", "share"]) {
    await p.evaluate((t) => { S.tab = t; S.pday = -1; render(1); }, tab); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const out = { over: document.documentElement.scrollWidth > innerWidth + 2, small: 0, bad: [], img: 0, text: "" };
      document.querySelectorAll("button,a.btn,input,select").forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.height && r.height < 36 && getComputedStyle(e).visibility !== "hidden" && !e.closest("[hidden]")) out.small++; });
      const t = document.querySelector("main").innerText; out.text = t.length;
      (t.match(/undefined|NaN|\[object|null\b/g) || []).forEach((x) => out.bad.push(x));
      document.querySelectorAll("img").forEach((i) => { if (i.complete && !i.naturalWidth) out.img++; });
      return out;
    });
    if (r.over) issues.push(name + "/" + tab + " OVERFLOW-X");
    if (r.bad.length) issues.push(name + "/" + tab + " BADTEXT " + r.bad.join(","));
    if (r.img) issues.push(name + "/" + tab + " BROKENIMG " + r.img);
    if (r.small > 3) issues.push(name + "/" + tab + " SMALLTARGETS " + r.small);
    if (r.text < 80) issues.push(name + "/" + tab + " EMPTY " + r.text);
    if (["plan"].includes(tab)) await p.screenshot({ path: "s/" + name + "-" + tab + ".png" });
  }
  await c.close();
}
const fam = [{ n: "", a: 38 }, { n: "", a: 36 }, { n: "", a: 8 }, { n: "", a: 4 }];
await run("rome", () => { S.started = true; S.abroad = true; S.dest = "rome"; S.fam = JSON.parse(JSON.stringify([{ n: "", a: 38 }, { n: "", a: 36 }, { n: "", a: 8 }, { n: "", a: 4 }])); S.fDep = "10:00"; S.rDep = "18:30"; S.ticketNo = "W62328"; S.rNo = "W62329"; render(1); });
await run("deadsea", () => { S.started = true; S.abroad = false; S.dest = "deadsea"; S.date = "2027-07-08"; S.nights = 3; render(1); });
await run("telaviv", () => { S.started = true; S.abroad = false; S.dest = "telaviv"; S.date = "2027-04-20"; S.nights = 3; render(1); });
await run("golan", () => { S.started = true; S.abroad = false; S.dest = "golan"; S.date = "2026-12-24"; S.nights = 3; render(1); });
console.log("Z ISSUES " + issues.length); issues.forEach((i) => console.log("Z " + i));
await b.close();
