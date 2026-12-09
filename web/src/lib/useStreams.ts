"use client";

import { useEffect, useMemo, useState } from "react";
import { twoWeeksAbi, type FeedItem, type StreamData } from "@twoweeks/sdk";
import { useContracts, useReader } from "./chain";

export interface StreamRow {
  id: bigint;
  data: StreamData;
  /** true when the HiringPolicy (the AI agent's employer contract) is the employer. */
  byAgent: boolean;
}

/** Every stream announced by a StreamCreated event, with its current on-chain state (refreshed every 5 s). */
export function useStreams(feed: FeedItem[]): { streams: StreamRow[]; poolLiquidity: bigint; feeBps: number; refresh: () => void } {
  const client = useReader();
  const c = useContracts();
  const ids = useMemo(
    () => feed.filter((f) => f.eventName === "StreamCreated" && typeof f.args.id === "bigint").map((f) => f.args.id as bigint),
    [feed],
  );
  const [streams, setStreams] = useState<StreamRow[]>([]);
  const [poolLiquidity, setPool] = useState(0n);
  const [feeBps, setFee] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!client || !c) return;
    let stop = false;
    const load = async () => {
      try {
        const [pool, fee, ...rows] = await Promise.all([
          client.readContract({ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "poolLiquidity" }),
          client.readContract({ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "feeBps" }),
          ...ids.map((id) => client.readContract({ address: c.twoWeeks, abi: twoWeeksAbi, functionName: "getStream", args: [id] })),
        ]);
        if (stop) return;
        setPool(pool as bigint);
        setFee(Number(fee));
        setStreams(
          (rows as StreamData[]).map((data, i) => ({ id: ids[i]!, data, byAgent: data.employer.toLowerCase() === c.policy.toLowerCase() })),
        );
      } catch {
        /* keep the last good state; the feed shows RPC errors */
      }
    };
    void load();
    const id = setInterval(load, 5_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [client, c?.twoWeeks, c?.policy, ids, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  return { streams, poolLiquidity, feeBps, refresh: () => setTick((t) => t + 1) };
}
