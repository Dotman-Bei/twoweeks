import React from "react";
import { Composition } from "remotion";
import script from "../.cache/script.json";
import { FPS, W, H } from "./theme";
import { SceneCard, TitleCard, OutroCard } from "./Scene";
import { Final } from "./Final";
import timeline from "../.cache/timeline.json";

// Storyboard compositions: one per scene plus the title and outro cards. Rendered as stills only (npm run stills).
export const Root: React.FC = () => (
  <>
    <Composition id="Final" component={Final} durationInFrames={timeline.totalFrames} fps={FPS} width={W} height={H} />
    <Composition id="Title" component={TitleCard} durationInFrames={FPS * 3} fps={FPS} width={W} height={H} />
    <Composition id="Outro" component={OutroCard} durationInFrames={FPS * 14} fps={FPS} width={W} height={H} />
    {script.scenes.map((s) => (
      <Composition
        key={s.id}
        id={`Scene-${s.id}`}
        component={SceneCard}
        durationInFrames={Math.round(s.seconds * FPS)}
        fps={FPS}
        width={W}
        height={H}
        defaultProps={{ id: s.id, seconds: s.seconds, narration: s.text }}
      />
    ))}
  </>
);
