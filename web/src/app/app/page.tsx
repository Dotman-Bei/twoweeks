"use client";

import { Suspense, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useAccount } from "wagmi";
import { AgentConsole } from "@/components/AgentConsole";
import { AuditFeed } from "@/components/AuditFeed";
import { OwnerView } from "@/components/OwnerView";
import { PoolView, useLp } from "@/components/PoolView";
import { StreamList } from "@/components/StreamList";
import { WorkerView } from "@/components/WorkerView";
import { repoUrl } from "@/lib/env";
import { useNetwork } from "@/lib/network";
import { useContracts } from "@/lib/chain";
import { useChainClock } from "@/lib/useChainClock";
import { useAuditFeed } from "@/lib/useAuditFeed";
import { usePolicy } from "@/lib/usePolicy";
import { useStreams } from "@/lib/useStreams";

const MAIN_ACTION = "Get my notice pay now";

/** The stream asked for in the address (?stream=<id>). Reading it needs a Suspense boundary in a static export. */
function WithSelection({ children }: { children: (id: bigint | null) => ReactNode }) {
  const raw = useSearchParams().get("stream");
  return <>{children(raw && /^\d+$/.test(raw) ? BigInt(raw) : null)}</>;
}

export default function AppPage() {
  const { net } = useNetwork();
  const deployed = useContracts() !== null;
  const now = useChainClock();
  const feed = useAuditFeed();
  const { streams, poolLiquidity, feeBps, refresh } = useStreams(feed.items);
  const { policy, refresh: refreshPolicy } = usePolicy();
  const lp = useLp();
  const { address } = useAccount();
  const is = (who: string | undefined) => Boolean(address && who && address.toLowerCase() === who.toLowerCase());
  /** A confirmed write refreshes the feed, the streams and the policy at once. */
  const changed = () => {
    feed.refresh();
    refresh();
    refreshPolicy();
  };
  const list = (selectedId: bigint | null) => (
    <StreamList streams={streams} selectedId={selectedId} now={now} net={net} deployed={deployed} loading={feed.loading} error={feed.error} />
  );
  const worker = (wantedId: bigint | null) => (
    <WorkerView
      row={streams.find((s) => s.id === wantedId) ?? (wantedId === null ? (streams[0] ?? null) : null)}
      wantedId={wantedId}
      now={now}
      poolLiquidity={poolLiquidity}
      feeBps={feeBps}
      net={net}
      deployed={deployed}
      loading={feed.loading}
      onChanged={changed}
    />
  );

  return (
    <>
      <main id="top">
        <section className="hero hero--centred" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text">
              <div className="hero__c">
                <p className="pill">
                  <span>Chain 44005</span>
                  <span className="muted">Aevum testnet</span>
                </p>
                <h1 id="hero-h">Salary streams with notice pay</h1>
                <p className="hero__lead">
                  Employers and AI agents pay workers every second in tUSD8. Firing only starts a notice period that is already escrowed, and the worker can draw it at once from the pool.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="#worker">{MAIN_ACTION}</a>
                </div>
              </div>
              <div className="hero__window" data-visual>
                <div className="ly-piece">
                  <Suspense fallback={list(null)}>
                    <WithSelection>{list}</WithSelection>
                  </Suspense>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="section ground-surface"
          id="worker"
          data-moment="line-carries-colour"
          data-moment-opts='{"from":"base"}'
          aria-labelledby="worker-h"
        >
          <div className="wrap grid grid--top">
            <div className="span-6">
              <div className="section-head">
                <h2 id="worker-h">
                  Your pay, second by second. <span className="muted">Withdraw whenever you like.</span>
                </h2>
                <p>Pick a stream and watch it pay. The counter runs on chain time, and the money only goes to the worker, whoever presses Withdraw.</p>
              </div>
              <ul className="rows rows--aside">
                <li>
                  <span className="rows__name">Paid so far</span>
                  <p>Everything the stream has earned since it started, to the second.</p>
                </li>
                <li>
                  <span className="rows__name">Guaranteed until</span>
                  <p>The end of the notice period. Even a firing today cannot move it earlier.</p>
                </li>
                <li>
                  <span className="rows__name">Notice pay now</span>
                  <p>An advance for the worker only. The stream repays the pool first.</p>
                </li>
              </ul>
            </div>
            <div className="span-6 start-7">
              <Suspense fallback={worker(null)}>
                <WithSelection>{worker}</WithSelection>
              </Suspense>
            </div>
          </div>
        </section>

        <section
          className="section ground-surface"
          id="owner"
          style={{ "--h": is(policy?.owner) ? 2 : 1 } as CSSProperties}
          aria-labelledby="owner-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="owner-h">
                The agent&rsquo;s budget for new streams. <span className="muted">The owner sets the limits.</span>
              </h2>
              <p>A freeze or revoke only stops new hires. Every existing stream keeps paying.</p>
            </div>
            <div className="grid">
              <OwnerView policy={policy} streams={streams} now={now} deployed={deployed} onChanged={changed} />
            </div>
          </div>
        </section>

        <section className="section ground-surface" id="console" aria-labelledby="console-h">
          <div className="wrap grid grid--top">
            <div className="span-6">
              <div className="section-head">
                <h2 id="console-h">
                  A test run for the agent&rsquo;s instructions. <span className="muted">Nothing is sent.</span>
                </h2>
                <p>Write what you would tell the agent. The chain says what each step would do, and the answer is only a simulation.</p>
              </div>
              <ul className="rows rows--aside">
                <li>
                  <span className="rows__name">Read only</span>
                  <p>This page holds no key. It asks the chain as the agent, and signs nothing.</p>
                </li>
                <li>
                  <span className="rows__name">Same rules</span>
                  <p>A refused hire names its reason, in the order the policy checks them.</p>
                </li>
                <li>
                  <span className="rows__name">No cost</span>
                  <p>No money moves and no strike is added to the agent.</p>
                </li>
              </ul>
            </div>
            <div className="span-6 start-7">
              <AgentConsole policy={policy} streams={streams} now={now} deployed={deployed} />
            </div>
          </div>
        </section>

        <section
          className="section"
          id="pool"
          style={{ "--h": is(lp ?? undefined) ? 2 : 1 } as CSSProperties}
          aria-labelledby="pool-h"
        >
          <div className="wrap grid grid--top">
            <div className="span-6">
              <div className="section-head">
                <h2 id="pool-h">
                  The pool that pays advances. <span className="muted">It is repaid first.</span>
                </h2>
                <p>Advances are repaid from escrow that no one can take back, so the pool carries no credit risk.</p>
              </div>
              <ul className="rows rows--aside">
                <li>
                  <span className="rows__name">Who adds money</span>
                  <p>Only the liquidity provider puts tUSD8 in or takes it out.</p>
                </li>
                <li>
                  <span className="rows__name">Who draws it</span>
                  <p>Only a worker, against pay already escrowed for the notice period.</p>
                </li>
                <li>
                  <span className="rows__name">Who is repaid first</span>
                  <p>The pool, from the stream&rsquo;s next withdrawal.</p>
                </li>
                <li>
                  <span className="rows__name">Who sets the fee</span>
                  <p>Nobody, now. It was fixed when the pool was deployed.</p>
                </li>
              </ul>
            </div>
            <div className="span-6 start-7">
              <PoolView lp={lp} streams={streams} poolLiquidity={poolLiquidity} feeBps={feeBps} net={net} deployed={deployed} onChanged={changed} />
            </div>
          </div>
        </section>

        <section className="section" id="feed" aria-labelledby="feed-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="feed-h">
                The history of every stream. <span className="muted">In plain words, newest first.</span>
              </h2>
              <p>Each line is read from the chain. Refusals and freezes stand out.</p>
            </div>
            <AuditFeed items={feed.items} loading={feed.loading} error={feed.error} net={net} deployed={deployed} />
          </div>
        </section>
      </main>

      <footer className="footer closing" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Your notice pay is already escrowed</h2>
              <p className="t-lead">Read every stream without a wallet. Connect the worker&rsquo;s wallet to draw the advance.</p>
            </div>
            <a className="btn btn--primary btn--xl btn--wide" href="#worker">
              {MAIN_ACTION}
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </a>
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-4">
                <a className="nav__logo" href="#top">
                  <span className="mark" data-mark="ring" aria-hidden="true" />
                  TwoWeeks
                </a>
                <p className="footer__lede">Salary streams with notice pay.</p>
              </div>
              <div className="span-3 start-7 footer__col">
                <h3>Pages</h3>
                <ul>
                  <li><a href="/">TwoWeeks</a></li>
                  <li><a href="/app">App</a></li>
                  <li><a href={repoUrl} target="_blank" rel="noreferrer">Source</a></li>
                </ul>
              </div>
              <div className="span-3 start-10 footer__col">
                <h3>On this page</h3>
                <ul>
                  <li><a href="#worker">Your pay</a></li>
                  <li><a href="#owner">The agent</a></li>
                  <li><a href="#console">Try it</a></li>
                  <li><a href="#pool">The pool</a></li>
                  <li><a href="#feed">History</a></li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>&copy; 2026 TwoWeeks</span>
              <div className="socials" />
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
