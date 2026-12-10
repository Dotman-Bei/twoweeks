import type { CSSProperties } from "react";

/* One stream's deposit, drawn as three parts. The widths are a drawing, not a measurement: the contract's rules decide the real split. */
const PARTS: { name: string; grow: number; style: CSSProperties }[] = [
  { name: "Paid out", grow: 28, style: { background: "var(--u-fill-3)" } },
  { name: "Notice reserve", grow: 44, style: { background: "var(--u-ink)" } },
  { name: "Above the reserve", grow: 28, style: { background: "var(--u-tint-2)" } },
];

const ROW: CSSProperties = { display: "flex", gap: 2, padding: "0 var(--s-5)" };
const SEG: CSSProperties = { height: 40 };
const NAME: CSSProperties = { margin: 0, fontSize: 13, lineHeight: "16px", fontWeight: 500, color: "var(--u-ink)", minWidth: 0 };

/** The guarantee: the notice pay is escrowed from the first day, and what reclaim and giveNotice may and may not take. */
export function Guarantee() {
  return (
    <section className="section" id="guarantee" aria-labelledby="guarantee-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="guarantee-h">
            Notice pay is escrowed from day one. <span className="muted">Reclaim cannot reach it.</span>
          </h2>
          <p>A stream only opens when its deposit covers the pay rate times the notice period. Firing a worker starts that notice and the pay runs to its end.</p>
        </div>
        <div className="grid">
          <div className="ui ui-panel ui-win pv span-12" data-visual role="group" aria-label="How one stream's deposit is split">
            <div className="ui-win__bar">
              <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="ui-win__crumb">Stream <i>/</i> <b>The deposit</b></span>
              <span className="ui-spacer" />
              <span className="sl__state" data-tone="running">Notice reserve locked</span>
            </div>
            <div style={{ ...ROW, paddingTop: "var(--s-5)" }} aria-hidden="true">
              {PARTS.map((p) => (
                <span key={p.name} style={{ ...SEG, ...p.style, flex: `${p.grow} 1 0` }} />
              ))}
            </div>
            <div style={{ ...ROW, paddingTop: "var(--s-2)", paddingBottom: "var(--s-2)" }} aria-hidden="true">
              {PARTS.map((p) => (
                <p key={p.name} style={{ ...NAME, flex: `${p.grow} 1 0` }}>{p.name}</p>
              ))}
            </div>
            <div className="pv__ctl">
              <div className="pv__box">
                <p className="wv__label">At creation</p>
                <p className="wv__note">The deposit must cover rate times notice, or the stream does not open.</p>
              </div>
              <div className="pv__box">
                <p className="wv__label">While it streams</p>
                <p className="wv__note">The worker earns every second. Anyone may call withdraw, and the money goes only to the worker.</p>
              </div>
              <div className="pv__box">
                <p className="wv__label pv__mono">reclaim</p>
                <p className="wv__note">The employer takes back only what lies above the reserve. Anything lower reverts with BelowGuarantee.</p>
              </div>
              <div className="pv__box">
                <p className="wv__label pv__mono">giveNotice</p>
                <p className="wv__note">Starts the notice period and refunds only what lies beyond the final pay.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
