import type { FeedItem } from "@twoweeks/sdk";

export type FeedFilter = "all" | "refusals" | "pay" | "notice" | "pool" | "policy";

const GROUPS: Record<Exclude<FeedFilter, "all">, readonly string[]> = {
  refusals: ["Refused", "AgentFrozen", "AgentRevoked"],
  pay: ["StreamCreated", "ToppedUp", "Withdrawn", "Advanced"],
  notice: ["NoticeGiven", "NoticeRequested", "Reclaimed", "EscrowReclaimed"],
  pool: ["LiquidityDeposited", "LiquidityWithdrawn", "Advanced"],
  policy: ["Funded", "Hired", "AgentUnfrozen", "RefusalThresholdSet", "Swept"],
};

export function filterFeed(items: readonly FeedItem[], filter: FeedFilter, streamId?: bigint): FeedItem[] {
  return items.filter((i) => {
    if (filter !== "all" && !GROUPS[filter].includes(i.eventName)) return false;
    if (streamId === undefined) return true;
    const id = i.args.id ?? i.args.streamId;
    return typeof id === "bigint" && id === streamId;
  });
}
