// Normalises every captured clip for Remotion: constant 30 fps, 1920x1080, last frame held for 8 s so a segment never runs dry.
// Reads demo/captures/*.mp4 (git-ignored), writes demo/public/clips/*.mp4 (git-ignored). The only edits are trim, speed-up (S5b, S8) and padding.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";

const PLAN = {
  S1: {}, S2: {}, S3: {}, S4a: {}, S4b: {}, S4c: {}, S5a: {}, S6: {}, S7a: {}, S7b: {}, S9: {},
  S5b: { ss: 1.2, speed: 1.8 },                 // console demo, skipping the scroll-in and playing the click-through faster
  S8: { src: "S8-raw", ss: 3.4, t: 37.5, speed: 1.8, fit: true }, // terminal: the real fork run, sped up 1.8x (labelled on screen)
};
mkdirSync("public/clips", { recursive: true });
const only = process.argv.slice(2);
for (const [name, o] of Object.entries(PLAN)) {
  if (only.length && !only.includes(name)) continue;
  const vf = [];
  if (o.speed) vf.push(`setpts=PTS/${o.speed}`);
  vf.push("fps=30");
  if (o.fit) vf.push("scale=1384:800:flags=lanczos", "pad=1920:1080:268:62:color=black");
  else vf.push("scale=1920:1080");
  vf.push("tpad=stop_mode=clone:stop_duration=8", "format=yuv420p");
  const args = ["-y", "-loglevel", "error", ...(o.ss ? ["-ss", String(o.ss)] : []), ...(o.t ? ["-t", String(o.t)] : []), "-i", `captures/${o.src ?? name}.mp4`, "-vf", vf.join(","), "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "16", `public/clips/${name}.mp4`];
  const r = spawnSync("ffmpeg", args, { stdio: "inherit" });
  if (r.status) throw new Error("ffmpeg failed for " + name);
  console.log("clip", name);
}
for (let i = 1; i <= 10; i++) copyFileSync(`audio/S${i}.wav`, `public/audio/S${i}.wav`);
