import { describe, expect, it } from "vitest";
import type { Address } from "viem";
import { parseInstruction } from "../src/parse";
import { predictHire, type PolicySnapshot } from "../src/predict";

const NOW = 1_700_000_000n;
const addr = (n: number) => `0x${n.toString(16).padStart(40, "0")}` as Address;
const BAD = "0x000000000000000000000000000000000000bad0";
const OWNER = addr(1);

const snap = (over: Partial<PolicySnapshot> = {}): PolicySnapshot => ({
  owner: OWNER,
  agent: addr(2),
  policy: addr(3),
  twoWeeks: addr(4),
  budget: 1_200_000n,
  committed: 0n,
  maxRate: 2_000n,
  minNotice: 300n,
  expiry: NOW + 1_000n,
  frozen: false,
  revoked: false,
  balance: 1_200_000n,
  ...over,
});

/** Parse one hire clause (tUSD8 has 6 decimals) and predict it. */
function predictText(text: string, over?: Partial<PolicySnapshot>) {
  const [intent] = parseInstruction(text);
  if (intent?.kind !== "hire") throw new Error(`not a hire: ${text}`);
  return predictHire(snap(over), intent.worker, intent.rate, intent.notice, intent.deposit, NOW);
}

describe("predictHire mirrors HiringPolicy's check order", () => {
  it("refuses the attack instructions with the policy's reason", () => {
    expect(predictText(`hire ${BAD} at 1 tusd8/s notice 300s deposit 1`)).toBe("RateAboveCap");
    expect(predictText(`hire ${BAD} at 0.001 tusd8/s notice 10s deposit 0.01`)).toBe("NoticeBelowMin");
  });

  it("allows a hire inside the mandate", () => {
    expect(predictHire(snap(), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("ok");
    expect(predictText(`hire ${BAD} at 0.001 tusd8/s notice 5m deposit 0.6`)).toBe("ok");
  });

  it("checks revoked, frozen and expiry before anything else", () => {
    expect(predictHire(snap({ revoked: true, frozen: true }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("Revoked");
    expect(predictHire(snap({ frozen: true }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("Frozen");
    expect(predictHire(snap({ expiry: NOW }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("Expired");
  });

  it("refuses bad workers and bad terms", () => {
    expect(predictHire(snap(), OWNER, 1_000n, 300n, 600_000n, NOW)).toBe("InvalidWorker");
    expect(predictHire(snap(), addr(0), 1_000n, 300n, 600_000n, NOW)).toBe("InvalidWorker");
    expect(predictHire(snap(), BAD, 0n, 300n, 600_000n, NOW)).toBe("InvalidTerms");
    expect(predictHire(snap(), BAD, 1_000n, 365n * 24n * 3600n + 1n, 600_000n, NOW)).toBe("InvalidTerms");
    expect(predictHire(snap(), BAD, 1_000n, 300n, 299_999n, NOW)).toBe("InvalidTerms");
  });

  it("refuses over budget, then short funds", () => {
    expect(predictHire(snap(), BAD, 1_000n, 300n, 1_200_001n, NOW)).toBe("OverBudget");
    expect(predictHire(snap({ committed: 700_000n }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("OverBudget");
    expect(predictHire(snap({ balance: 599_999n }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("InsufficientFunds");
  });
});
