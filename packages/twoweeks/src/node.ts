import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseDeployment, type Deployment } from "./deployments";

/** The repo root: the nearest folder (from `start` upward) holding pnpm-workspace.yaml. */
export function repoRoot(start: string = process.cwd()): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    const up = dirname(dir);
    if (up === dir) throw new Error("Repo root not found (no pnpm-workspace.yaml above the current folder).");
    dir = up;
  }
}

export function deploymentPath(chainId: number, root: string = repoRoot()): string {
  return join(root, "deployments", `${chainId}.json`);
}

export function loadDeployment(chainId: number, root: string = repoRoot()): Deployment {
  const p = deploymentPath(chainId, root);
  if (!existsSync(p)) throw new Error(`No deployment for chain ${chainId} at ${p}. Run contracts/script/Deploy.s.sol first.`);
  return parseDeployment(JSON.parse(readFileSync(p, "utf8")));
}
