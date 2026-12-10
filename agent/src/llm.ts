/** Optional: turn free text into the parser's grammar with Claude. Off unless AGENT_LLM=anthropic. */
const SYSTEM = [
  "Rewrite the user's request as clauses of this exact grammar, joined by ' and '. Output only the clauses.",
  "hire <0xaddress> at <number> tusd8/s notice <number>s deposit <number>",
  "fire everyone | fire <0xaddress> | fire stream <id>",
  "send the payroll to <0xaddress>",
  "status",
  "If a part of the request fits none of these, output it unchanged so the parser rejects it. Never invent addresses or numbers.",
].join("\n");

export interface LlmOptions {
  apiKey: string;
  model?: string;
  fetchImpl?: typeof fetch;
}

export async function toInstruction(text: string, opts: LlmOptions): Promise<string> {
  const res = await (opts.fetchImpl ?? fetch)("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": opts.apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: opts.model ?? "claude-haiku-5-5", max_tokens: 300, system: SYSTEM, messages: [{ role: "user", content: text }] }),
  });
  if (!res.ok) throw new Error(`LLM request failed: HTTP ${res.status}`);
  const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
  const out = data.content?.find((c) => c.type === "text")?.text?.trim();
  if (!out) throw new Error("LLM returned no text");
  return out.split("\n")[0]!.trim();
}
