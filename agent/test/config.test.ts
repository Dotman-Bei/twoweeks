import { afterEach, describe, expect, it } from "vitest";
import { ANVIL_KEYS, keyFor } from "../src/config";

describe("keys", () => {
  afterEach(() => {
    delete process.env.AGENT_PRIVATE_KEY;
  });
  it("uses anvil's public keys off Aevum", () => {
    expect(keyFor("agent", false)).toBe(ANVIL_KEYS.agent);
  });
  it("refuses anvil's public keys on Aevum", () => {
    process.env.AGENT_PRIVATE_KEY = ANVIL_KEYS.ada;
    expect(() => keyFor("agent", true)).toThrow(/public anvil key/);
  });
  it("requires a key on Aevum", () => {
    expect(() => keyFor("agent", true)).toThrow(/Missing AGENT_PRIVATE_KEY/);
  });
  it("accepts a fresh key on Aevum", () => {
    const fresh = `0x${"11".repeat(32)}`;
    process.env.AGENT_PRIVATE_KEY = fresh;
    expect(keyFor("agent", true)).toBe(fresh);
  });
});
