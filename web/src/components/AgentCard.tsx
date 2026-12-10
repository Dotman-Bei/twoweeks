"use client";

import type { CSSProperties, ReactNode } from "react";
import { addressUrl } from "@aevum-kit/aevum";
import { formatDuration, formatTusd8, shortAddress } from "@twoweeks/sdk";
import { useNetwork } from "@/lib/network";
import type { PolicyState } from "@/lib/usePolicy";

interface AgentCardProps {
  /** The hiring policy as `usePolicy()` reads it; null while it loads or when none is deployed. */
  policy: PolicyState | null;
  /** A line under the card, e.g. who sees the owner's controls. */
  children?: ReactNode;
}

/** The expiry as the visitor's local date; a policy that never expires says so. */
function formatExpiry(sec: bigint): string {
  if (sec > 8_000_000_000n) return "never";
  return new Date(Number(sec) * 1000).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

const DASH = "–";
const tap: CSSProperties = { display: "inline-flex", alignItems: "center", minHeight: 44 };

/** The agent's identity and mandate, read-only. The page never holds the agent's key. */
export function AgentCard({ policy, children }: AgentCardProps) {
  const { net } = useNetwork();
  const state = policy?.revoked ? "Revoked" : policy?.frozen ? "Frozen" : policy ? "Hiring" : null;

  return (
    <div className="ui ui-panel ui-win pv span-6 start-7" role="region" aria-label="The AI agent and its mandate">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">Agent <i>/</i> <b>{policy ? shortAddress(policy.agent) : "The AI agent"}</b></span>
        <span className="ui-spacer" />
        {state ? <span className="sl__state" data-tone={state === "Hiring" ? "running" : "bad"}>{state}</span> : null}
      </div>
      <div className="wv__body">
        <p className="wv__note">
          {policy
            ? `It may hire with up to ${formatTusd8(policy.budget)} tUSD8 in total, at most ${formatTusd8(policy.maxRate)} tUSD8/s per worker, with at least ${formatDuration(policy.minNotice)} notice, until ${formatExpiry(policy.expiry)}.`
            : "Its budget, highest rate, shortest notice and end date show here once the policy is read."}
        </p>
        <dl className="wv__rows">
          <div>
            <dt>Strikes</dt>
            <dd>
              {policy ? `${policy.refusals.toString()} of ${policy.threshold}` : DASH}
              <small>It freezes at the limit</small>
            </dd>
          </div>
          <div>
            <dt>Agent address</dt>
            <dd className="pv__mono">
              {policy ? (
                net.hasExplorer ? (
                  <a className="link" style={tap} href={addressUrl(policy.agent)} target="_blank" rel="noreferrer">
                    {shortAddress(policy.agent)}
                  </a>
                ) : (
                  shortAddress(policy.agent)
                )
              ) : (
                DASH
              )}
            </dd>
          </div>
        </dl>
        <p className="wv__note">The agent&rsquo;s key lives only on the operator&rsquo;s machine. This page holds no key.</p>
        {children}
      </div>
    </div>
  );
}
