import {
  createPublicClient,
  createTestClient,
  createWalletClient,
  http,
  isHex,
  type Chain,
  type Hex,
  type PublicClient,
  type Transport,
  type WalletClient,
} from "viem";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { aevumFork, aevumTestnet, isAnvilAccount, localAnvil } from "@aevum-kit/aevum";
import type { Deployment } from "@twoweeks/sdk";
import { loadDeployment } from "@twoweeks/sdk/node";

/** anvil's public dev keys (accounts 0–4). Only ever used on the fork / local anvil. */
export const ANVIL_KEYS = {
  owner: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
  agent: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
  lp: "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
  ada: "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
  ben: "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
} as const satisfies Record<string, Hex>;

export type Role = keyof typeof ANVIL_KEYS;
export const ROLES: readonly Role[] = ["owner", "agent", "lp", "ada", "ben"];
const ENV_NAME: Record<Role, string> = {
  owner: "OWNER_PRIVATE_KEY",
  agent: "AGENT_PRIVATE_KEY",
  lp: "LP_PRIVATE_KEY",
  ada: "ADA_PRIVATE_KEY",
  ben: "BEN_PRIVATE_KEY",
};

/** On Aevum (live) the key comes from agent/.env and anvil's public keys are refused. Elsewhere: anvil keys. */
export function keyFor(role: Role, live: boolean): Hex {
  if (!live) return ANVIL_KEYS[role];
  const name = ENV_NAME[role];
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`Missing ${name} in agent/.env (needed on Aevum testnet).`);
  const key = v.startsWith("0x") ? v : `0x${v}`;
  if (!isHex(key) || key.length !== 66) throw new Error(`${name} must be a 32-byte hex private key.`);
  if (isAnvilAccount(privateKeyToAccount(key).address)) throw new Error(`${name} is a public anvil key. Refused on Aevum.`);
  return key;
}

export interface Ctx {
  chain: Chain;
  chainId: number;
  live: boolean;
  rpcUrl: string;
  publicClient: PublicClient<Transport, Chain>;
  deployment: Deployment;
  account(role: Role): PrivateKeyAccount;
  wallet(role: Role): WalletClient<Transport, Chain, PrivateKeyAccount>;
}

export async function connect(roles: readonly Role[] = ROLES): Promise<Ctx> {
  const rpcUrl = process.env.RPC_URL?.trim() || aevumTestnet.rpcUrls.default.http[0];
  const chainId = await createPublicClient({ transport: http(rpcUrl) }).getChainId();
  const expected = process.env.CHAIN_ID?.trim();
  if (expected && Number(expected) !== chainId) throw new Error(`The RPC is chain ${chainId} but CHAIN_ID is ${expected}.`);
  const chain: Chain =
    chainId === aevumTestnet.id ? aevumTestnet : chainId === aevumFork.id ? aevumFork : { ...localAnvil, id: chainId };
  const live = chainId === aevumTestnet.id;
  const publicClient = createPublicClient({ chain, transport: http(rpcUrl, { retryCount: 3 }), pollingInterval: 1_000 });
  const deployment = loadDeployment(chainId);
  const accounts = new Map<Role, PrivateKeyAccount>();
  for (const role of roles) accounts.set(role, privateKeyToAccount(keyFor(role, live)));
  const expectedRole: Partial<Record<Role, string>> = { owner: deployment.owner, agent: deployment.agent, lp: deployment.lp };
  for (const [role, acct] of accounts) {
    const want = expectedRole[role];
    if (want && want.toLowerCase() !== acct.address.toLowerCase()) {
      throw new Error(`The ${role} key (${acct.address}) is not the deployment's ${role} (${want}).`);
    }
  }
  const account = (role: Role): PrivateKeyAccount => {
    const a = accounts.get(role);
    if (!a) throw new Error(`Role ${role} was not loaded.`);
    return a;
  };
  const wallets = new Map<Role, WalletClient<Transport, Chain, PrivateKeyAccount>>();
  const wallet = (role: Role) => {
    let w = wallets.get(role);
    if (!w) {
      w = createWalletClient({ account: account(role), chain, transport: http(rpcUrl, { retryCount: 0 }) });
      wallets.set(role, w);
    }
    return w;
  };
  return { chain, chainId, live, rpcUrl, publicClient, deployment, account, wallet };
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function chainNow(ctx: Ctx): Promise<bigint> {
  return (await ctx.publicClient.getBlock({ blockTag: "latest" })).timestamp;
}

/** Live: wait real seconds (polling chain time). Fork/local: jump the clock and mine a block. */
export async function waitSeconds(ctx: Ctx, seconds: number): Promise<void> {
  if (seconds <= 0) return;
  if (ctx.live) {
    const target = (await chainNow(ctx)) + BigInt(seconds);
    while ((await chainNow(ctx)) < target) await sleep(5_000);
    return;
  }
  const test = createTestClient({ mode: "anvil", chain: ctx.chain, transport: http(ctx.rpcUrl) });
  await test.increaseTime({ seconds });
  await test.mine({ blocks: 1 });
}

export async function waitUntil(ctx: Ctx, timestamp: bigint): Promise<void> {
  const now = await chainNow(ctx);
  if (timestamp > now) await waitSeconds(ctx, Number(timestamp - now));
}
