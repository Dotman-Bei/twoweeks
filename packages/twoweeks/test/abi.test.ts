import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hiringPolicyAbi, twoWeeksAbi } from "../src/abi";

interface Param {
  type: string;
  indexed?: boolean;
  components?: readonly Param[];
}
interface Item {
  type: string;
  name?: string;
  inputs?: readonly Param[];
}

const canon = (p: Param): string =>
  p.type.startsWith("tuple") ? `(${(p.components ?? []).map(canon).join(",")})${p.type.slice(5)}` : p.type;
const sig = (i: Item): string =>
  `${i.type} ${i.name}(${(i.inputs ?? []).map((p) => `${canon(p)}${p.indexed ? " indexed" : ""}`).join(",")})`;
const sigs = (abi: readonly Item[]) =>
  new Set(abi.filter((i) => ["function", "event", "error"].includes(i.type)).map(sig));
const artifact = (name: string): Item[] =>
  (JSON.parse(readFileSync(new URL(`../../../contracts/out/${name}.sol/${name}.json`, import.meta.url), "utf8")) as { abi: Item[] }).abi;

const only = (set: Set<string>, kind: string) => new Set([...set].filter((x) => x.startsWith(`${kind} `)));

describe("SDK ABIs match the compiled contracts", () => {
  const tw = sigs(artifact("TwoWeeks"));
  const hp = sigs(artifact("HiringPolicy"));
  it("TwoWeeks: same functions and events; every SDK error exists", () => {
    const sdk = sigs(twoWeeksAbi);
    expect(only(sdk, "function")).toEqual(only(tw, "function"));
    expect(only(sdk, "event")).toEqual(only(tw, "event"));
    for (const e of only(sdk, "error")) expect(tw.has(e), e).toBe(true);
  });
  it("HiringPolicy: same functions and events; every SDK error exists here or in TwoWeeks", () => {
    const sdk = sigs(hiringPolicyAbi);
    expect(only(sdk, "function")).toEqual(only(hp, "function"));
    expect(only(sdk, "event")).toEqual(only(hp, "event"));
    for (const e of only(sdk, "error")) expect(hp.has(e) || tw.has(e), e).toBe(true);
  });
});
