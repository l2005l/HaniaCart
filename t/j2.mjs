import { chromium } from "playwright";
import fs from "fs";
const b = await chromium.launch(), errs = [];
const c = await b.newContext({ viewport: { width: 400, height: 860 }, locale: "he-IL" }), E = await c.newPage(); E.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
await E.goto("https://bayit.hania360.com/etz/?v=" + Date.now()); await E.waitForTimeout(1500); await E.click("#tryDemo"); await E.waitForTimeout(1500);
await E.evaluate(() => document.querySelector('.tabs [data-v=trip]').click());
for (const [n, w] of [["t1", 9000], ["t2", 4500], ["t3", 5000]]) { await E.waitForTimeout(w); const d = await E.evaluate(() => document.getElementById("tc").toDataURL("image/jpeg", 0.8)); fs.writeFileSync("s/" + n + ".jpg", Buffer.from(d.split(",")[1], "base64")); }
console.log("Z T", await E.evaluate(() => document.getElementById("tlead").textContent + " | " + document.getElementById("tplaces").innerText.replace(/\s+/g, " ").slice(0, 300)));
console.log("Z E", JSON.stringify(errs)); await b.close();
