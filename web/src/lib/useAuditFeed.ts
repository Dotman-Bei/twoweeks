"use client";

import { useEffect, useRef, useState } from "react";
import { chunkRanges, toFeedItem, type FeedItem } from "@twoweeks/sdk";
import { useContracts, useReader } from "./chain";

/** When no deploy block is configured, look back this far (≈ a few hours on Aevum). */
const LOOKBACK = 9_000n;

const feedKey = (i: FeedItem): string => `${i.txHash}:${i.logIndex}`;

/** Append `found` to `old`, dropping any event already listed (same tx hash + log index); order stays newest last. */
function mergeNew(old: FeedItem[], found: FeedItem[]): FeedItem[] {
  const seen = new Set(old.map(feedKey));
  const add: FeedItem[] = [];
  for (const item of found) {
    const k = feedKey(item);
    if (seen.has(k)) continue;
    seen.add(k);
    add.push(item);
  }
  return add.length ? [...old, ...add] : old;
}

/** Every TwoWeeks + HiringPolicy event since the deploy block, newest last, refreshed every 5 s (pure getLogs). */
export function useAuditFeed(): { items: FeedItem[]; loading: boolean; error: string | null; refresh: () => void } {
  const client = useReader();
  const c = useContracts();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const next = useRef<bigint | null>(null);
  const key = `${c?.twoWeeks ?? ""}:${c?.policy ?? ""}`;

  useEffect(() => {
    next.current = null;
    setItems([]);
    setLoading(true);
  }, [key]);

  useEffect(() => {
    if (!client || !c) {
      setLoading(false);
      return;
    }
    let stop = false;
    // A scan can outlast the 5 s poll (the first one walks every chunk since the deploy block): skip a poll while one runs.
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      try {
        const latest = await client.getBlockNumber();
        const from = next.current ?? c.deployBlock ?? (latest > LOOKBACK ? latest - LOOKBACK : 0n);
        const found: FeedItem[] = [];
        for (const [a, b] of chunkRanges(from, latest)) {
          const logs = await client.getLogs({ address: [c.twoWeeks, c.policy], fromBlock: a, toBlock: b });
          for (const log of logs) {
            const item = toFeedItem(log, { twoWeeks: c.twoWeeks, hiringPolicy: c.policy });
            if (item) found.push(item);
          }
        }
        if (stop) return;
        next.current = latest + 1n;
        if (found.length) setItems((old) => mergeNew(old, found));
        setError(null);
      } catch (e) {
        if (!stop) setError(e instanceof Error ? e.message : String(e));
      } finally {
        busy = false;
        if (!stop) setLoading(false);
      }
    };
    void run();
    const id = setInterval(run, 5_000);
    return () => {
      stop = true;
      busy = false;
      clearInterval(id);
    };
  }, [client, key, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  return { items, loading, error, refresh: () => setTick((t) => t + 1) };
}
