import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadDisplay } from "@remotion/google-fonts/FunnelDisplay";
import { loadFont as loadText } from "@remotion/google-fonts/FunnelSans";
import { loadFont as loadMono } from "@remotion/google-fonts/DMMono";
import { staticFile } from "remotion";
import { C } from "./theme";
import { META } from "./sceneMeta";

const display = loadDisplay().fontFamily;
const text = loadText().fontFamily;
const mono = loadMono().fontFamily;

export type SceneProps = { id: string; seconds: number; narration: string; footage?: string };

/** Caption: one chunk of the narration, current word highlighted (storyboard shows word 3 as the style sample). */
export const Caption: React.FC<{ words: string[]; active: number }> = ({ words, active }) => (
  <div
    style={{
      position: "absolute",
      left: 160,
      right: 160,
      bottom: 70,
      padding: "26px 40px",
      background: "rgba(12,10,8,0.82)",
      border: `1px solid rgba(201,164,90,0.35)`,
      fontFamily: text,
      fontSize: 50,
      lineHeight: 1.25,
      color: C.ink,
      textAlign: "center",
    }}
  >
    {words.map((w, i) => (
      <span key={i} style={{ color: i === active ? C.accent : C.ink, fontWeight: i === active ? 600 : 400 }}>
        {w}{" "}
      </span>
    ))}
  </div>
);

export const SceneCard: React.FC<SceneProps> = ({ id, seconds, narration }) => {
  const meta = META[id];
  const sentence = narration.split(/(?<=[.:?])\s+/)[0];
  const words = sentence.split(/\s+/);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: text, color: C.ink }}>
      <div style={{ position: "absolute", top: 48, left: 80, display: "flex", gap: 20, alignItems: "baseline" }}>
        <span style={{ fontFamily: mono, fontSize: 28, color: C.accent }}>{id}</span>
        <span style={{ fontFamily: display, fontSize: 44, letterSpacing: "-0.03em" }}>{meta.title}</span>
      </div>
      <div style={{ position: "absolute", top: 56, right: 80, fontFamily: mono, fontSize: 26, color: C.muted }}>{seconds} s</div>
      <div
        style={{
          position: "absolute",
          top: 140,
          left: 80,
          right: 80,
          height: 640,
          background: C.surface,
          border: `2px dashed ${C.muted}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 18,
          textAlign: "center",
          padding: 60,
        }}
      >
        <div style={{ fontFamily: mono, fontSize: 24, color: C.muted, letterSpacing: "0.08em" }}>FOOTAGE SLOT (storyboard: empty by design)</div>
        <div style={{ fontFamily: text, fontSize: 38, color: C.ink, maxWidth: 1500 }}>{meta.slot}</div>
        {meta.chip ? (
          <div
            style={{
              marginTop: 14,
              fontFamily: mono,
              fontSize: 28,
              background: C.accent,
              color: C.accentInk,
              padding: "10px 22px",
            }}
          >
            on-screen label: {meta.chip}
          </div>
        ) : null}
      </div>
      <Caption words={words} active={2} />
    </AbsoluteFill>
  );
};

export const TitleCard: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg, color: C.ink, justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 28 }}>
    <div style={{ fontFamily: mono, fontSize: 28, color: C.accent, letterSpacing: "0.12em" }}>AEVUM BUILDER CHALLENGE #1 · PAYROLL AND VESTING</div>
    <div style={{ fontFamily: display, fontSize: 150, letterSpacing: "-0.04em" }}>TwoWeeks</div>
    <div style={{ fontFamily: text, fontSize: 56, color: C.ink, textAlign: "center", maxWidth: 1400 }}>Notice pay that no one can take back</div>
    <div style={{ fontFamily: mono, fontSize: 26, color: C.muted }}>per-second tUSD8 salary streams · Aevum testnet (44005)</div>
  </AbsoluteFill>
);

export const OutroCard: React.FC<{ qr?: string }> = ({ qr }) => (
  <AbsoluteFill style={{ background: C.bg, color: C.ink, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 120 }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      <div style={{ fontFamily: display, fontSize: 110, letterSpacing: "-0.04em" }}>TwoWeeks</div>
      <div style={{ fontFamily: text, fontSize: 40, color: C.ink }}>Payroll and Vesting · Aevum testnet (44005)</div>
      <div style={{ fontFamily: mono, fontSize: 36, color: C.accent }}>github.com/Dotman-Bei/twoweeks</div>
      <div style={{ fontFamily: mono, fontSize: 36, color: C.accent }}>twoweeks-rust.vercel.app</div>
      <div style={{ fontFamily: mono, fontSize: 24, color: C.muted }}>Test tokens only · built on the Aevum starter kit (MIT)</div>
    </div>
    <div style={{ width: 360, height: 360, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {<img src={qr ?? staticFile("qr-repo.png")} style={{ width: 330, height: 330 }} />}
    </div>
  </AbsoluteFill>
);
