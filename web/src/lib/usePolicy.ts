"use client";

import { useEffect, useState } from "react";
import { erc20Abi } from "@aevum-kit/aevum";
import { hiringPolicyAbi } from "@twoweeks/sdk";
import type { Address } from "viem";
import { useContracts, useReader } from "./chain";

export interface PolicyState {
  owner: Address;
  agent: Address;
  budget: bigint;
  committed: bigint;
  remaining: bigint;
  held: bigint;
  maxRate: bigint;
  minNotice: bigint;
  expiry: bigint;
  refusals: bigint;
  threshold: number;
  frozen: boolean;
  revoked: boolean;
}

export function usePolicy(): { policy: PolicyState | null; refresh: () => void } {
  const client = useReader();
  const c = useContracts();
  const [policy, setPolicy] = useState<PolicyState | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!client || !c) return;
    let stop = false;
    const p = { address: c.policy, abi: hiringPolicyAbi } as const;
    const load = async () => {
      try {
        const [owner, agent, budget, committed, maxRate, minNotice, expiry, refusals, threshold, frozen, revoked, held] = await Promise.all([
          client.readContract({ ...p, functionName: "owner" }),
          client.readContract({ ...p, functionName: "agent" }),
          client.readContract({ ...p, functionName: "budget" }),
          client.readContract({ ...p, functionName: "committed" }),
          client.readContract({ ...p, functionName: "maxRate" }),
          client.readContract({ ...p, functionName: "minNotice" }),
          client.readContract({ ...p, functionName: "expiry" }),
          client.readContract({ ...p, functionName: "refusals" }),
          client.readContract({ ...p, functionName: "refusalThreshold" }),
          client.readContract({ ...p, functionName: "frozen" }),
          client.readContract({ ...p, functionName: "revoked" }),
          client.readContract({ address: c.token, abi: erc20Abi, functionName: "balanceOf", args: [c.policy] }),
        ]);
        if (!stop) {
          setPolicy({
            owner, agent, budget, committed, remaining: budget - committed, held, maxRate,
            minNotice: BigInt(minNotice), expiry: BigInt(expiry), refusals, threshold: Number(threshold), frozen, revoked,
          });
        }
      } catch {
        /* keep the last good state */
      }
    };
    void load();
    const id = setInterval(load, 5_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [client, c?.policy, c?.token, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  return { policy, refresh: () => setTick((t) => t + 1) };
}
