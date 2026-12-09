"use client";

import { useState } from "react";
import { useAccount, useSwitchChain, useWriteContract } from "wagmi";
import type { Abi, Address, Hex } from "viem";
import { useNetwork } from "./network";
import { useReader } from "./chain";
import { explain } from "./errors";

export type WriteState =
  | { status: "idle" }
  | { status: "pending"; hash?: Hex }
  | { status: "confirmed"; hash: Hex }
  | { status: "failed"; message: string; hash?: Hex };

export interface WriteCall {
  address: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
}

/** simulate → wallet → receipt, with plain-language failure text. The same flow for every button. */
export function useWrite(onDone?: () => void) {
  const { address, chainId } = useAccount();
  const { net: network } = useNetwork();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const client = useReader();
  const [state, setState] = useState<WriteState>({ status: "idle" });

  async function write(call: WriteCall): Promise<void> {
    if (!address || !client) {
      setState({ status: "failed", message: "Connect a wallet first." });
      return;
    }
    let hash: Hex | undefined;
    try {
      setState({ status: "pending" });
      if (chainId !== network.chain.id) await switchChainAsync({ chainId: network.chain.id });
      const { request } = await client.simulateContract({ ...call, account: address });
      hash = await writeContractAsync(request);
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

  return { state, write, reset: () => setState({ status: "idle" }) };
}
