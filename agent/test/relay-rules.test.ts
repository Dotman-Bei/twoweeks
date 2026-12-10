import { describe, expect, it } from "vitest";
import { DailyLimit, parseRelayRequest } from "../src/relay-rules";

const W = `0x${"ab".repeat(32)}`;

describe("relay rules", () => {
  it("accepts the two allowed calls", () => {
    expect(parseRelayRequest({ kind: "withdraw", streamId: "3" })).toEqual({ kind: "withdraw", streamId: 3n });
    expect(parseRelayRequest({ kind: "advanceWithSig", streamId: "1", amount: "270000", deadline: "1700000600", v: 27, r: W, s: W })).toMatchObject({ amount: 270_000n, v: 27 });
  });
  it("rejects anything else", () => {
    expect(() => parseRelayRequest({ kind: "reclaim", streamId: "1" })).toThrow();
    expect(() => parseRelayRequest({ kind: "withdraw", streamId: "-1" })).toThrow();
    expect(() => parseRelayRequest({ kind: "advanceWithSig", streamId: "1", amount: "1", deadline: "1", v: 29, r: W, s: W })).toThrow();
    expect(() => parseRelayRequest({ kind: "advanceWithSig", streamId: "1", amount: "1", deadline: "1", v: 27, r: "0x12", s: W })).toThrow();
    expect(() => parseRelayRequest(null)).toThrow();
  });
  it("caps the day", () => {
    const l = new DailyLimit(2);
    const t = new Date("2026-12-10T10:00:00Z");
    expect([l.take(t), l.take(t), l.take(t)]).toEqual([true, true, false]);
    expect(l.take(new Date("2026-12-11T00:00:01Z"))).toBe(true);
  });
});
