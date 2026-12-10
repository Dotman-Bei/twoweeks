import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import timeline from "../.cache/timeline.json";
import { C } from "./theme";
import { TitleCard, OutroCard } from "./Scene";
import { loadFont as loadText } from "@remotion/google-fonts/FunnelSans";
import { loadFont as loadMono } from "@remotion/google-fonts/DMMono";

const text = loadText().fontFamily;
const mono = loadMono().fontFamily;

type Word = { text: string; start: number; end: number };
type Page = { start: number; end: number; words: Word[] };
type Seg = { clip: string; from: number; to: number; chip?: string };
type SceneT = { id: string; start: number; dur: number; audio: string; segs: Seg[]; pages: Page[]; chip?: string };

const CHIPS: Record<string, string> = {
  recorded: "Recorded run · Aevum testnet (44005)",
  fork: "Local fork run · sped up 1.8×",
  belowg: "0x2111fd34 = BelowGuarantee(uint256), from the contract source",
};

const Chip: React.FC<{ label: string; bottom?: number; top?: number }> = ({ label, bottom, top }) => (
  <div
    style={{
      position: "absolute", left: 80, ...(top !== undefined ? { top } : { bottom }), fontFamily: mono, fontSize: 28, letterSpacing: "0.01em",
      background: C.accent, color: C.accentInk, padding: "10px 20px",
    }}
  >
    {label}
  </div>
);

/** Word-timed captions: one phrase at a time, the spoken word in gold. */
const Captions: React.FC<{ pages: Page[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const page = pages.find((p) => t >= p.start && t < p.end);
  if (!page) return null;
  return (
    <div
      style={{
        position: "absolute", left: 150, right: 150, bottom: 44, padding: "18px 34px",
        background: "rgba(12,10,8,0.86)", border: "1px solid rgba(201,164,90,0.4)",
        fontFamily: text, fontSize: 46, lineHeight: 1.22, color: C.ink, textAlign: "center",
      }}
    >
      {page.words.map((w, i) => {
        const on = t >= w.start && t < w.end + 0.04;
        return (
          <span key={i} style={{ color: on ? C.accent : C.ink, fontWeight: on ? 600 : 400 }}>{w.text}{" "}</span>
        );
      })}
    </div>
  );
};

const SceneView: React.FC<{ s: SceneT }> = ({ s }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {s.segs.map((g, i) => (
        <Sequence key={i} from={Math.round(g.from * fps)} durationInFrames={Math.max(1, Math.round((g.to - g.from) * fps))}>
          <AbsoluteFill>
            <Video src={staticFile(`clips/${g.clip}.mp4`)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            {g.chip ? <Chip label={CHIPS[g.chip]} bottom={190} /> : null}
          </AbsoluteFill>
        </Sequence>
      ))}
      {s.id === "S10" ? <OutroCard /> : null}
      {s.chip ? (s.chip === "fork" ? <Chip label={CHIPS[s.chip]} top={4} /> : <Chip label={CHIPS[s.chip]} bottom={190} />) : null}
      <Audio src={staticFile(s.audio)} />
      <Captions pages={s.pages} />
    </AbsoluteFill>
  );
};

export const Final: React.FC = () => {
  const { fps } = timeline;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Sequence from={0} durationInFrames={Math.round(timeline.title * fps)}>
        <TitleCard />
      </Sequence>
      {(timeline.scenes as SceneT[]).map((s) => (
        <Sequence key={s.id} from={Math.round(s.start * fps)} durationInFrames={Math.round(s.dur * fps)}>
          <SceneView s={s} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
