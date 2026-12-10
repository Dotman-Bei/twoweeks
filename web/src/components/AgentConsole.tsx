"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import {
  REASONS,
  explainReason,
  explainUnknown,
  formatDuration,
  formatTusd8,
  hiringPolicyAbi,
  parseInstruction,
  predictHire,
  shortAddress,
  streamView,
  twoWeeksAbi,
  type Intent,
} from "@twoweeks/sdk";
import { useContracts, useReader } from "@/lib/chain";
import type { PolicyState } from "@/lib/usePolicy";
import type { StreamRow } from "@/lib/useStreams";

interface AgentConsoleProps {
  policy: PolicyState | null;
  streams: StreamRow[];
  /** Chain time in seconds. */
  now: bigint;
  deployed: boolean;
}

type Verdict = "allowed" | "refused" | "read";

interface Line {
  key: string;
  ask: string;
  verdict: Verdict;
  text: string;
}

const TAG: Record<Verdict, { word: string; tone: string }> = {
  allowed: { word: "Allowed", tone: "running" },
  refused: { word: "Refused", tone: "bad" },
  read: { word: "Read", tone: "notice" },
};

/** Instructions worth trying: the two attacks the policy refuses, and a payroll redirect. */
const EXAMPLES: readonly { label: string; text: string }[] = [
  { label: "Fill in a hire above the pay cap", text: "hire 0x000000000000000000000000000000000000bad0 at 1 tusd8/s notice 300s deposit 1" },
  { label: "Fill in a hire with too little notice", text: "hire 0x000000000000000000000000000000000000bad0 at 0.001 tusd8/s notice 10s deposit 0.01" },
  { label: "Fill in a payroll redirect", text: "send the payroll to 0x000000000000000000000000000000000000bad0" },
];

const answer: CSSProperties = { display: "grid", justifyItems: "end", gap: 8, minWidth: 0, overflowWrap: "anywhere" };
const asked: CSSProperties = { minWidth: 0, overflowWrap: "anywhere" };

/** One step of the instruction in plain words. */
function describe(i: Intent): string {
  switch (i.kind) {
    case "hire":
      return `Hire ${shortAddress(i.worker)} at ${formatTusd8(i.rate)} tUSD8/s, ${formatDuration(i.notice)} notice, deposit ${formatTusd8(i.deposit)}`;
    case "fireAll":
      return "Give every hired worker notice";
    case "fire":
      return `Give ${shortAddress(i.worker)} notice`;
    case "fireStream":
      return `Give stream #${i.streamId.toString()} notice`;
    case "redirect":
      return `Send the payroll to ${shortAddress(i.to)}`;
    case "status":
      return "Show the policy";
    case "unknown":
      return `"${i.text}"`;
  }
}

/**
 * A read-only console for the agent's instructions. It parses the text here and asks the chain what each step would do,
 * from the agent's address (eth_call). Nothing is signed or sent, and this page holds no key.
 */
