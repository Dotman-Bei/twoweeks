"use client";

import { useAccount } from "wagmi";
import { useTxLink } from "@/lib/chain";
import { useWrite, type WriteCall } from "@/lib/useWrite";

interface TxButtonProps {
  /** What the button says: a verb and what the visitor gets. */
  label: string;
  /** The contract call to send. */
  call: WriteCall;
  /** Called after the transaction is confirmed: the parent refreshes its reads. */
  onDone?: () => void;
  /** Primary marks the one main action of a view; secondary is every other button. */
  variant?: "primary" | "secondary";
  /** A reason the call cannot be sent now; the button is disabled and the reason is shown under it. */
  blockedBy?: string;
}

/** One button bound to one write: simulate, wallet, receipt, then the plain-language outcome under it. */
export function TxButton({ label, call, onDone, variant = "secondary", blockedBy }: TxButtonProps) {
  const { isConnected } = useAccount();
  const link = useTxLink();
  const { state, write, reset } = useWrite(onDone);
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
          reset();
          void write(call);
        }}
      >
        {!isConnected ? "Connect a wallet" : pending ? "Waiting for the network" : label}
      </button>
      <p className="tx__line t-small" role="status" aria-live="polite">
        {blockedBy && isConnected && state.status === "idle" ? blockedBy : null}
        {state.status === "pending" && hash ? <>Sent. Waiting for the block. {href ? <a className="link" href={href} target="_blank" rel="noreferrer">See the transaction</a> : null}</> : null}
        {state.status === "pending" && !hash ? "Check your wallet to confirm." : null}
        {state.status === "confirmed" ? <>Done. {href ? <a className="link" href={href} target="_blank" rel="noreferrer">See the transaction</a> : null}</> : null}
        {state.status === "failed" ? <>{state.message} {href ? <a className="link" href={href} target="_blank" rel="noreferrer">See the transaction</a> : null}</> : null}
      </p>
    </div>
  );
}
