import { erc20Abi } from "@aevum-kit/aevum";
import { formatEther } from "viem";
import { formatTusd8 } from "@twoweeks/sdk";
import { connect, type Role } from "./config";
import { printOutcome, send } from "./execute";

const ctx = await connect();
const owner = ctx.account("owner").address;
const roles: Role[] = ["lp", "ada", "ben", "agent"];
for (const role of roles) {
  const who = ctx.account(role).address;
  const t = await ctx.publicClient.readContract({ address: ctx.deployment.token, abi: erc20Abi, functionName: "balanceOf", args: [who] });
  if (t > 0n) {
    printOutcome(await send(ctx, role, `${role} returns ${formatTusd8(t)} tUSD8`, { address: ctx.deployment.token, abi: erc20Abi, functionName: "transfer", args: [owner, t] }));
  }
  const gasPrice = await ctx.publicClient.getGasPrice();
  const reserve = (gasPrice * 21_000n * 12n) / 10n;
  const native = await ctx.publicClient.getBalance({ address: who });
  if (native > reserve) {
    const value = native - reserve;
    const wallet = ctx.wallet(role);
    const hash = await wallet.sendTransaction({ to: owner, value, gas: 21_000n, gasPrice, type: "legacy" });
    await ctx.publicClient.waitForTransactionReceipt({ hash, timeout: 60_000 });
    console.log(`${role} returns ${formatEther(value)} native · ${hash}`);
  }
}
console.log("RECYCLE DONE");
