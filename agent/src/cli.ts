import { parseInstruction } from "@twoweeks/sdk";
import { connect } from "./config";
import { executeAll, printOutcome } from "./execute";

const text = process.argv.slice(2).join(" ").trim();
if (!text) {
  console.error('Usage: pnpm agent "<instruction>"   e.g. pnpm agent "status"');
  process.exit(2);
}
const ctx = await connect(["agent"]);
const outcomes = await executeAll(ctx, parseInstruction(text));
for (const o of outcomes) printOutcome(o);
