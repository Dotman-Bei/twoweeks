import { describe, expect, it } from "vitest";
import { chunkRanges, describeEvent } from "../src/feed";

describe("audit feed", () => {
  it("chunks getLogs ranges at ≤1000 blocks", () => {
    expect(chunkRanges(0n, 2500n)).toEqual([
      [0n, 999n],
      [1000n, 1999n],
      [2000n, 2500n],
    ]);
    expect(chunkRanges(5n, 4n)).toEqual([]);
    expect(() => chunkRanges(0n, 10n, 1001n)).toThrow();
  });
  it("describes a refusal in plain language", () => {
    const r = describeEvent("Refused", { agent: "0x1", action: 2, reason: 10, target: "0x2", value: 1n });
    expect(r.tone).toBe("bad");
    expect(r.text).toContain("move the policy's money out");
    expect(r.text).toContain("Only the owner can do that");
  });
  it("describes a new stream", () => {
    const r = describeEvent("StreamCreated", {
      id: 1n,
      employer: "0x0000000000000000000000000000000000000001",
      worker: "0x000000000000000000000000000000000000bAD0",
      rate: 1000n,
      notice: 300n,
      deposit: 600_000n,
    });
    expect(r.text).toBe("Stream #1 opened: 0.001 tUSD8/s to 0x0000…bAD0, 5m 0s notice, 0.6 tUSD8 in escrow.");
  });
});
