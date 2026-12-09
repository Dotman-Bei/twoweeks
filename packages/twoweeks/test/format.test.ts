import { describe, expect, it } from "vitest";
import { formatDuration, formatTusd8, parseTusd8, shortAddress } from "../src/format";

describe("format", () => {
  it("formats tUSD8", () => {
    expect(formatTusd8(310_000n)).toBe("0.31");
    expect(formatTusd8(1_000_000n)).toBe("1");
    expect(formatTusd8(0n)).toBe("0");
    expect(formatTusd8(1_234_567n, 2)).toBe("1.23");
  });
  it("parses tUSD8", () => {
    expect(parseTusd8("0.001")).toBe(1000n);
    expect(parseTusd8(" 1 ")).toBe(1_000_000n);
    expect(parseTusd8("0.01")).toBe(10_000n);
  });
  it("formats durations", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(300)).toBe("5m 0s");
    expect(formatDuration(3700)).toBe("1h 1m");
    expect(formatDuration(1_209_600n)).toBe("14d 0h");
    expect(formatDuration(-5)).toBe("0s");
  });
  it("shortens addresses", () => {
    expect(shortAddress("0x000000000000000000000000000000000000bAD0")).toBe("0x0000…bAD0");
  });
});
