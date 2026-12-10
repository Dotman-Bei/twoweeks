"use client";

import { useMemo } from "react";
import type { FeedItem } from "@twoweeks/sdk";
import { useAuditFeed } from "./useAuditFeed";
import type { StreamRow } from "./useStreams";

export interface PoolStats {
  /** Every tUSD8 the LP has put in. */
  deposited: bigint;
  /** Every tUSD8 the LP has taken out. */
  withdrawn: bigint;
  /** Every advance drawn by a worker, before the fee. */
  advanced: bigint;
  /** Every fee the pool has charged. */
  feesEarned: bigint;
  /** Every tUSD8 returned to the pool from a stream's withdrawal. */
  repaid: bigint;
  /** What the streams still owe the pool right now. */
  outstanding: bigint;
  /** outstanding / (poolLiquidity + outstanding), in basis points. 0 when there is nothing in or out. */
  utilisation: bigint;
}

/** One bigint argument of a feed item, 0 when it is missing. */
function arg(item: FeedItem, name: string): bigint {
  const v = item.args[name];
  return typeof v === "bigint" ? v : 0n;
}

/** The pool's totals from the feed's events and the streams' current debts. */
export function derivePoolStats(items: FeedItem[], streams: StreamRow[], poolLiquidity: bigint): PoolStats {
  let deposited = 0n;
  let withdrawn = 0n;
  let advanced = 0n;
  let feesEarned = 0n;
  let repaid = 0n;
  for (const item of items) {
    if (item.contract !== "TwoWeeks") continue;
    switch (item.eventName) {
      case "LiquidityDeposited":
        deposited += arg(item, "amount");
        break;
      case "LiquidityWithdrawn":
        withdrawn += arg(item, "amount");
        break;
      case "Advanced":
        advanced += arg(item, "amount");
        feesEarned += arg(item, "fee");
        break;
      case "Withdrawn":
        repaid += arg(item, "toPool");
        break;
      default:
        break;
    }
  }
  const outstanding = streams.reduce((sum, s) => sum + s.data.owed, 0n);
  const denominator = poolLiquidity + outstanding;
  const utilisation = denominator === 0n ? 0n : (outstanding * 10000n) / denominator;
  return { deposited, withdrawn, advanced, feesEarned, repaid, outstanding, utilisation };
}

/** The pool's totals, read from the audit feed and the streams the page already holds. */
export function usePoolStats(streams: StreamRow[], poolLiquidity: bigint): PoolStats {
  const { items } = useAuditFeed();
  return useMemo(() => derivePoolStats(items, streams, poolLiquidity), [items, streams, poolLiquidity]);
}
