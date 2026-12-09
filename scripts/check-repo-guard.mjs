#!/usr/bin/env node
// Spec D9: the design-taste-frontend skill is never committed. Only its generated runtime files may
// live in web/public/assets/. Checks every file git would commit (tracked + untracked, not ignored).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, sep } from "node:path";

const SKILL = join(homedir(), ".claude", "skills", "design-taste-frontend");
const ASSETS = "web/public/assets/";
const RUNTIME = /\.(css|js|json|svg|png|jpe?g|webp|avif|gif|ico|woff2?|ttf|otf|mp4|webm)$/i;
const DOCTRINE = new Set(["references", "scripts", "library"]);
const MIN_BYTES = 64; // tiny files (empty .gitkeep, one-liners) are not evidence of a copy

const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const skillFiles = new Map();
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.isFile() && statSync(p).size >= MIN_BYTES) skillFiles.set(sha(p), relative(SKILL, p).split(sep).join("/"));
  }
}
if (existsSync(SKILL)) walk(SKILL);
else console.log(`note: ${SKILL} not found, byte-identity check skipped`);

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
const problems = [];
let checked = 0;
for (const f of files) {
  if (!existsSync(f) || !statSync(f).isFile()) continue;
  checked++;
  const lower = f.toLowerCase();
  if (lower === "skill.md" || lower.endsWith("/skill.md")) problems.push(`${f}: a SKILL.md`);
  if (lower.includes("design-taste-frontend")) problems.push(`${f}: path names design-taste-frontend`);
  if (f.startsWith(ASSETS)) {
    const segs = f.slice(ASSETS.length).split("/");
    if (segs.some((s) => DOCTRINE.has(s))) problems.push(`${f}: a references/, scripts/ or library/ folder`);
    if (!RUNTIME.test(f)) problems.push(`${f}: not a runtime asset (css, js, json, images, fonts, media only)`);
  } else if (statSync(f).size >= MIN_BYTES) {
    const hit = skillFiles.get(sha(f));
    if (hit) problems.push(`${f}: byte-identical to the skill's ${hit}, outside ${ASSETS}`);
  }
}
if (problems.length) {
  for (const p of problems) console.error(`REPO GUARD: ${p}`);
  console.error(`REPO GUARD: FAIL (${problems.length})`);
  process.exit(1);
}
console.log(`REPO GUARD: PASS (${checked} files checked)`);
