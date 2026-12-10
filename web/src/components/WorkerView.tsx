"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { advanceFee, formatDuration, formatTusd8, safeAdvanceAmount, shortAddress, streamView, twoWeeksAbi } from "@twoweeks/sdk";
import type { Network } from "@/lib/env";
import { useContracts, useTxLink } from "@/lib/chain";
import { relayUrl, useRelay } from "@/lib/useRelay";
import type { StreamRow } from "@/lib/useStreams";
import { formatWhen } from "./StreamList";
import { TxButton } from "./TxButton";

interface WorkerViewProps {
  /** The stream to show, or null when none is selected or found. */
  row: StreamRow | null;
  /** The id asked for in the address (?stream=), when there is one. */
  wantedId: bigint | null;
  now: bigint;
  poolLiquidity: bigint;
  feeBps: number;
  net: Network;
  deployed: boolean;
  loading: boolean;
  /** Called after a confirmed write: the parent re-reads the streams and the pool. */
  onChanged: () => void;
}

type Relay = ReturnType<typeof useRelay>;

interface RelayButtonProps {
  label: string;
  /** Sends the call through the relayer: the relayer pays the gas. */
  send: (relay: Relay) => Promise<void>;
  onDone?: () => void;
  variant?: "primary" | "secondary";
  blockedBy?: string;
}

/** TxButton's twin for the Gasless switch: the same button, the same status line, the relayer pays. */
function RelayButton({ label, send, onDone, variant = "secondary", blockedBy }: RelayButtonProps) {
  const { isConnected } = useAccount();
  const link = useTxLink();
  const relay = useRelay(onDone);
  const { state } = relay;
  const pending = state.status === "pending";
  const hash = state.status === "pending" || state.status === "confirmed" || state.status === "failed" ? state.hash : undefined;
  const href = hash ? link(hash) : null;
  const disabled = !isConnected || Boolean(blockedBy) || pending;

  return (
    <div className="tx">
      <button
        type="button"
        className={`btn btn--${variant}`}
        disabled={disabled}
        onClick={() => {
          relay.reset();
          void send(relay);
        }}
      >
        {!isConnected ? "Connect a wallet" : pending ? "Waiting for the network" : label}
      </button>
      <p className="tx__line t-small" role="status" aria-live="polite">
        {blockedBy && isConnected && state.status === "idle" ? blockedBy : null}
        {state.status === "pending" && hash ? <>Sent by the relayer. Waiting for the block. {href ? <a className="link" href={href} target="_blank" rel="noreferrer">See the transaction</a> : null}</> : null}
        {state.status === "pending" && !hash ? "Sending through the relayer." : null}
        {state.status === "confirmed" ? <>Done. {href ? <a className="link" href={href} target="_blank" rel="noreferrer">See the transaction</a> : null}</> : null}
        {state.status === "failed" ? <>{state.message} {href ? <a className="link" href={href} target="_blank" rel="noreferrer">See the transaction</a> : null}</> : null}
      </p>
    </div>
  );
}

