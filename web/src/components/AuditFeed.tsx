"use client";

import { useMemo, useState } from "react";
import type { FeedItem } from "@twoweeks/sdk";
import { useTxLink } from "@/lib/chain";
import type { Network } from "@/lib/env";

interface AuditFeedProps {
  items: FeedItem[];
  loading: boolean;
  error: string | null;
  net: Network;
  deployed: boolean;
}

/** Events on a page: the window keeps one height, so nothing is ever cut by a scroll box. */
const PAGE = 5;

const TONE_WORD: Record<FeedItem["tone"], string> = { info: "Update", good: "Done", warn: "Notice", bad: "Alert" };

/** The word beside a row's marker: refusals and freezes name themselves, the rest use their tone. */
function toneWord(item: FeedItem): string {
  if (item.eventName === "Refused") return "Refused";
  if (item.eventName === "AgentFrozen") return "Frozen";
  return TONE_WORD[item.tone];
}

/** Every TwoWeeks and HiringPolicy event in plain words, newest first, each with its block and transaction. */
export function AuditFeed({ items, loading, error, net, deployed }: AuditFeedProps) {
  const link = useTxLink();
  const [page, setPage] = useState(0);
  const rows = useMemo(
    () => [...items].sort((a, b) => (a.blockNumber === b.blockNumber ? b.logIndex - a.logIndex : a.blockNumber < b.blockNumber ? 1 : -1)),
    [items],
  );

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const at = Math.min(page, pages - 1);
  const shown = rows.slice(at * PAGE, at * PAGE + PAGE);

  return (
    <div className="ui ui-panel ui-win af" data-visual role="region" aria-label="Audit feed">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">Feed <i>/</i> <b>{net.label}</b></span>
        <span className="ui-spacer" />
        <span className="sl__count">{deployed ? `${rows.length} ${rows.length === 1 ? "event" : "events"}` : "No deployment"}</span>
      </div>
      <div className="af__main">
        {!deployed || rows.length === 0 ? (
          <>
            <p className="sl__empty">
              {!deployed
                ? `No TwoWeeks contract is set for ${net.label}, so there is no history to read.`
                : error
                  ? `The network did not answer: ${error}`
                  : loading
                    ? "Reading the history from the chain."
                    : "Nothing has happened yet. The first stream shows up here the moment it opens."}
            </p>
            <ol className="af__rows af__ghost" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((n) => (
                <li key={n} className="af__row">
                  <span className="af__tone" />
                  <span className="ui-skel" />
                  <span className="ui-skel" />
                  <span className="ui-skel" />
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            {error ? <p className="af__warn" role="status">The network did not answer the last check, so this list may be a few seconds behind. {error}</p> : null}
            <ol className="af__rows">
              {shown.map((item) => {
                const href = link(item.txHash);
                return (
                  <li key={`${item.txHash}-${item.logIndex}`} className="af__row" data-tone={item.tone}>
                    <span className="af__tone">{toneWord(item)}</span>
                    <p className="af__text">{item.text}</p>
                    <span className="af__block">Block {item.blockNumber.toString()}</span>
                    {href ? (
                      <a className="af__tx link" href={href} target="_blank" rel="noreferrer">
                        See the transaction
                      </a>
                    ) : (
                      <span className="af__tx af__hash">{`${item.txHash.slice(0, 10)}…${item.txHash.slice(-6)}`}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
      {rows.length > PAGE ? (
        <div className="af__foot">
          <span className="sl__count" aria-live="polite">{`Events ${at * PAGE + 1} to ${at * PAGE + shown.length} of ${rows.length}`}</span>
          <span className="ui-spacer" />
          <button type="button" className="btn btn--secondary" disabled={at === 0} onClick={() => setPage(at - 1)}>
            Show newer events
          </button>
          <button type="button" className="btn btn--secondary" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>
            Show older events
          </button>
        </div>
      ) : null}
    </div>
  );
}
