"use client";

import { useState } from "react";
import { useAccount, useSignTypedData, useSwitchChain } from "wagmi";
import { parseSignature, type Hex, type PublicClient } from "viem";
import { twoWeeksAbi } from "@twoweeks/sdk";
import { useContracts, useReader, type Contracts } from "./chain";
import { useNetwork } from "./network";
import { explain } from "./errors";
import type { WriteState } from "./useWrite";

/** Unset → no relayer: the Gasless switch is hidden and every button pays its own gas. */
export const relayUrl: string | undefined = process.env.NEXT_PUBLIC_RELAYER_URL?.trim().replace(/\/+$/, "") || undefined;

const ADVANCE_TYPES = {
  Advance: [
    { name: "streamId", type: "uint256" },
    { name: "amount", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
} as const;

type RelayBody = Record<string, string | number>;

async function post(body: RelayBody): Promise<Hex> {
  if (!relayUrl) throw new Error("No relayer is configured.");
  const res = await fetch(`${relayUrl}/relay`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { hash?: Hex; error?: string };
  if (!res.ok || !data.hash) throw new Error(data.error ?? `The relayer answered HTTP ${res.status}.`);
  return data.hash;
}

/** The relayer pays the gas; the same pending → confirmed / failed states as useWrite. */
export function useRelay(onDone?: () => void) {
  const { address, chainId } = useAccount();
  const { net: network } = useNetwork();
  const { switchChainAsync } = useSwitchChain();
  const { signTypedDataAsync } = useSignTypedData();
  const contracts = useContracts();
  const client = useReader();
  const [state, setState] = useState<WriteState>({ status: "idle" });

  async function run(build: (client: PublicClient, contracts: Contracts) => Promise<RelayBody>): Promise<void> {
    if (!client || !contracts) {
      setState({ status: "failed", message: "This network has no TwoWeeks deployment." });
      return;
    }
    let hash: Hex | undefined;
    try {
      setState({ status: "pending" });
      hash = await post(await build(client, contracts));
      setState({ status: "pending", hash });
      const receipt = await client.waitForTransactionReceipt({ hash, timeout: 120_000 });
      if (receipt.status === "success") {
        setState({ status: "confirmed", hash });
        onDone?.();
      } else {
        setState({ status: "failed", hash, message: "The transaction was mined but failed." });
      }
    } catch (e) {
      setState({ status: "failed", hash, message: explain(e) });
    }
  }

  /** withdraw is permissionless and pays only the worker: no signature needed. */
  const relayWithdraw = (streamId: bigint) => run(async () => ({ kind: "withdraw", streamId: streamId.toString() }));

  /** The worker signs Advance(streamId, amount, nonce, deadline); the relayer submits advanceWithSig. */
  const relayAdvance = (streamId: bigint, amount: bigint) =>
    run(async (c, k) => {
      if (!address) throw new Error("Connect the worker's wallet first.");
      if (chainId !== network.chain.id) await switchChainAsync({ chainId: network.chain.id });
      const nonce = await c.readContract({ address: k.twoWeeks, abi: twoWeeksAbi, functionName: "nonces", args: [address] });
      const deadline = (await c.getBlock({ blockTag: "latest" })).timestamp + 600n;
      const signature = await signTypedDataAsync({
        domain: { name: "TwoWeeks", version: "1", chainId: network.chain.id, verifyingContract: k.twoWeeks },
        types: ADVANCE_TYPES,
        primaryType: "Advance",
        message: { streamId, amount, nonce, deadline },
      });
      const sig = parseSignature(signature);
      const v = sig.v !== undefined ? Number(sig.v) : sig.yParity + 27;
      return { kind: "advanceWithSig", streamId: streamId.toString(), amount: amount.toString(), deadline: deadline.toString(), v, r: sig.r, s: sig.s };
    });

  return { state, relayWithdraw, relayAdvance, reset: () => setState({ status: "idle" }) };
}