/** One stream as its worker sees it: paid so far, the guaranteed notice pay, Withdraw and Get my notice pay now. */
export function WorkerView({ row, wantedId, now, poolLiquidity, feeBps, net, deployed, loading, onChanged }: WorkerViewProps) {
  const { address } = useAccount();
  const c = useContracts();
  const [gasless, setGasless] = useState(false);

  if (!row || !c) {
    return (
      <div className="ui ui-panel ui-win wv" role="region" aria-label="Worker view">
        <div className="ui-win__bar">
          <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="ui-win__crumb">Worker view <i>/</i> <b>No stream open</b></span>
        </div>
        <div className="wv__body">
          <p className="wv__empty">
            {!deployed
              ? `Nothing to show until a TwoWeeks deployment is set for ${net.label}.`
              : wantedId !== null
                ? loading
                  ? `Looking for stream #${wantedId}.`
                  : `There is no stream #${wantedId} on ${net.label}. Pick one from the list.`
                : "No stream is open. Pick one from the list to see what it has paid and what is already escrowed."}
          </p>
          <div className="wv__paid" aria-hidden="true">
            <p className="wv__label">Paid so far</p>
            <p className="wv__figure">&ndash; <span>tUSD8</span></p>
          </div>
          <svg className="wv__line" height="24" aria-hidden="true">
            <line x1="0" y1="12" x2="38%" y2="12" stroke="currentColor" strokeWidth="2" />
            <line x1="38%" y1="12" x2="100%" y2="12" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6" opacity="0.5" />
            <circle cx="38%" cy="12" r="5" fill="currentColor" />
          </svg>
          <dl className="wv__rows" aria-hidden="true">
            <div><dt>Guaranteed until</dt><dd>&ndash;</dd></div>
            <div><dt>Ready to withdraw</dt><dd>&ndash;</dd></div>
          </dl>
        </div>
      </div>
    );
  }

  const { id, data } = row;
  const v = streamView(data, now);
  const isWorker = Boolean(address) && address!.toLowerCase() === data.worker.toLowerCase();
  const left = v.guaranteedEnd > now ? v.guaranteedEnd - now : 0n;
  const amount = safeAdvanceAmount(v.advanceCapacity, data.rate);
  const fee = advanceFee(amount, feeBps);
  const received = amount - fee;
  const poolShort = amount > 0n && received > poolLiquidity;
  const advanceBlock = amount === 0n ? "There is no notice pay left to draw right now." : poolShort ? "The pool is short of that amount right now." : undefined;
  const state = v.ended ? "Ended" : v.noticeGiven ? "On notice" : "Running";

  return (
    <div className="ui ui-panel ui-win wv" role="region" aria-label={`Worker view of stream ${id}`}>
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">Stream #{id.toString()} <i>/</i> <b>{shortAddress(data.worker)}</b></span>
        <span className="ui-spacer" />
        <span className="sl__state" data-tone={v.ended ? "ended" : v.noticeGiven ? "notice" : "running"}>{state}</span>
      </div>
      <div className="wv__body">
        <div className="wv__paid">
          <p className="wv__label">Paid so far</p>
          <p className="wv__figure" aria-live="off">
            {formatTusd8(v.accrued)} <span>tUSD8</span>
          </p>
          <p className="wv__sub">{v.ended ? "The stream has ended." : `${formatTusd8(data.rate)} tUSD8 more every second.`}</p>
        </div>
        <dl className="wv__rows">
          <div>
            <dt>Guaranteed until</dt>
            <dd>
              {formatWhen(v.guaranteedEnd)}
              <small>{left > 0n ? `${formatDuration(left)} left` : "reached"}</small>
            </dd>
          </div>
          <div>
            <dt>Ready to withdraw</dt>
            <dd>
              {formatTusd8(v.toWorker)} tUSD8
              {v.toPool > 0n ? <small>{formatTusd8(v.toPool)} repays the pool first</small> : null}
            </dd>
          </div>
        </dl>
        <p className="wv__note">{v.noticeGiven ? `Notice given: pay runs until ${formatWhen(v.end)}.` : "Even if you're fired now, this is already escrowed."}</p>
        <div className="wv__actions">
          {relayUrl ? (
            <label className="wv__note" style={{ display: "flex", alignItems: "center", gap: "var(--s-3)", minHeight: 44, cursor: "pointer" }}>
              <input
                type="checkbox"
                role="switch"
                checked={gasless}
                onChange={(e) => setGasless(e.target.checked)}
                style={{ width: 20, height: 20, margin: 0, accentColor: "var(--action)" }}
              />
              Gasless: the relayer pays the network fee
            </label>
          ) : null}
          {gasless ? (
            <RelayButton
              label="Withdraw"
              send={(r) => r.relayWithdraw(id)}
              onDone={onChanged}
              blockedBy={v.pending === 0n ? "Nothing to withdraw yet." : undefined}
            />
          ) : (
            <TxButton
              label="Withdraw"
              call={{ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "withdraw", args: [id] }}
              onDone={onChanged}
              blockedBy={v.pending === 0n ? "Nothing to withdraw yet." : undefined}
            />
          )}
          {isWorker ? (
            <div className="wv__advance">
              <p>
                {amount === 0n ? "No notice pay can be drawn right now." : `You receive ${formatTusd8(received)} tUSD8 now (fee ${formatTusd8(fee)}); your stream repays the pool first.`}
              </p>
              {gasless ? (
                <RelayButton
                  variant="primary"
                  label="Get my notice pay now"
                  send={(r) => r.relayAdvance(id, safeAdvanceAmount(v.advanceCapacity, data.rate))}
                  onDone={onChanged}
                  blockedBy={advanceBlock}
                />
              ) : (
                <TxButton
                  variant="primary"
                  label="Get my notice pay now"
                  call={{ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "advance", args: [id, amount] }}
                  onDone={onChanged}
                  blockedBy={advanceBlock}
                />
              )}
            </div>
          ) : (
            <p className="wv__advance">Only the worker&rsquo;s wallet can take the notice pay now.</p>
          )}
        </div>
      </div>
    </div>
  );
}
