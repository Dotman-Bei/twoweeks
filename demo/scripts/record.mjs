// Browser scenes: Playwright page.screencast -> JPEG frames -> ffmpeg (constant 30 fps, H.264). Headless, fresh
// temp profile, no extensions: the user's Chrome and wallet are never involved. Usage: node scripts/record.mjs S1 S4a ...
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const APP = "https://twoweeks-rust.vercel.app";
const EXPL = "https://explorer-test.qday.info/tx/";
const TX = {
  belowGuarantee: "0x49cde624c4638878a703e29d8e21cb6fb7d1827e06dfaba8069b647f0858c884",
  notEmployer: "0x8a9177718c2d2df7dbe5e099108a254514a3936d358d56d6551e20705284bfe7",
  advance: "0x28bb488e54f90df2da96d1e5150b5d65c146868cd39e5b97094b2eacc4eb8df3",
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const txt = (p) => p.evaluate(() => document.body.innerText);

async function scrollTo(p, y, ms) {
  await p.evaluate(([y, ms]) => new Promise((res) => {
    const y0 = scrollY, t0 = performance.now();
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const step = (now) => { const t = Math.min(1, (now - t0) / ms); scrollTo(0, y0 + (y - y0) * ease(t)); t < 1 ? requestAnimationFrame(step) : res(); };
    requestAnimationFrame(step);
  }), [y, ms]);
}
const elTop = (p, sel) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);

