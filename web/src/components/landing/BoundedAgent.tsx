/** The bounded agent: the four limits the owner sets, and what happens when the agent goes past them. */
export function BoundedAgent() {
  return (
    <section className="section" id="agent" aria-labelledby="agent-h">
      <div className="wrap grid grid--top">
        <div className="span-6">
          <div className="section-head">
            <h2 id="agent-h">
              An AI agent that hires inside limits. <span className="muted">Outside them it is refused.</span>
            </h2>
            <p>The owner sets a budget, a pay-rate cap, a minimum notice and an expiry.</p>
          </div>
          <ul className="rows rows--aside">
            <li>
              <span className="rows__name">Budget</span>
              <p>The most it may commit across all hires.</p>
            </li>
            <li>
              <span className="rows__name">Rate cap</span>
              <p>The highest pay rate per second for one worker.</p>
            </li>
            <li>
              <span className="rows__name">Minimum notice</span>
              <p>The shortest notice it may offer.</p>
            </li>
            <li>
              <span className="rows__name">Expiry</span>
              <p>The date after which it cannot hire.</p>
            </li>
          </ul>
        </div>
        <div className="span-6 start-7">
          <div className="ui ui-panel ui-win pv" role="group" aria-label="What happens after three refusals">
            <div className="ui-win__bar">
              <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="ui-win__crumb">Agent <i>/</i> <b>After three refusals</b></span>
              <span className="ui-spacer" />
              <span className="sl__state" data-tone="bad">Frozen</span>
            </div>
            <div className="wv__body">
              <p className="wv__note">Three strikes freeze hiring until the owner un-freezes the agent.</p>
              <dl className="wv__rows wv__rows--first">
                <div><dt>Strikes</dt><dd>3 of 3<small>It freezes at the limit</small></dd></div>
                <div><dt>New hires</dt><dd>Stopped<small>Until the owner un-freezes it</small></dd></div>
                <div><dt>Refusals</dt><dd>Logged<small>Each one emits a Refused event</small></dd></div>
                <div><dt>Existing streams</dt><dd>Keep paying<small>Their notice pay stays escrowed</small></dd></div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
