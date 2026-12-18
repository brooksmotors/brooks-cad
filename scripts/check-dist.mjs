// Runs before app:dist. The chat needs the SDK's native claude binary; an incomplete `npm ci` (interrupted, or
// --omit=optional) leaves it out and the packaged app then fails with "Native CLI binary ... not found".
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

const bin = join("node_modules", "@anthropic-ai", `claude-agent-sdk-darwin-${process.arch}`, "claude");
if (!existsSync(bin) || !(statSync(bin).mode & 0o111)) {
  console.error(`app:dist stopped: ${bin} missing or not executable. Run \`npm ci\` (without --omit=optional) and wait for it to finish.`);
  process.exit(1);
}
console.log("check-dist: native claude binary present");
