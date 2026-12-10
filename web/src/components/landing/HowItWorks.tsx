"use client";

import { useEffect, type CSSProperties } from "react";

/** The five steps as the diagram card draws them: one word each, the demo number under it. */
const DIAGRAM = JSON.stringify({
  layout: "free",
  motion: { pulse: "none" },
  alt: "A stream goes from hire to stream to notice to advance to settle.",
  nodes: [
    { id: "hire", label: "Hire", icon: "ui:user-plus", meta: "0.6 tUSD8 escrowed", at: [0.5, 0.1], atCompact: [0.5, 0.1] },
    { id: "stream", label: "Stream", icon: "ui:banknote", meta: "0.001 a second", at: [0.5, 0.3], atCompact: [0.5, 0.3] },
    { id: "notice", label: "Notice", icon: "ui:clock", meta: "5 minutes", at: [0.5, 0.5], atCompact: [0.5, 0.5] },
    { id: "advance", label: "Advance", icon: "ui:landmark", meta: "1% fee", at: [0.5, 0.7], atCompact: [0.5, 0.7] },
    { id: "settle", label: "Settle", icon: "ui:check", meta: "Pool repaid first", at: [0.5, 0.9], atCompact: [0.5, 0.9] },
  ],
  edges: [
    { from: "hire", to: "stream" },
    { from: "stream", to: "notice" },
    { from: "notice", to: "advance" },
    { from: "advance", to: "settle" },
  ],
});

/** The diagram kit is a plain module in /assets; it draws once React owns the markup, as the page's other kit scripts do. */
function useDiagrams() {
  useEffect(() => {
    const src = "/assets/diagrams/mount.js";
    if (document.querySelector(`script[src="${src}"]`)) return;
    const el = document.createElement("script");
    el.type = "module";
    el.src = src;
    document.head.append(el);
  }, []);
}

/** hire, stream, notice, advance, settle: one plain sentence each, and the diagram card that draws the same line. */
export function HowItWorks() {
  useDiagrams();
  return (
    <section
      className="section ground-surface"
      id="how"
      data-moment="iris-opens"
      data-moment-opts='{"from":"base"}'
      style={{ "--hm": 2 } as CSSProperties}
      aria-labelledby="how-h"
    >
      <div className="wrap grid grid--top">
        <div className="span-6">
          <div className="section-head">
            <h2 id="how-h">How a salary stream works</h2>
          </div>
          <ol className="rows hiw">
            <li>
              <span className="rows__name">Hire</span>
              <p>An AI agent hires within a budget, a pay cap and a minimum notice. Three refusals freeze it.</p>
            </li>
            <li>
              <span className="rows__name">Stream</span>
              <p>Pay reaches the worker every second, and they can withdraw at any time.</p>
            </li>
            <li>
              <span className="rows__name">Notice</span>
              <p>Firing only starts the notice period, and its pay is already escrowed.</p>
            </li>
            <li>
              <span className="rows__name">Advance</span>
              <p>The worker draws that notice pay at once from the pool, for a 1% fee.</p>
            </li>
            <li>
              <span className="rows__name">Settle</span>
              <p>The stream repays the pool first, so the pool carries no credit risk.</p>
            </li>
          </ol>
          <div className="btn-row hiw__action">
            <a className="btn btn--secondary" href="/app">Open the app</a>
          </div>
        </div>
        <div className="span-6 start-7">
          <div className="card card--open how__card">
            <div className="panel panel--flush">
              <div className="dg" data-diagram suppressHydrationWarning>
                <script type="application/json" dangerouslySetInnerHTML={{ __html: DIAGRAM }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
