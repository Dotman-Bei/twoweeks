"use client";

import { useEffect, useState } from "react";
import { useReader } from "./chain";

/** Chain time in seconds, ticking every second: the latest block's timestamp corrects the local clock every 10 s. */
export function useChainClock(): bigint {
  const client = useReader();
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => BigInt(Math.floor(Date.now() / 1000)));
  useEffect(() => {
    if (!client) return;
    let stop = false;
    const sync = async () => {
      try {
        const b = await client.getBlock({ blockTag: "latest" });
        if (!stop) setOffset(Number(b.timestamp) - Math.floor(Date.now() / 1000));
      } catch {
        /* keep the last offset */
      }
    };
    void sync();
    const id = setInterval(sync, 10_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [client]);
  useEffect(() => {
    const id = setInterval(() => setNow(BigInt(Math.floor(Date.now() / 1000) + offset)), 1_000);
    return () => clearInterval(id);
  }, [offset]);
  return now;
}
