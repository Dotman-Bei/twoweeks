import { chromium } from "playwright";
const b = await chromium.launch({ headless: true });
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: "dark" });
const p = await ctx.newPage();
const tx = { s4: "0x49cde624c4638878a703e29d8e21cb6fb7d1827e06dfaba8069b647f0858c884", s5: "0x8a9177718c2d2df7dbe5e099108a254514a3936d358d56d6551e20705284bfe7", s7: "0x28bb488e54f90df2da96d1e5150b5d65c146868cd39e5b97094b2eacc4eb8df3" };
for (const [k, h] of Object.entries(tx)) {
  await p.goto("https://explorer-test.qday.info/tx/" + h, { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => /Status/.test(document.body.innerText) && /Block/.test(document.body.innerText), null, { timeout: 45000 });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `tmp/ex-${k}.png` });
  console.log(k, (await p.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(0, 600));
}
await p.goto("https://github.com/Dotman-Bei/twoweeks/blob/e8d7944dfc0fabe5efcdac418aa9820f4e645241/contracts/src/TwoWeeks.sol#L66", { waitUntil: "networkidle" });
await p.waitForTimeout(2000);
await p.screenshot({ path: "tmp/gh-l66.png" });
await b.close();