async function appReady(p, url) {
  await p.goto(url, { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => /\b23 events\b/.test(document.body.innerText) && /3 streams/.test(document.body.innerText), null, { timeout: 90000 });
  await sleep(10000); // gate: events stays at 23 for 10 s, no duplicate rows
  const t = await txt(p);
  if (!/\b23 events\b/.test(t)) throw new Error("gate: events changed from 23 within 10 s");
}
async function explorerReady(p, hash, want) {
  await p.goto(EXPL + hash, { waitUntil: "domcontentloaded" });
  await p.waitForFunction((w) => { const t = document.body.innerText; return t.includes("Block confirmations") && w.every((x) => t.includes(x)); }, want, { timeout: 90000 });
  await p.waitForFunction(() => !document.querySelector('[class*="skeleton" i]'), null, { timeout: 30000 }).catch(() => {});
  await sleep(1500);
}

const SCENES = {
  S1: { sec: 16, setup: async (p) => { await p.goto(APP + "/", { waitUntil: "networkidle" }); await sleep(1500); },
    run: async (p) => { await sleep(2500); await scrollTo(p, 520, 9000); await sleep(1500); },
    gate: async (p) => /Salary streams with escrowed notice pay/.test(await txt(p)) || /Salary streams/.test(await p.evaluate(() => document.title + document.body.innerText)) },
  S2: { sec: 22, setup: async (p) => { await p.goto(APP + "/", { waitUntil: "networkidle" }); await p.evaluate(() => scrollTo(0, document.getElementById("how").offsetTop - 40)); await sleep(1200); },
    run: async (p) => { await sleep(2500); await scrollTo(p, await elTop(p, "#how") + 760, 8000); await sleep(1500); await scrollTo(p, await elTop(p, "#guarantee") - 40, 5000); await sleep(1500); },
    gate: async (p) => /Hire/.test(await txt(p)) },
  S3: { sec: 19, setup: (p) => appReady(p, APP + "/app?stream=1"),
    run: async (p) => { await scrollTo(p, await elTop(p, "#worker") - 20, 1500); await sleep(5500); await scrollTo(p, await elTop(p, "#owner") - 20, 2500); await sleep(7500); },
    gate: async (p) => { const t = await txt(p); return /\b23 events\b/.test(t) && /3 streams/.test(t) && /3 of 3/.test(t) && /Frozen/.test(t); } },
  S4a: { sec: 8, setup: async (p) => { await p.goto("https://github.com/Dotman-Bei/twoweeks#proof-transactions-from-the-scripted-run", { waitUntil: "networkidle" });
      await p.evaluate(() => { document.querySelector('a[href*="0x49cde624"]').closest("tr").scrollIntoView({ block: "center" }); }); await sleep(1200); },
    run: async (p) => { await sleep(1500);
      await p.evaluate(() => { const tr = document.querySelector('a[href*="0x49cde624"]').closest("tr"); tr.style.outline = "3px solid #c9a45a"; tr.style.outlineOffset = "-3px"; tr.style.background = "rgba(201,164,90,0.18)"; });
      await sleep(5500); },
    gate: async (p) => /Failed\s*BelowGuarantee/.test(await txt(p)) },
  S4b: { sec: 14, setup: (p) => explorerReady(p, TX.belowGuarantee, ["Failed"]),
    run: async (p) => { await sleep(3000); await scrollTo(p, 150, 2500); await sleep(7000); },
    gate: async (p) => { const t = await txt(p); return /Failed/.test(t) && /reclaim/.test(t) && /2111fd34/.test(t); } },
  S4c: { sec: 8, setup: async (p) => { await p.goto("https://github.com/Dotman-Bei/twoweeks/blob/e8d7944dfc0fabe5efcdac418aa9820f4e645241/contracts/src/TwoWeeks.sol#L66", { waitUntil: "networkidle" }); await sleep(1500); },
    run: async (p) => { await sleep(6000); },
    gate: async (p) => /error BelowGuarantee\(uint256 reclaimable\);/.test(await txt(p)) },
  S5a: { sec: 10, setup: (p) => explorerReady(p, TX.notEmployer, ["Failed", "NotEmployer"]),
    run: async (p) => { await sleep(3000); await scrollTo(p, 120, 2000); await sleep(4000); },
    gate: async (p) => { const t = await txt(p); return /Failed/.test(t) && /NotEmployer\(\)/.test(t) && /reclaim/.test(t); } },
  S5b: { sec: 14, setup: (p) => appReady(p, APP + "/app"),
    run: async (p) => { await p.screencast.showActions().catch(() => {}); await scrollTo(p, await elTop(p, "#console") - 20, 1500); await sleep(2500);
      await p.getByRole("button", { name: /payroll redirect/i }).click(); await sleep(1800);
      await p.getByRole("button", { name: /^Simulate the instruction/i }).click(); await p.waitForFunction(() => /Would be refused/.test(document.body.innerText), null, { timeout: 30000 }); await sleep(5000); },
    gate: async (p) => { const t = await txt(p); return /Would be refused: only the owner can move/.test(t) && /\b23 events\b/.test(t); } },
  S6: { sec: 19, setup: (p) => appReady(p, APP + "/app"),
    run: async (p) => { await p.screencast.showActions().catch(() => {}); await scrollTo(p, await elTop(p, "#feed") - 20, 1800); await sleep(3000);
      await p.locator("#feed button", { hasText: /^Refusals/ }).click(); await sleep(7500); await scrollTo(p, (await elTop(p, "#feed")) + 300, 3000); await sleep(3000); },
    gate: async (p) => { const t = await txt(p); return /Refusals 4/.test(t) && /\b23 events\b|All 23/.test(t); } },
  S7a: { sec: 10, setup: (p) => explorerReady(p, TX.advance, ["Success", "advance"]),
    run: async (p) => { await sleep(3500); await scrollTo(p, 200, 2500); await sleep(3000); },
    gate: async (p) => { const t = await txt(p); return /Success/.test(t) && /advance/.test(t); } },
  S7b: { sec: 12, setup: (p) => appReady(p, APP + "/app"),
    run: async (p) => { await p.screencast.showActions().catch(() => {}); await scrollTo(p, await elTop(p, "#pool") - 20, 1800); await sleep(4000);
      await scrollTo(p, await elTop(p, "#feed") - 20, 2000); await p.locator("#feed button", { hasText: /^Pool/ }).click(); await sleep(3500); },
    gate: async (p) => { const t = await txt(p); return /1%/.test(t) && /Pool 3/.test(t); } },
  S9: { sec: 17, setup: async (p) => { await p.goto("https://github.com/Dotman-Bei/twoweeks#how-it-works", { waitUntil: "networkidle" }); await p.addStyleTag({ content: "article.markdown-body{zoom:1.3}" }); await sleep(1500);
      await p.evaluate(() => document.getElementById("user-content-how-it-works").scrollIntoView({ block: "start" })); await sleep(1000); },
    run: async (p) => { await sleep(4500); // flowchart
      await p.evaluate(() => document.getElementById("user-content-contract-addresses").scrollIntoView({ behavior: "smooth", block: "start" })); await sleep(5500); // addresses + deploy commit
      await p.evaluate(() => document.getElementById("user-content-proof-transactions-from-the-scripted-run").scrollIntoView({ behavior: "smooth", block: "start" })); await sleep(5500); },
    gate: async (p) => { const t = await txt(p); return /Proof transactions/.test(t) && /Failed/.test(t); } },
};

async function recordScene(browser, id) {
  const sc = SCENES[id];
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: "dark", locale: "en-US", timezoneId: "Africa/Lagos" });
  const p = await ctx.newPage();
  await sc.setup(p);
  const out = `captures/${id}.mp4`;
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-use_wallclock_as_timestamps", "1", "-f", "image2pipe", "-c:v", "mjpeg", "-i", "-",
    "-vf", `scale=1920:1080,fps=30,tpad=stop_mode=clone:stop_duration=6`, "-t", String(sc.sec), "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", out], { stdio: ["pipe", "inherit", "inherit"] });
  ff.stdin.on("error", () => {});
  let frames = 0;
  const t0 = Date.now();
  const d = await p.screencast.start({ size: { width: 1920, height: 1080 }, quality: 95, onFrame: ({ data }) => { frames++; ff.stdin.write(data); } });
  await p.evaluate(() => scrollBy(0, 1)).catch(() => {}); await p.evaluate(() => scrollBy(0, -1)).catch(() => {}); // force a first paint
  await sc.run(p);
  const elapsed = (Date.now() - t0) / 1000;
  if (elapsed < sc.sec - 1) await sleep((sc.sec - 1 - elapsed) * 1000);
  const ok = await sc.gate(p);
  await p.screencast.stop();
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  await ctx.close();
  const res = { id, gate: ok, frames, seconds: sc.sec, recordedAt: new Date().toISOString() };
  writeFileSync(`captures/${id}.gate.json`, JSON.stringify(res));
  console.log(JSON.stringify(res));
  return ok;
}

mkdirSync("captures", { recursive: true });
const ids = process.argv.slice(2);
const browser = await chromium.launch({ headless: true });
let bad = 0;
for (const id of ids) { try { if (!(await recordScene(browser, id))) bad++; } catch (e) { bad++; console.log(JSON.stringify({ id, error: String(e).slice(0, 300) })); } }
await browser.close();
process.exit(bad ? 1 : 0);
