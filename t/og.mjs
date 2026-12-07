import { chromium } from "playwright";
import fs from "fs";
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1200, height: 630 } })).newPage();
await p.setContent(fs.readFileSync("t/og.html", "utf8")); await p.waitForTimeout(2500);
await p.screenshot({ path: "s/og.png" }); console.log("Z ok"); await b.close();
