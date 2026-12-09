"use client";

import { usePublicClient } from "wagmi";
import type { Address, PublicClient } from "viem";
import { txUrl } from "@aevum-kit/aevum";
import { useNetwork } from "./network";

export interface Contracts {
  twoWeeks: Address;
  policy: Address;
  token: Address;
  deployBlock?: bigint;
}

/** The selected network's deployment, or null when it has none configured. */
export function useContracts(): Contracts | null {
  const { net: network } = useNetwork();
  if (!network.twoWeeks || !network.policy) return null;
  return { twoWeeks: network.twoWeeks, policy: network.policy, token: network.token, deployBlock: network.deployBlock };
}

/** A read client for the selected network. Works with no wallet connected. */
export function useReader(): PublicClient | undefined {
  const { net: network } = useNetwork();
  return usePublicClient({ chainId: network.chain.id }) as PublicClient | undefined;
}

export function useTxLink(): (hash: string) => string | null {
  const { net: network } = useNetwork();
  return (hash) => (network.hasExplorer ? txUrl(hash) : null);
}
