import { describe, expect, it } from "vitest";
import { advanceFee, safeAdvanceAmount, streamView, type StreamData } from "../src/math";

const t0 = 1_700_000_000n;
const base: StreamData = {
  employer: "0x0000000000000000000000000000000000000001",
  worker: "0x0000000000000000000000000000000000000002",
  rate: 1000n,
  deposit: 600_000n,
  collected: 0n,
  owed: 0n,
  start: t0,
  notice: 300n,
  stopAt: 0n,
};

describe("streamView", () => {
  it("running stream at +10", () => {
    const v = streamView(base, t0 + 10n);
    expect(v.accrued).toBe(10_000n);
    expect(v.pending).toBe(10_000n);
    expect(v.guaranteedEnd).toBe(t0 + 310n);
    expect(v.guaranteedPay).toBe(300_000n);
    expect(v.reclaimable).toBe(290_000n);
    expect(v.advanceCapacity).toBe(300_000n);
    expect(v.end).toBe(t0 + 600n);
  });
  it("after notice at +10 (refund taken)", () => {
    const v = streamView({ ...base, deposit: 310_000n, stopAt: t0 + 310n }, t0 + 10n);
    expect(v.end).toBe(t0 + 310n);
    expect(v.guaranteedPay).toBe(300_000n);
    expect(v.reclaimable).toBe(0n);
    expect(v.noticeGiven).toBe(true);
  });
  it("escrow running down at +400", () => {
    expect(streamView(base, t0 + 400n).guaranteedPay).toBe(200_000n);
  });
  it("dust after depletion", () => {
    expect(streamView({ ...base, deposit: 600_500n }, t0 + 700n).reclaimable).toBe(500n);
  });
  it("exactly funded direct stream has nothing to reclaim", () => {
    expect(streamView({ ...base, rate: 500n, deposit: 150_000n }, t0 + 5n).reclaimable).toBe(0n);
  });
  it("outstanding advance lien", () => {
    const v = streamView({ ...base, deposit: 310_000n, stopAt: t0 + 310n, collected: 10_000n, owed: 250_000n }, t0 + 110n);
    expect(v.pending).toBe(100_000n);
    expect(v.toPool).toBe(100_000n);
    expect(v.toWorker).toBe(0n);
    expect(v.advanceCapacity).toBe(50_000n);
  });
  it("ended stream", () => {
    const v = streamView(base, t0 + 1000n);
    expect(v.ended).toBe(true);
    expect(v.accrued).toBe(600_000n);
    expect(v.guaranteedPay).toBe(0n);
  });
});

describe("fees and margin", () => {
  it("advanceFee rounds up", () => {
    expect(advanceFee(250_000n, 100)).toBe(2_500n);
    expect(advanceFee(150n, 100)).toBe(2n);
    expect(advanceFee(100n, 100)).toBe(1n);
    expect(advanceFee(1n, 100)).toBe(1n);
  });
  it("safeAdvanceAmount keeps 30 s of margin and never goes negative", () => {
    expect(safeAdvanceAmount(300_000n, 1000n)).toBe(270_000n);
    expect(safeAdvanceAmount(20_000n, 1000n)).toBe(0n);
  });
});