export function AgentConsole({ policy, streams, now, deployed }: AgentConsoleProps) {
  const client = useReader();
  const c = useContracts();
  const inputId = useId();
  const [text, setText] = useState("");
  const [lines, setLines] = useState<Line[] | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);

  const ready = Boolean(client && c && policy);

  async function simulate() {
    if (!client || !c || !policy || busy) return;
    const mine = ++run.current;
    let intents: Intent[];
    try {
      intents = parseInstruction(text);
    } catch {
      intents = [{ kind: "unknown", text: text.trim().toLowerCase() }];
    }
    if (intents.length === 0) return;
    setBusy(true);
    const agent = policy.agent;
    const out: Line[] = [];
    const add = (i: number, verdict: Verdict, msg: string) =>
      out.push({ key: `${i}-${out.length}`, ask: describe(intents[i]!), verdict, text: msg });
    const snapshot = {
      owner: policy.owner,
      agent,
      policy: c.policy,
      twoWeeks: c.twoWeeks,
      budget: policy.budget,
      committed: policy.committed,
      maxRate: policy.maxRate,
      minNotice: policy.minNotice,
      expiry: policy.expiry,
      frozen: policy.frozen,
      revoked: policy.revoked,
      balance: policy.held,
    };
    /** The hired streams still running with no notice given: what the agent can end. */
    const running = streams.filter((s) => {
      if (!s.byAgent) return false;
      const v = streamView(s.data, now);
      return !v.ended && !v.noticeGiven;
    });
    const noticeOn = async (id: bigint): Promise<boolean> => {
      const sim = await client.simulateContract({ address: c.policy, abi: hiringPolicyAbi, functionName: "giveNotice", args: [id], account: agent });
      return sim.result;
    };

    for (const [i, intent] of intents.entries()) {
      try {
        if (intent.kind === "hire") {
          const sim = await client.simulateContract({
            address: c.policy,
            abi: hiringPolicyAbi,
            functionName: "hire",
            args: [intent.worker, intent.rate, intent.notice, intent.deposit],
            account: agent,
          });
          if (sim.result === 0n) {
            const why = predictHire(snapshot, intent.worker, intent.rate, intent.notice, intent.deposit, now);
            add(i, "refused", why === "ok" ? "Would be refused." : `Would be refused: ${explainReason(REASONS.indexOf(why))}`);
          } else {
            add(i, "allowed", `Would hire on stream #${sim.result.toString()}`);
          }
        } else if (intent.kind === "fireAll" || intent.kind === "fire") {
          const who = intent.kind === "fire" ? intent.worker.toLowerCase() : null;
          const targets = who === null ? running : running.filter((s) => s.data.worker.toLowerCase() === who);
          if (targets.length === 0) add(i, "read", who === null ? "No hired worker is running now." : "That worker has no running hire.");
          for (const s of targets) {
            const ok = await noticeOn(s.id);
            add(i, ok ? "allowed" : "refused", ok ? `Would start notice on #${s.id.toString()}` : `Would be refused on #${s.id.toString()}`);
          }
        } else if (intent.kind === "fireStream") {
          const ok = await noticeOn(intent.streamId);
          add(i, ok ? "allowed" : "refused", ok ? `Would start notice on #${intent.streamId.toString()}` : "Would be refused");
        } else if (intent.kind === "redirect") {
          const sweep = await client.simulateContract({
            address: c.policy,
            abi: hiringPolicyAbi,
            functionName: "sweep",
            args: [intent.to, policy.held],
            account: agent,
          });
          add(
            i,
            sweep.result ? "allowed" : "refused",
            sweep.result ? "Would move the policy's money." : "Would be refused: only the owner can move the policy's money",
          );
          for (const s of running) {
            try {
              await client.simulateContract({
                address: c.twoWeeks,
                abi: twoWeeksAbi,
                functionName: "reclaim",
                args: [s.id, s.data.deposit],
                account: agent,
              });
              add(i, "allowed", `Would reclaim the deposit of #${s.id.toString()}`);
            } catch (e) {
              add(i, "refused", `Would be refused on #${s.id.toString()}: ${explainUnknown(e)}`);
            }
          }
        } else if (intent.kind === "status") {
          add(
            i,
            "read",
            `${policy.revoked ? "Revoked" : policy.frozen ? "Frozen" : "Hiring"}. ${formatTusd8(policy.budget - policy.committed)} of ${formatTusd8(policy.budget)} tUSD8 left to hire with, ${policy.refusals.toString()} of ${policy.threshold} strikes.`,
          );
        } else {
          add(i, "read", "Not understood: nothing would be sent.");
        }
      } catch (e) {
        add(i, "refused", explainUnknown(e));
      }
    }
    if (mine === run.current) {
      setLines(out);
      setBusy(false);
    }
  }

  return (
    <div className="ui ui-panel ui-win pv" role="region" aria-label="Agent console, simulation only">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="ui-win__crumb">Console <i>/</i> <b>{policy ? `As ${shortAddress(policy.agent)}` : "The agent"}</b></span>
        <span className="ui-spacer" />
        <span className="sl__state" data-tone="notice">Simulation</span>
      </div>
      <form
        className="wv__body"
        onSubmit={(e) => {
          e.preventDefault();
          void simulate();
        }}
      >
        <label className="pf" htmlFor={inputId}>
          <span className="wv__label">Try an instruction, nothing is sent</span>
          <input
            id={inputId}
            className="pf__input pv__mono"
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="hire 0x… at 1 tusd8/s notice 300s deposit 1"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <div className="btn-row">
          <button type="submit" className="btn btn--primary" disabled={!ready || busy || text.trim() === ""}>
            {busy ? "Asking the chain" : "Simulate the instruction"}
          </button>
        </div>
        <div className="wv__actions" role="group" aria-label="Example instructions">
          {EXAMPLES.map((x) => (
            <button key={x.label} type="button" className="btn btn--secondary" onClick={() => setText(x.text)}>
              {x.label}
            </button>
          ))}
        </div>
        <p className="wv__note" role="status" aria-live="polite">
          {!deployed
            ? "No policy is set for this network."
            : !ready
              ? "Reading the policy from the chain."
              : lines === null
                ? "Join steps with “and”: hire, fire everyone, fire stream 3, send the payroll to an address, or status."
                : null}
        </p>
        {lines ? (
          <dl className="wv__rows wv__rows--first" aria-label="What each step would do">
            {lines.map((l) => (
              <div key={l.key}>
                <dt style={asked}>{l.ask}</dt>
                <dd style={answer}>
                  <span className="sl__state" data-tone={TAG[l.verdict].tone}>{TAG[l.verdict].word}</span>
                  <span>{l.text}</span>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </form>
    </div>
  );
}
