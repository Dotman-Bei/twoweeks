"use client";

import Link from "next/link";
import { formatTusd8, shortAddress, streamView } from "@twoweeks/sdk";
import type { Network } from "@/lib/env";
import type { StreamRow } from "@/lib/useStreams";

/** A chain timestamp (seconds) as the visitor's local time, with the day only when it is not today. */
export function formatWhen(sec: bigint): string {
  const d = new Date(Number(sec) * 1000);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
}

/** The env names an operator sets for a network that has no deployment yet. */
export function envNamesFor(net: Network): string {
  const k = net.key.toUpperCase();
  return `NEXT_PUBLIC_TWOWEEKS_${k}, NEXT_PUBLIC_POLICY_${k} and NEXT_PUBLIC_DEPLOY_BLOCK_${k}`;
}

interface StreamListProps {
  streams: StreamRow[];
  selectedId: bigint | null;
  now: bigint;
  net: Network;
  /** false when the selected network has no TwoWeeks address configured. */
  deployed: boolean;
  loading: boolean;
  error: string | null;
}

/** Every stream announced on the selected network, read-only: no wallet needed. */
export function StreamList({ streams, selectedId, now, net, deployed, loading, error }: StreamListProps) {
  const running = streams.filter((s) => !streamView(s.data, now).ended).length;
  return (
    <div className="ui ui-panel ui-win sl" role="region" aria-label="Streams">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">Streams <i>/</i> <b>{net.label}</b></span>
        <span className="ui-spacer" />
        <span className="sl__count">{deployed ? `${streams.length} ${streams.length === 1 ? "stream" : "streams"}, ${running} running` : "No deployment"}</span>
      </div>
      <div className="sl__main">
        {!deployed ? (
          <p className="sl__empty">
            No TwoWeeks contract is set for {net.label}. Add {envNamesFor(net)} to web/.env.local, then build again.
          </p>
        ) : streams.length === 0 ? (
          <p className="sl__empty">
            {error ? `The network did not answer: ${error}` : loading ? "Reading the first streams from the chain." : "No streams yet. The first one appears here when an employer or the AI agent creates it."}
          </p>
        ) : (
          <>
            <div className="sl__cols" aria-hidden="true">
              <span>Stream</span>
              <span>Worker</span>
              <span>Rate</span>
              <span>State</span>
              <span>Paid so far</span>
            </div>
            <ul className="sl__rows">
              {streams.map((s) => {
                const v = streamView(s.data, now);
                const state = v.ended ? "Ended" : v.noticeGiven ? `On notice until ${formatWhen(v.end)}` : "Running";
                const tone = v.ended ? "ended" : v.noticeGiven ? "notice" : "running";
                return (
                  <li key={s.id.toString()} className="sl__row" data-on={s.id === selectedId ? "true" : undefined}>
                    <Link className="sl__id link" href={`/app?stream=${s.id}#worker`} aria-current={s.id === selectedId ? "true" : undefined}>
                      <span className="sr-only">Stream </span>#{s.id.toString()}
                    </Link>
                    <span className="sl__who">
                      {shortAddress(s.data.worker)}
                      {s.byAgent ? <small>by the AI agent</small> : null}
                    </span>
                    <span className="sl__rate">{formatTusd8(s.data.rate)} tUSD8/s</span>
                    <span className="sl__state" data-tone={tone}>{state}</span>
                    <span className="sl__paid">{formatTusd8(v.accrued)}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
