"use client";

import { useEffect, useId, useState } from "react";
import { useAccount } from "wagmi";
import { erc20Abi } from "@aevum-kit/aevum";
import { formatTusd8, parseTusd8, shortAddress, streamView, twoWeeksAbi } from "@twoweeks/sdk";
import type { Address } from "viem";
import { useContracts, useReader } from "@/lib/chain";
import type { Network } from "@/lib/env";
import { useChainClock } from "@/lib/useChainClock";
import { usePoolStats } from "@/lib/usePoolStats";
import type { StreamRow } from "@/lib/useStreams";
import { formatWhen } from "./StreamList";
import { TxButton } from "./TxButton";

/** The liquidity provider's address, read once from the TwoWeeks contract. */
export function useLp(): Address | null {
  const client = useReader();
  const c = useContracts();
  const [lp, setLp] = useState<Address | null>(null);
  useEffect(() => {
    if (!client || !c) return;
    let stop = false;
    client
      .readContract({ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "lp" })
      .then((a) => {
        if (!stop) setLp(a);
      })
      .catch(() => {
        /* the pool still shows its numbers without the address */
      });
    return () => {
      stop = true;
    };
  }, [client, c?.twoWeeks]); // eslint-disable-line react-hooks/exhaustive-deps
  return lp;
}

/** A tUSD8 amount typed by the visitor, or null when it is empty, malformed or zero. */
function toAmount(text: string): bigint | null {
  try {
    const v = parseTusd8(text);
    return v > 0n ? v : null;
  } catch {
    return null;
  }
}

interface PoolViewProps {
  lp: Address | null;
  streams: StreamRow[];
  poolLiquidity: bigint;
  feeBps: number;
  net: Network;
  deployed: boolean;
  /** Called after a confirmed write: the parent re-reads the pool, the streams and the feed. */
  onChanged: () => void;
}

const DASH = "–";

/** Advances still owed are listed up to this many; the rest are counted. */
const LISTED = 3;

/** Basis points as a percentage with one decimal: 1250 becomes "12.5%". */
function percent(bps: bigint): string {
  const whole = bps / 100n;
  const tenth = (bps % 100n) / 10n;
  return tenth === 0n ? `${whole}%` : `${whole}.${tenth}%`;
}

/** The advance pool: what it holds, what it charges, what is out on loan, and the LP's two controls. */
export function PoolView({ lp, streams, poolLiquidity, feeBps, net, deployed, onChanged }: PoolViewProps) {
  const { address } = useAccount();
  const isLp = Boolean(address && lp && address.toLowerCase() === lp.toLowerCase());
  const now = useChainClock();
  const stats = usePoolStats(streams, poolLiquidity);
  const owing = streams.filter((s) => s.data.owed > 0n);
  const money = (v: bigint) => (deployed ? `${formatTusd8(v)} tUSD8` : DASH);

  return (
    <div className="ui ui-panel ui-win pv" role="region" aria-label="Liquidity pool">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">Pool <i>/</i> <b>{net.label}</b></span>
      </div>
      <div className="wv__body">
        <div>
          <p className="wv__label">Ready to advance</p>
          <p className="wv__figure">
            {deployed ? formatTusd8(poolLiquidity) : DASH} <span>tUSD8</span>
          </p>
          <p className="wv__sub">{deployed ? "What workers can draw as notice pay right now." : `No pool is set for ${net.label}.`}</p>
        </div>
        <dl className="wv__rows">
          <div>
            <dt>Fee on each advance</dt>
            <dd>{deployed ? `${feeBps / 100}%` : DASH}</dd>
          </div>
          <div>
            <dt>Fees earned</dt>
            <dd>{money(stats.feesEarned)}</dd>
          </div>
          <div>
            <dt>Advanced to date</dt>
            <dd>{money(stats.advanced)}</dd>
          </div>
          <div>
            <dt>Repaid to date</dt>
            <dd>{money(stats.repaid)}</dd>
          </div>
          <div>
            <dt>Advanced, not yet repaid</dt>
            <dd>{money(stats.outstanding)}</dd>
          </div>
          <div>
            <dt>Pool in use</dt>
            <dd>{deployed ? percent(stats.utilisation) : DASH}</dd>
          </div>
          <div>
            <dt>Liquidity provider</dt>
            <dd className="pv__mono">{lp ? shortAddress(lp) : DASH}</dd>
          </div>
        </dl>
        {deployed && owing.length > 0 ? (
          <div>
            <p className="wv__label">Still to be repaid</p>
            <dl className="wv__rows">
              {owing.slice(0, LISTED).map((s) => (
                <div key={s.id.toString()}>
                  <dt>
                    Stream #{s.id.toString()}
                    <small>Repaid by {formatWhen(streamView(s.data, now).end)}</small>
                  </dt>
                  <dd>{formatTusd8(s.data.owed)} tUSD8</dd>
                </div>
              ))}
              {owing.length > LISTED ? (
                <div>
                  <dt>{owing.length - LISTED} more {owing.length - LISTED === 1 ? "stream" : "streams"}</dt>
                  <dd />
                </div>
              ) : null}
            </dl>
          </div>
        ) : null}
        {isLp ? <LpControls poolLiquidity={poolLiquidity} onChanged={onChanged} /> : null}
      </div>
    </div>
  );
}

/** Deposit (approve, then deposit) and Withdraw, for the connected liquidity provider only. */
function LpControls({ poolLiquidity, onChanged }: { poolLiquidity: bigint; onChanged: () => void }) {
  const c = useContracts();
  const depositId = useId();
  const withdrawId = useId();
  const [deposit, setDeposit] = useState("");
  const [withdraw, setWithdraw] = useState("");
  if (!c) return null;
  const add = toAmount(deposit);
  const take = toAmount(withdraw);
  const addBlock = add === null ? "Write an amount like 25 or 25.5." : undefined;
  const takeBlock = take === null ? "Write an amount like 25 or 25.5." : take > poolLiquidity ? "The pool holds less than that." : undefined;

  return (
    <div className="pv__lp">
      <div className="pv__box">
        <label className="pf" htmlFor={depositId}>
          <span className="wv__label">Add liquidity (tUSD8)</span>
          <input id={depositId} className="pf__input" type="text" inputMode="decimal" autoComplete="off" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
        </label>
        <TxButton
          label="Approve tUSD8"
          call={{ address: c.token, abi: erc20Abi, functionName: "approve", args: [c.twoWeeks, add ?? 0n] }}
          blockedBy={addBlock}
        />
        <TxButton
          label="Deposit"
          call={{ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "depositLiquidity", args: [add ?? 0n] }}
          onDone={onChanged}
          blockedBy={addBlock}
        />
      </div>
      <div className="pv__box">
        <label className="pf" htmlFor={withdrawId}>
          <span className="wv__label">Take liquidity out (tUSD8)</span>
          <input id={withdrawId} className="pf__input" type="text" inputMode="decimal" autoComplete="off" value={withdraw} onChange={(e) => setWithdraw(e.target.value)} />
        </label>
        <button type="button" className="link pv__max" onClick={() => setWithdraw(formatTusd8(poolLiquidity))}>
          Use all {formatTusd8(poolLiquidity)} tUSD8
        </button>
        <TxButton
          label="Withdraw"
          call={{ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "withdrawLiquidity", args: [take ?? 0n] }}
          onDone={onChanged}
          blockedBy={takeBlock}
        />
      </div>
    </div>
  );
}
