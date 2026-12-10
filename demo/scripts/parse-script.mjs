// Single source of truth: docs/demo/2026-12-10-demo-script.md. This extracts §3 seconds and §4 narration
// into demo/.cache/script.json for Remotion and the TTS step. Edit the markdown, never the JSON.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const md = readFileSync(resolve(here, "../../docs/demo/2026-12-10-demo-script.md"), "utf8");

const seconds = {};
for (const m of md.matchAll(/^\| (S\d+) \| (\d+) \|/gm)) seconds[m[1]] = Number(m[2]);

const sec4 = md.split(/^## 4 — Narration script$/m)[1].split(/^## 5 — /m)[0];
const scenes = [];
for (const m of sec4.matchAll(/^\*\*(S\d+)\*\* — (.+)\nwords: (\d+) · planned: (\d+)s/gm)) {
  const text = m[2].trim();
  const words = text.split(/\s+/).length;
  if (words !== Number(m[3])) console.warn(`word count mismatch ${m[1]}: header ${m[3]} actual ${words}`);
  scenes.push({ id: m[1], seconds: seconds[m[1]], text, words });
}
if (scenes.length !== 10) throw new Error(`expected 10 scenes, got ${scenes.length}`);
mkdirSync(resolve(here, "../.cache"), { recursive: true });
writeFileSync(resolve(here, "../.cache/script.json"), JSON.stringify({ scenes }, null, 2));
console.log(scenes.map((s) => `${s.id} ${s.seconds}s ${s.words}w`).join(" | "), "| total", scenes.reduce((a, s) => a + s.seconds, 0), "s");
