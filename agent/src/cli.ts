import { parseInstruction } from "@twoweeks/sdk";
import { connect } from "./config";
import { executeAll, printOutcome } from "./execute";
import { toInstruction } from "./llm";

const input = process.argv.slice(2).join(" ").trim();
if (!input) {
  console.error('Usage: pnpm agent "<instruction>"   e.g. pnpm agent "status"');
  process.exit(2);
}

// Rung 2, optional: the LLM only rewrites free text into the grammar. The deterministic parser and
// the HiringPolicy bounds still decide everything, exactly as without it.
let text = input;
if (process.env.AGENT_LLM === "anthropic") {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    console.error("AGENT_LLM=anthropic needs ANTHROPIC_API_KEY in agent/.env.");
    process.exit(2);
  }
  text = await toInstruction(input, { apiKey, model: process.env.AGENT_LLM_MODEL?.trim() || undefined });
  console.log(`LLM → "${text}"`);
}

const ctx = await connect(["agent"]);
const outcomes = await executeAll(ctx, parseInstruction(text));
for (const o of outcomes) printOutcome(o);
