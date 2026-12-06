import { chromium } from "playwright";
import fs from "fs";
const html = fs.readFileSync("h/extras/etz.html", "utf8").replace("/*MP4FIX*/", fs.readFileSync("h/chaim/mp4fix.js", "utf8"));
const b = await chromium.launch();
for (const [n, vp] of [["m", { width: 400, height: 860 }], ["d", { width: 1300, height: 860 }]]) {
  const ctx = await b.newContext({ viewport: vp, locale: "he-IL", timezoneId: "Asia/Jerusalem" }), pg = await ctx.newPage(), errs = [];
  pg.on("pageerror", (e) => errs.push(e.message)); pg.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 150)));
  await pg.route("https://bayit.hania360.com/etz/", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
  await pg.goto("https://bayit.hania360.com/etz/"); await pg.waitForTimeout(1500); await pg.screenshot({ path: "s/" + n + "-0hello.png" });
  try {
    await pg.click("#tryDemo"); await pg.waitForTimeout(3500); await pg.screenshot({ path: "s/" + n + "-1tree.png" });
    await pg.evaluate(() => [...document.querySelectorAll(".node")].find((x) => x.textContent.includes("דוד")).click()); await pg.waitForTimeout(800); await pg.screenshot({ path: "s/" + n + "-2sheet.png" });
    await pg.evaluate(() => [...document.querySelectorAll(".sheet button")].find((x) => x.textContent.includes("העץ של")).click()); await pg.waitForTimeout(2200); await pg.screenshot({ path: "s/" + n + "-3refocus.png" });
    await pg.evaluate(() => document.querySelector('.tabs [data-v=dates]').click()); await pg.waitForTimeout(800); await pg.screenshot({ path: "s/" + n + "-4dates.png" });
    await pg.evaluate(() => document.querySelector('.tabs [data-v=nums]').click()); await pg.waitForTimeout(1600); await pg.screenshot({ path: "s/" + n + "-5nums.png" });
    await pg.evaluate(() => document.querySelector('.tabs [data-v=film]').click()); await pg.waitForTimeout(5500); await pg.screenshot({ path: "s/" + n + "-6film.png" });
    await pg.evaluate(() => document.querySelector('.tabs [data-v=tree]').click());
    await pg.evaluate(() => document.getElementById("demoGo").click()); await pg.waitForTimeout(600);
    await pg.fill("#pfirst", "ליאור"); await pg.fill("#plast", "חניה"); await pg.evaluate(() => document.querySelector('#psex [data-v=m]').click()); await pg.fill("#pborn", "1990-05-01");
    await pg.waitForTimeout(300); await pg.screenshot({ path: "s/" + n + "-7form.png" });
    await pg.evaluate(() => document.getElementById("psave").click()); await pg.waitForTimeout(2500); await pg.screenshot({ path: "s/" + n + "-8mine.png" });
    await pg.reload(); await pg.waitForTimeout(2500); await pg.screenshot({ path: "s/" + n + "-9reload.png" });
  } catch (e) { errs.push("STEP " + e.message.slice(0, 200)); }
  console.log("Z E", n, JSON.stringify(errs.slice(0, 8)));
  await ctx.close();
}
await b.close();
