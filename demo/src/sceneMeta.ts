// What each footage slot will hold (storyboard labels only; the narration words come from the script JSON).
export type Meta = { title: string; slot: string; chip?: string };

export const META: Record<string, Meta> = {
  S1: { title: "The problem", slot: "/ landing hero, slow scroll", chip: "live site: twoweeks-rust.vercel.app" },
  S2: { title: "The idea", slot: "/ how it works: hire → stream → notice → advance → settle" },
  S3: { title: "The app reads the chain", slot: "/app: 3 streams, agent card (3 of 3 strikes, Frozen)", chip: "recorded run · Aevum testnet 44005" },
  S4: {
    title: "Money shot: the owner cannot reclaim the notice reserve",
    slot: "README step-5 row (Failed BelowGuarantee) → explorer tx 0x49cde6…c884 (failed, method reclaim, revert data 0x2111fd34…) → TwoWeeks.sol line 66",
    chip: "0x2111fd34 = BelowGuarantee(uint256), from the contract source",
  },
  S5: { title: "The prompt injection", slot: "explorer tx 0x8a9177…fe7 (NotEmployer) → app console: Simulate a payroll redirect → Refused", chip: "recorded run · Aevum testnet 44005" },
  S6: { title: "Refusals, strikes, freeze", slot: "/app audit feed: Refusals filter, Frozen badge, 3 of 3", chip: "recorded run · Aevum testnet 44005" },
  S7: { title: "Ada draws her notice pay", slot: "explorer tx 0x28bb48…bdf3 (advance, 0.243 tUSD8, Success) → feed row → pool card", chip: "recorded run · Aevum testnet 44005" },
  S8: { title: "Rerun it free on a fork", slot: "terminal: bash scripts/e2e-fork.sh → conservation check → E2E PASS", chip: "fork run, sped up" },
  S9: { title: "Documentation", slot: "GitHub README: flowchart, addresses table, deploy commit" },
  S10: { title: "Close", slot: "outro card: repo + QR, live app, Payroll and Vesting · Aevum testnet 44005" },
};
