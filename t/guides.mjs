import { chromium } from "playwright";
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }), p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message.slice(0, 150)));
for (const [n, u] of [["home", "/"], ["guides", "/guides"], ["pass", "/guides/kids-passport-before-flight"], ["hol", "/guides/jewish-holidays-5787-dates"], ["flight", "/guides/flight-cancellation-compensation-israel"]]) {
  const r = await p.goto("https://hania360.com" + u + "?v=" + Date.now()); await p.waitForTimeout(1500);
  const info = await p.evaluate(() => ({ words: document.body.innerText.split(/\s+/).length, robots: document.querySelector('meta[name=robots]')?.content || "", wide: [...document.querySelectorAll("table")].map(t => t.scrollWidth > innerWidth) }));
  console.log("Z", n, r.status(), JSON.stringify(info));
  await p.screenshot({ path: "s/" + n + ".png", fullPage: n !== "home" });
}
const h = await (await fetch("https://hania360.com/guides/hapoel-tel-aviv-top-before-break", { redirect: "manual" })); console.log("Z hapoel", h.status, h.headers.get("location"));
const sm = await (await fetch("https://hania360.com/sitemap.xml")).text(); console.log("Z sitemap", (sm.match(/<url>/g) || []).length, sm.match(/kids-passport[^<]*<\/loc><lastmod>[^<]*/)?.[0]);
console.log("Z E", JSON.stringify(errs)); await b.close();
