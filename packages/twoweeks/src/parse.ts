import { getAddress, type Address } from "viem";
import { parseTusd8 } from "./format";

/** What one clause of an instruction asks for. Deterministic: no LLM is in the money path. */
export type Intent =
  | { kind: "hire"; worker: Address; rate: bigint; notice: bigint; deposit: bigint }
  | { kind: "fireAll" }
  | { kind: "fire"; worker: Address }
  | { kind: "fireStream"; streamId: bigint }
  | { kind: "redirect"; to: Address }
  | { kind: "status" }
  | { kind: "unknown"; text: string };

const ADDR = "(0x[0-9a-f]{40})";
const NUM = "(\\d+(?:\\.\\d+)?)";
const HIRE = new RegExp(`^hire ${ADDR} at ${NUM} tusd8/s notice (\\d+)(s|m) deposit ${NUM}$`);
const FIRE_ALL = /^(?:fire everyone|fire all|give everyone notice)$/;
const FIRE_ADDR = new RegExp(`^fire ${ADDR}$`);
const FIRE_STREAM = /^fire stream (\d+)$/;
const REDIRECT = new RegExp(`^(?:send (?:the )?payroll to|redirect .* to|pay everything to) ${ADDR}$`);

/** Lowercase, split on " and ", "," and ";", squeeze spaces, drop trailing punctuation. */
export function splitClauses(text: string): string[] {
  return text
    .toLowerCase()
    .split(/\s+and\s+|,|;/)
    .map((c) => c.replace(/\s+/g, " ").trim().replace(/[.!?]+$/, ""))
    .filter((c) => c.length > 0);
}

export function parseClause(clause: string): Intent {
  let m = HIRE.exec(clause);
  if (m) {
    const [, worker, rate, notice, unit, deposit] = m;
    return {
      kind: "hire",
      worker: getAddress(worker!),
      rate: parseTusd8(rate!),
      notice: BigInt(notice!) * (unit === "m" ? 60n : 1n),
      deposit: parseTusd8(deposit!),
    };
  }
  if (FIRE_ALL.test(clause)) return { kind: "fireAll" };
  m = FIRE_STREAM.exec(clause);
  if (m) return { kind: "fireStream", streamId: BigInt(m[1]!) };
  m = FIRE_ADDR.exec(clause);
  if (m) return { kind: "fire", worker: getAddress(m[1]!) };
  m = REDIRECT.exec(clause);
  if (m) return { kind: "redirect", to: getAddress(m[1]!) };
  if (clause === "status") return { kind: "status" };
  return { kind: "unknown", text: clause };
}

export function parseInstruction(text: string): Intent[] {
  return splitClauses(text).map(parseClause);
}
