"use client";

import { useId, useState } from "react";
import { useAccount } from "wagmi";
import { formatTusd8, hiringPolicyAbi, shortAddress, streamView } from "@twoweeks/sdk";
import { useContracts } from "@/lib/chain";
import type { PolicyState } from "@/lib/usePolicy";
import type { StreamRow } from "@/lib/useStreams";
import { AgentCard } from "./AgentCard";
import { TxButton } from "./TxButton";

interface OwnerViewProps {
  policy: PolicyState | null;
  streams: StreamRow[];
  now: bigint;
  deployed: boolean;
  /** Called after a confirmed write: the parent re-reads the policy, the streams and the feed. */
  onChanged: () => void;
}

const DASH = "–";

/** The hiring policy as everyone can read it, plus the owner's controls when the owner's wallet is connected. */
export function OwnerView({ policy, streams, now, deployed, onChanged }: OwnerViewProps) {
  const { address } = useAccount();
  const isOwner = Boolean(address && policy && address.toLowerCase() === policy.owner.toLowerCase());
  const status = policy?.revoked ? "revoked" : policy?.frozen ? "frozen" : policy ? "active" : null;

  return (
    <>
      <div className="ui ui-panel ui-win pv span-6" role="region" aria-label="Budget of the hiring policy">
        <div className="ui-win__bar">
          <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="ui-win__crumb">Budget <i>/</i> <b>{policy ? `Owner ${shortAddress(policy.owner)}` : "Hiring policy"}</b></span>
          <span className="ui-spacer" />
          {status ? (
            <span className="sl__state" data-tone={status === "active" ? "running" : "bad"}>
              {status === "active" ? "Active" : status === "frozen" ? "Frozen" : "Revoked"}
            </span>
          ) : null}
        </div>
        <div className="wv__body">
          <div>
            <p className="wv__label">Left to hire with</p>
            <p className="wv__figure">
              {policy ? formatTusd8(policy.remaining) : DASH} <span>tUSD8</span>
            </p>
            <p className="wv__sub">
              {policy
                ? "The part of the budget that is not in any stream yet."
                : !deployed
                  ? "No policy is set for this network."
                  : "Reading the policy from the chain."}
            </p>
          </div>
          <dl className="wv__rows">
            <div>
              <dt>Budget</dt>
              <dd>{policy ? `${formatTusd8(policy.budget)} tUSD8` : DASH}</dd>
            </div>
            <div>
              <dt>Committed</dt>
              <dd>
                {policy ? `${formatTusd8(policy.committed)} tUSD8` : DASH}
                <small>Locked in escrow, not refunded</small>
              </dd>
            </div>
            <div>
              <dt>Held by the policy</dt>
              <dd>{policy ? `${formatTusd8(policy.held)} tUSD8` : DASH}</dd>
            </div>
          </dl>
        </div>
      </div>

      <AgentCard policy={policy}>
        {!isOwner ? <p className="wv__note">The owner&rsquo;s wallet sees the controls here.</p> : null}
      </AgentCard>

      {isOwner && policy ? <OwnerControls policy={policy} streams={streams} now={now} onChanged={onChanged} /> : null}
    </>
  );
}

/** Un-freeze, strike limit, revoke and give notice: shown to the connected owner only. */
function OwnerControls({ policy, streams, now, onChanged }: { policy: PolicyState; streams: StreamRow[]; now: bigint; onChanged: () => void }) {
  const c = useContracts();
  const limitId = useId();
  const streamId = useId();
  const [limit, setLimit] = useState(String(policy.threshold));
  const [picked, setPicked] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (!c) return null;
  const hired = streams.filter((s) => s.byAgent && !streamView(s.data, now).ended);
  const chosen = hired.find((s) => s.id.toString() === picked) ?? hired[0] ?? null;
  const n = /^\d{1,3}$/.test(limit.trim()) ? Number(limit.trim()) : 0;
  const limitOk = n >= 1 && n <= 255;
  const policyCall = { address: c.policy, abi: hiringPolicyAbi } as const;

  return (
    <div className="ui ui-panel ui-win pv span-12" role="region" aria-label="Owner controls">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">Controls <i>/</i> <b>Owner</b></span>
      </div>
      <div className="pv__ctl">
        {policy.frozen && !policy.revoked ? (
          <div className="pv__box">
            <p className="wv__label">The agent is frozen</p>
            <p className="wv__note">It cannot hire until you un-freeze it. Strikes start again from zero.</p>
            <TxButton label="Un-freeze the agent" call={{ ...policyCall, functionName: "unfreeze", args: [] }} onDone={onChanged} />
          </div>
        ) : null}

        <div className="pv__box">
          <label className="pf" htmlFor={limitId}>
            <span className="wv__label">Strikes before a freeze (1 to 255)</span>
            <input id={limitId} className="pf__input" type="number" inputMode="numeric" min={1} max={255} step={1} value={limit} onChange={(e) => setLimit(e.target.value)} />
          </label>
          <TxButton
            label="Set strike limit"
            call={{ ...policyCall, functionName: "setRefusalThreshold", args: [limitOk ? n : 1] }}
            onDone={onChanged}
            blockedBy={limitOk ? undefined : "Write a whole number from 1 to 255."}
          />
        </div>

        <div className="pv__box">
          <label className="pf" htmlFor={streamId}>
            <span className="wv__label">Give notice to a hired worker</span>
            <select id={streamId} className="pf__input" value={chosen ? chosen.id.toString() : ""} onChange={(e) => setPicked(e.target.value)} disabled={hired.length === 0}>
              {hired.length === 0 ? <option value="">No running hire</option> : null}
              {hired.map((s) => (
                <option key={s.id.toString()} value={s.id.toString()}>
                  {`#${s.id.toString()} ${shortAddress(s.data.worker)}`}
                </option>
              ))}
            </select>
          </label>
          <TxButton
            label="Give notice"
            call={{ ...policyCall, functionName: "giveNotice", args: [chosen ? chosen.id : 0n] }}
            onDone={onChanged}
            blockedBy={chosen ? undefined : "The agent has no running hire to end."}
          />
        </div>

        <div className="pv__box">
          <p className="wv__label">Revoke the agent</p>
          {policy.revoked ? (
            <p className="wv__note">The agent is revoked for good. Existing streams keep paying.</p>
          ) : confirming ? (
            <>
              <p className="wv__note">This ends the agent&rsquo;s powers for good and cannot be undone.</p>
              <TxButton
                label="Revoke the agent for good"
                call={{ ...policyCall, functionName: "revoke", args: [] }}
                onDone={() => {
                  setConfirming(false);
                  onChanged();
                }}
              />
              <button type="button" className="btn btn--secondary" onClick={() => setConfirming(false)}>
                Keep the agent
              </button>
            </>
          ) : (
            <>
              <p className="wv__note">Ends every agent power. Streams already running keep paying.</p>
              <button type="button" className="btn btn--secondary" onClick={() => setConfirming(true)}>
                Revoke agent
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
