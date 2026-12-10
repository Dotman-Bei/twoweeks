import type { CSSProperties } from "react";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repoUrl } from "@/lib/env";

/* The scripted run's evidence file, read at build time. The path is ../deployments/44005-run.json from web/;
   when it is absent the section points at the README's demo section and the build still passes. */
const RUN_FILE = join(process.cwd(), "..", "deployments", "44005-run.json");

interface RunStep {
  label: string;
  hash: string;
  url: string;
  status: string;
  errorName: string | null;
  detail: string;
  blockNumber: string;
}

interface Run {
  chainId: number;
  result: string;
  deployCommit: string;
  explorer: string;
  twoWeeks: string;
  hiringPolicy: string;
  /** The run's own accounting line in tUSD8, or null when the file does not carry it. */
  accounts: string | null;
  steps: RunStep[];
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

function toStep(v: unknown): RunStep | null {
  if (!isRecord(v)) return null;
  const label = str(v.label);
  const hash = str(v.hash);
  const url = str(v.url);
  const status = str(v.status);
  const blockNumber = str(v.blockNumber);
  if (!label || !hash || !url || !status || !blockNumber) return null;
  return { label, hash, url, status, errorName: str(v.errorName), detail: str(v.detail) ?? "", blockNumber };
}

/** A whole-number base-unit string (6 decimals) as tUSD8 with 6 decimals. */
function tusd8(v: unknown): string | null {
  const raw = str(v);
  if (!raw || !/^\d{1,15}$/.test(raw)) return null;
  const n = BigInt(raw);
  return `${n / 1000000n}.${String(n % 1000000n).padStart(6, "0")}`;
}

/** The run file, or null when it is missing or not in the shape this page reads. */
function readRun(): Run | null {
  if (!existsSync(RUN_FILE)) return null;
  try {
    const raw: unknown = JSON.parse(readFileSync(RUN_FILE, "utf8"));
    if (!isRecord(raw) || !isRecord(raw.deployment) || !Array.isArray(raw.steps)) return null;
    const steps = raw.steps.map(toStep).filter((s): s is RunStep => s !== null);
    const chainId = typeof raw.chainId === "number" ? raw.chainId : null;
    const result = str(raw.result);
    const deployCommit = str(raw.deployCommit);
    const explorer = str(raw.explorer);
    const twoWeeks = str(raw.deployment.twoWeeks);
    const hiringPolicy = str(raw.deployment.hiringPolicy);
    if (chainId === null || !result || !deployCommit || !explorer || !twoWeeks || !hiringPolicy) return null;
    const t = isRecord(raw.totals) ? raw.totals : null;
    const deposits = t ? tusd8(t.deposits) : null;
    const paid = t ? tusd8(t.paid) : null;
    const refunds = t ? tusd8(t.refunds) : null;
    const accounts = deposits && paid && refunds ? `Deposits ${deposits} tUSD8 = ${paid} paid + ${refunds} refunded` : null;
    return { chainId, result, deployCommit, explorer, twoWeeks, hiringPolicy, accounts, steps };
  } catch {
    return null;
  }
}

interface Row {
  key: string;
  tone: "bad" | "warn" | "good";
  word: string;
  text: string;
  block: string;
  hash: string;
  url: string;
}

const streamOf = (label: string): string => /#(\d+)/.exec(label)?.[1] ?? "";

/** The key transactions in the run's own order, each in one plain line. Only what the file shows is claimed. */
function keyRows(steps: RunStep[]): Row[] {
  const rows: Row[] = [];
  let strike = 0;
  for (const s of steps) {
    const base = { key: s.hash, block: s.blockNumber, hash: s.hash, url: s.url };
    if (s.status === "reverted" && s.errorName === "BelowGuarantee") {
      rows.push({ ...base, tone: "bad", word: "Failed", text: "BelowGuarantee: the owner tried to reclaim a whole deposit. That money is the worker's notice pay." });
    } else if (s.status === "reverted" && s.errorName === "NotEmployer") {
      rows.push({ ...base, tone: "bad", word: "Failed", text: `NotEmployer: the agent called reclaim on stream ${streamOf(s.label)} directly. Only the policy is its employer.` });
    } else if (s.status === "refused") {
      strike += 1;
      const code = /^Refused (\w+):/.exec(s.detail)?.[1] ?? "";
      const why =
        code === "NotPermitted"
          ? "NotPermitted: the agent tried to sweep the policy's funds. Only the owner can."
          : code === "RateAboveCap"
            ? "RateAboveCap: the agent tried to hire above its pay-rate cap."
            : code === "NoticeBelowMin"
              ? "NoticeBelowMin: the agent tried to hire with too little notice."
              : `${code}: the agent's request was refused.`;
      const tail = strike >= 3 ? `Strike ${strike}, agent frozen.` : `Strike ${strike}.`;
      rows.push({ ...base, tone: "warn", word: "Refused", text: `${why} ${tail}` });
    } else if (s.status === "ok" && /^ada advance /.test(s.label)) {
      const amount = /advance ([\d.]+)/.exec(s.label)?.[1] ?? "";
      rows.push({ ...base, tone: "good", word: "Ok", text: `Ada drew ${amount} tUSD8 of her guaranteed notice pay at once.` });
    }
  }
  return rows;
}

const short = (s: string): string => `${s.slice(0, 6)}…${s.slice(-4)}`;
const TAP: CSSProperties = { display: "inline-flex", alignItems: "center", minHeight: 44 };
/* a 44px target that takes 28px of a 56px row: its box overlaps the row's own padding */
const ROWTAP: CSSProperties = { ...TAP, marginBlock: -8 };

/** Proof on Aevum: the scripted run's key transactions, each one linked to the explorer. */
export function Proof() {
  const run = readRun();
  const rows = run ? keyRows(run.steps) : [];
  const readmeDemo = `${repoUrl}#demo`;

  if (!run || rows.length === 0) {
    return (
      <section className="section" id="proof" aria-labelledby="proof-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="proof-h">
              Proof on Aevum testnet. <span className="muted">Every claim has a transaction.</span>
            </h2>
            <p>The scripted run&rsquo;s transactions are listed in the demo section of the README.</p>
          </div>
          <a className="link" style={TAP} href={readmeDemo} target="_blank" rel="noreferrer">Read the demo section</a>
        </div>
      </section>
    );
  }

  return (
    <section className="section" id="proof" style={{ "--hm": 2 } as CSSProperties} aria-labelledby="proof-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="proof-h">
            Proof on Aevum testnet
          </h2>
          <p>
            The scripted run ended {run.result} with {run.steps.length} transactions on chain {run.chainId}. Failed rows were mined and reverted on purpose.
          </p>
        </div>
        <div className="ui ui-panel ui-win af" data-visual role="region" aria-label="Key transactions of the scripted run">
          <div className="ui-win__bar">
            <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="ui-win__crumb">Run <i>/</i> <b>Aevum testnet</b></span>
            <span className="ui-spacer" />
            <span className="sl__count">{rows.length} of {run.steps.length} transactions</span>
          </div>
          <ol className="af__rows">
            {rows.map((r) => (
              <li key={r.key} className="af__row" data-tone={r.tone}>
                <span className="af__tone">{r.word}</span>
                <p className="af__text">{r.text}</p>
                <span className="af__block">Block {r.block}</span>
                <a className="af__tx link m-link--bare" style={ROWTAP} href={r.url} target="_blank" rel="noreferrer">{short(r.hash)}</a>
              </li>
            ))}
          </ol>
          <div className="af__foot">
            <a className="link m-link--bare" style={TAP} href={`${run.explorer}/address/${run.twoWeeks}`} target="_blank" rel="noreferrer">TwoWeeks {short(run.twoWeeks)}</a>
            <a className="link m-link--bare" style={TAP} href={`${run.explorer}/address/${run.hiringPolicy}`} target="_blank" rel="noreferrer">HiringPolicy {short(run.hiringPolicy)}</a>
            {run.accounts ? <p className="wv__label" style={{ margin: 0 }}>{run.accounts}</p> : null}
            <span className="ui-spacer" />
            <a className="link m-link--bare" style={TAP} href={readmeDemo} target="_blank" rel="noreferrer">Read all {run.steps.length} transactions</a>
          </div>
        </div>
      </div>
    </section>
  );
}
