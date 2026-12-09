import { describe, expect, it } from "vitest";
import { REASONS, hiringPolicyAbi, twoWeeksAbi } from "../src/abi";
import { explainError, explainReason } from "../src/errors";

describe("plain-language errors", () => {
  it("explains every contract error", () => {
    for (const item of [...twoWeeksAbi, ...hiringPolicyAbi]) {
      if (item.type !== "error") continue;
      expect(explainError(item.name).startsWith("The transaction failed"), item.name).toBe(false);
    }
  });
  it("explains every refusal reason", () => {
    REASONS.forEach((name, i) => {
      expect(explainReason(i).startsWith("Refused (reason"), name).toBe(false);
    });
    expect(explainReason(6)).toBe("This agent can't offer less notice than the owner allows.");
  });
  it("adds the amount where the error carries one", () => {
    expect(explainError("BelowGuarantee", [0n])).toContain("At most 0 tUSD8");
    expect(explainError("AdvanceTooLarge", [300_000n])).toContain("0.3 tUSD8");
  });
});
