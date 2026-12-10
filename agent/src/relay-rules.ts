import { isHex, type Hex } from "viem";

export type RelayRequest =
  | { kind: "withdraw"; streamId: bigint }
  | { kind: "advanceWithSig"; streamId: bigint; amount: bigint; deadline: bigint; v: number; r: Hex; s: Hex };

const uint = (v: unknown, name: string): bigint => {
  if (typeof v !== "string" || !/^\d{1,78}$/.test(v)) throw new Error(`${name} must be a decimal string`);
  return BigInt(v);
};
const word = (v: unknown, name: string): Hex => {
  if (typeof v !== "string" || !isHex(v) || v.length !== 66) throw new Error(`${name} must be 32 bytes of hex`);
  return v;
};

/** The relayer only ever sends these two calls, to the deployment's TwoWeeks, nothing else. */
export function parseRelayRequest(body: unknown): RelayRequest {
  if (!body || typeof body !== "object") throw new Error("body must be a JSON object");
  const b = body as Record<string, unknown>;
  if (b.kind === "withdraw") return { kind: "withdraw", streamId: uint(b.streamId, "streamId") };
  if (b.kind === "advanceWithSig") {
    const v = Number(b.v);
    if (v !== 27 && v !== 28) throw new Error("v must be 27 or 28");
    return { kind: "advanceWithSig", streamId: uint(b.streamId, "streamId"), amount: uint(b.amount, "amount"), deadline: uint(b.deadline, "deadline"), v, r: word(b.r, "r"), s: word(b.s, "s") };
  }
  throw new Error("kind must be withdraw or advanceWithSig");
}

/** At most `limit` relayed txs per UTC day (per process). */
export class DailyLimit {
  private day = "";
  private count = 0;
  constructor(private readonly limit: number) {}
  take(now: Date = new Date()): boolean {
    const d = now.toISOString().slice(0, 10);
    if (d !== this.day) {
      this.day = d;
      this.count = 0;
    }
    if (this.count >= this.limit) return false;
    this.count += 1;
    return true;
  }
}
