import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), errs = [];
for (const [n, vp, scheme] of [["m", { width: 400, height: 860 }, "light"], ["k", { width: 400, height: 860 }, "dark"]]) {
  const c = await b.newContext({ viewport: vp, locale: "he-IL", timezoneId: "Asia/Jerusalem", colorScheme: scheme }), p = await c.newPage();
  p.on("pageerror", (e) => errs.push(n + " " + e.message.slice(0, 160)));
  await p.goto("http://localhost:8080/index.html"); await p.waitForTimeout(9000); await p.screenshot({ path: "s/" + n + "-0welcome.png" });
  await p.evaluate(() => [...document.querySelectorAll('[data-act=wdest]')][2].click()); await p.waitForTimeout(2500); await p.screenshot({ path: "s/" + n + "-1family.png" });
  for (const t of ["flight", "plan", "share"]) { await p.evaluate((t) => document.querySelector('.jr [data-go=' + t + ']').click(), t); await p.waitForTimeout(2000); await p.screenshot({ path: "s/" + n + "-" + t + ".png" }); }
  await c.close();
}
console.log("Z E", JSON.stringify(errs)); await b.close();
