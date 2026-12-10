// Audio-first timeline: scene length = narration length + lead + tail. Clip cuts are anchored to narration words.
import { readFileSync, writeFileSync } from "node:fs";
const FPS = 30, TITLE = 3, LEAD = 0.45, TAIL = 0.65;
const script = JSON.parse(readFileSync(".cache/script.json", "utf8")).scenes;

// Segments per scene: clip name, and where the NEXT segment starts (anchor: start of the word `before`, or end of the word `after`).
const SEG = {
  S1: [{ clip: "S1" }], S2: [{ clip: "S2" }], S3: [{ clip: "S3" }],
  S4: [{ clip: "S4a", end: { after: "back." } }, { clip: "S4b", end: { before: "even" }, chip: "belowg" }, { clip: "S4c", chip: "belowg" }],
  S5: [{ clip: "S5a", end: { before: "Here" } }, { clip: "S5b" }],
  S6: [{ clip: "S6" }],
  S7: [{ clip: "S7a", end: { before: "The" } }, { clip: "S7b" }],
  S8: [{ clip: "S8" }], S9: [{ clip: "S9" }], S10: [],
};
const TAILS = { S5: 2.0 };
const CHIP = { S3: "recorded", S5: "recorded", S6: "recorded", S7: "recorded", S8: "fork" };

function words(raw) {
  // merge punctuation-only tokens into the previous word
  const out = [];
  for (const w of raw) {
    if (/^[.,:;?!]+$/.test(w.text) && out.length) { out[out.length - 1].text += w.text; out[out.length - 1].end = Math.max(out[out.length - 1].end, w.end); continue; }
    out.push({ text: w.text, start: w.start, end: w.end });
  }
  return out;
}
function pages(ws) {
  const ps = []; let cur = [];
  for (const w of ws) {
    cur.push(w);
    const hard = /[.?!:]$/.test(w.text), soft = /,$/.test(w.text) && cur.length >= 5;
    if (hard || soft || cur.length >= 10) { ps.push(cur); cur = []; }
  }
  if (cur.length) ps.push(cur);
  return ps;
}

let t = TITLE; const scenes = [];
for (const s of script) {
  const wj = JSON.parse(readFileSync(`audio/${s.id}.words.json`, "utf8"));
  const ws = words(wj.words);
  const dur = LEAD + wj.duration + (TAILS[s.id] ?? TAIL);
  const segs = []; let from = 0;
  const defs = SEG[s.id];
  defs.forEach((d, i) => {
    let to = dur;
    if (d.end) {
      const n = d.end.nth ?? 0; let k = -1, seen = 0;
      ws.forEach((w, idx) => { const m = d.end.after ? w.text === d.end.after : w.text === d.end.before; if (m && k < 0) { if (seen === n || d.end.after) k = idx; seen++; } });
      if (k < 0) throw new Error(`anchor not found ${s.id} ${JSON.stringify(d.end)}`);
      to = LEAD + (d.end.after ? ws[k].end + 0.25 : ws[k].start - 0.1);
    }
    segs.push({ clip: d.clip, from, to, chip: d.chip });
    from = to;
  });
  const ps = pages(ws).map((p, i, all) => ({
    start: LEAD + p[0].start - 0.05,
    end: i + 1 < all.length ? LEAD + all[i + 1][0].start - 0.05 : LEAD + p[p.length - 1].end + 0.5,
    words: p.map((w) => ({ text: w.text, start: LEAD + w.start, end: LEAD + w.end })),
  }));
  scenes.push({ id: s.id, start: t, dur, lead: LEAD, audio: `audio/${s.id}.wav`, segs, pages: ps, chip: CHIP[s.id] });
  t += dur;
}
const total = t;
writeFileSync(".cache/timeline.json", JSON.stringify({ fps: FPS, title: TITLE, total, totalFrames: Math.ceil(total * FPS), scenes }, null, 1));
console.log("total", total.toFixed(2), "s =", Math.floor(total / 60) + ":" + String(Math.round(total % 60)).padStart(2, "0"));
for (const s of scenes) console.log(s.id, "start", s.start.toFixed(1), "dur", s.dur.toFixed(1), s.segs.map((g) => `${g.clip}[${g.from.toFixed(1)}-${g.to.toFixed(1)}]`).join(" "));
