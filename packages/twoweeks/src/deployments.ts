import { getAddress, isAddress, type Address } from "viem";

/** The JSON that contracts/script/Deploy.s.sol writes to deployments/<chainId>.json. */
export interface Deployment {
  chainId: number;
  token: Address;
  twoWeeks: Address;
  hiringPolicy: Address;
  owner: Address;
  agent: Address;
  lp: Address;
  feeBps: number;
  deployBlock: bigint;
}

export function parseDeployment(raw: unknown): Deployment {
  if (!raw || typeof raw !== "object") throw new Error("deployment: not a JSON object");
  const r = raw as Record<string, unknown>;
  const addr = (k: string): Address => {
    const v = r[k];
    if (typeof v !== "string" || !isAddress(v, { strict: false })) throw new Error(`deployment: ${k} is not an address`);
    return getAddress(v);
  };
  const num = (k: string): number => {
    const v = r[k];
    const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : Number.NaN;
    if (!Number.isSafeInteger(n) || n < 0) throw new Error(`deployment: ${k} is not a whole number`);
    return n;
  };
  return {
    chainId: num("chainId"),
    token: addr("token"),
    twoWeeks: addr("twoWeeks"),
    hiringPolicy: addr("hiringPolicy"),
    owner: addr("owner"),
    agent: addr("agent"),
    lp: addr("lp"),
    feeBps: num("feeBps"),
    deployBlock: BigInt(num("deployBlock")),
  };
}
