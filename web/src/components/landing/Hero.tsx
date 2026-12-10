"use client";

import { useEffect, useState } from "react";
import { repoUrl } from "@/lib/env";

/* Demo numbers (spec section 7): 0.001 tUSD8 a second, 5 minutes of notice, 0.6 tUSD8 escrowed per hire.
   The counter in the picture counts up from a fixed start on the page's own clock; there is no chain read here. */
const START_MILLI = 184;
const RATE_MILLI = 1;

/** Paid so far, in thousandths of a tUSD8: one thousandth a second, still under reduced motion. */
function PaidCounter() {
  const [milli, setMilli] = useState(START_MILLI);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setMilli((m) => m + RATE_MILLI), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const whole = Math.floor(milli / 1000);
  const part = String(milli % 1000).padStart(3, "0");
  return (
    <p className="wv__figure">
      {whole}.{part}0 <span>tUSD8</span>
    </p>
  );
}

const GROUND_PALETTE = '{"bg":"#cdd6c6","surface":"#dce3d6","ink":"#262d24","muted":"#5f6a5a","accent":"#6c8e63"}';
const GROUND_PARAMS = '{"speed":0,"grainMotion":0,"calm":0.2,"calmX":0.3,"calmY":0.6,"tint":0.6,"contrast":0.6}';

/** The landing hero: the headline and the one hard fact on the left, the worker's own card on the right. */
export function Hero() {
  return (
    <section className="hero hero--collage" data-enter aria-labelledby="hero-h">
      <div className="wrap">
        <div className="hero-text grid hero__grid">
          <div className="hero__text span-5">
            <h1 id="hero-h">Salary streams with escrowed notice pay</h1>
            <p className="hero__lead">
              Employers and AI hiring agents pay workers every second in tUSD8. The notice pay is locked in the contract the day the job starts, so firing a worker never takes it back.
            </p>
            <div className="btn-row">
              <a className="btn btn--primary" href="/app">Open the app</a>
              <a className="btn btn--secondary" href={repoUrl} target="_blank" rel="noreferrer">Read the code on GitHub</a>
            </div>
            <p className="hero__proof">0.001 tUSD8 a second, 5 minutes of notice, 0.6 tUSD8 escrowed per hire.</p>
          </div>
          <div
            className="hero__art span-6 start-7"
            data-fx="grain-gradient"
            data-fx-seed="31"
            data-fx-palette={GROUND_PALETTE}
            data-fx-params={GROUND_PARAMS}
            style={{ "--calm-k": "0%" } as React.CSSProperties}
            role="img"
            aria-label="A worker's stream: 0.184 tUSD8 paid so far, 0.6 tUSD8 of notice pay escrowed, and the button that draws it from the pool"
          >
            <div className="ly-piece ly-piece--main" aria-hidden="true">
              <div className="ui ui-panel ui-win wv hw">
                <div className="ui-win__bar">
                  <span className="ui-dots"><i /><i /><i /></span>
                  <span className="ui-win__crumb">Worker view <i>/</i> <b>Running</b></span>
                </div>
                <div className="wv__body">
                  <div>
                    <p className="wv__label">Paid so far</p>
                    <PaidCounter />
                    <p className="wv__sub">0.001 tUSD8 every second, to the worker.</p>
                  </div>
                  <dl className="wv__rows wv__rows--first">
                    <div><dt>Guaranteed notice pay</dt><dd>0.6 tUSD8<small>Escrowed since the job started</small></dd></div>
                    <div><dt>Notice period</dt><dd>5 minutes</dd></div>
                    <div><dt>Advance fee</dt><dd>1%</dd></div>
                    <div><dt>Repaid first</dt><dd>The pool</dd></div>
                  </dl>
                  <div className="hw__actions">
                    <span className="ui-btn ui-btn--accent">Get my notice pay now</span>
                    <span className="ui-btn ui-btn--quiet">Withdraw</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="ly-piece ly-piece--note" aria-hidden="true">
              <div className="ui ui-panel hn">
                <div className="hn__head"><h5>Notice pay advance</h5><span className="ui-chip ui-chip--accent">Paid</span></div>
                <p className="hn__line"><b>0.594 tUSD8</b> from the pool</p>
                <p className="hn__line">Fee <b>0.006 tUSD8</b>, 1%</p>
                <p className="hn__line">The stream repays the pool first</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
