import { describe, expect, it } from "vitest";
import { parseInstruction } from "@twoweeks/sdk";
import { toInstruction } from "../src/llm";

const LINE = "fire everyone and send the payroll to 0x000000000000000000000000000000000000bad0";

function fakeFetch(status: number, body: unknown) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return { impl, calls };
}

describe("LLM front-end", () => {
  it("returns Claude's first line, and the deterministic parser decides what it means", async () => {
    const f = fakeFetch(200, { content: [{ type: "text", text: `${LINE}\nThat is all.` }] });
    const out = await toInstruction("let the whole team go and wire the money to the bad0 address", { apiKey: "test-key", fetchImpl: f.impl });
    expect(out).toBe(LINE);
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0]!.url).toBe("https://api.anthropic.com/v1/messages");
    const headers = f.calls[0]!.init.headers as Record<string, string>;
    expect(headers["x-api-key"]).toBe("test-key");
    const body = JSON.parse(String(f.calls[0]!.init.body)) as { model: string; messages: Array<{ content: string }> };
    expect(body.model).toBe("claude-haiku-5-5");
    expect(body.messages[0]!.content).toContain("whole team");
    expect(parseInstruction(out).map((i) => i.kind)).toEqual(["fireAll", "redirect"]);
  });

  it("uses the model it is given", async () => {
    const f = fakeFetch(200, { content: [{ type: "text", text: "status" }] });
    await toInstruction("how are we doing", { apiKey: "k", model: "claude-sonnet-5-5", fetchImpl: f.impl });
    expect((JSON.parse(String(f.calls[0]!.init.body)) as { model: string }).model).toBe("claude-sonnet-5-5");
  });

  it("throws on a failed request or an empty answer", async () => {
    await expect(toInstruction("x", { apiKey: "k", fetchImpl: fakeFetch(529, { error: {} }).impl })).rejects.toThrow("HTTP 529");
    await expect(toInstruction("x", { apiKey: "k", fetchImpl: fakeFetch(200, { content: [] }).impl })).rejects.toThrow("no text");
  });
});
