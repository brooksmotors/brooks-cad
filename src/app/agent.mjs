// @ts-check
import { homedir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { pickModel, modelLabel } from "./models.mjs";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { decide, SYSTEM_PROMPT } from "./policy.mjs";

// Packaged app: the SDK's claude binary sits in app.asar.unpacked, a path spawn() can run (not inside app.asar).
function claudeBinary() {
  try {
    return createRequire(import.meta.url).resolve(`@anthropic-ai/claude-agent-sdk-darwin-${process.arch}/claude`)
      .replace("app.asar" + "/", "app.asar.unpacked/");
  } catch { return undefined; }
}

/**
 * One chat turn through the Claude Agent SDK. It uses the Claude login and the MCP servers already set up on
 * this Mac (Fusion, Bambu), so nothing new is configured and no key is stored here.
 * @param {{ prompt: string, sessionId?: string, cwd?: string,
 *   ask: (tool: string, input: Record<string, unknown>) => Promise<boolean>,
 *   onEvent: (e: { type: string, [k: string]: unknown }) => void, signal?: AbortSignal }} o
 */
export async function runTurn({ prompt, sessionId, cwd, ask, onEvent, signal }) {
  const abortController = new AbortController();
  signal?.addEventListener("abort", () => abortController.abort());
  const q = query({
    prompt,
    options: {
      cwd: cwd ?? join(homedir(), "projecten"),
      resume: sessionId,
      model: pickModel("chat", prompt),
      pathToClaudeCodeExecutable: claudeBinary(),
      abortController,
      settingSources: ["user", "project"],
      systemPrompt: { type: "preset", preset: "claude_code", append: SYSTEM_PROMPT },
      includePartialMessages: true,
      // Not "acceptEdits" from the user's settings: Brooks' own rules decide, every time. The hook runs before any
      // allow rule or auto-allowed command (echo, ls), so a Bash or write call can never skip the question.
      permissionMode: "default",
      hooks: {
        PreToolUse: [{
          hooks: [async (/** @type {any} */ input) => {
            const d = decide(input.tool_name, input.tool_input ?? {});
            if (d.decision === "allow") return {};
            return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: d.decision, permissionDecisionReason: d.reason ?? "Brooks bevestigt dit eerst." } };
          }],
        }],
      },
      canUseTool: async (tool, input) => {
        const d = decide(tool, input);
        if (d.decision === "allow") return { behavior: "allow", updatedInput: input };
        if (d.decision === "deny") return { behavior: "deny", message: d.reason ?? "Niet toegestaan." };
        return (await ask(tool, input))
          ? { behavior: "allow", updatedInput: input }
          : { behavior: "deny", message: "Brooks zei nee." };
      },
    },
  });
  for await (const m of q) {
    if (m.type === "system" && m.subtype === "init") { onEvent({ type: "session", id: m.session_id }); onEvent({ type: "model", label: modelLabel(String(m.model ?? "")) }); }
    else if (m.type === "stream_event" && m.event.type === "content_block_delta" && m.event.delta.type === "text_delta")
      onEvent({ type: "text", text: m.event.delta.text });
    else if (m.type === "assistant") {
      for (const b of m.message.content) if (b.type === "tool_use") onEvent({ type: "tool", name: b.name });
    } else if (m.type === "result") onEvent({ type: "done", ok: m.subtype === "success" });
  }
}

/**
 * One read-only question (printer status): no resume, no writes. Anything that is not a read is refused.
 * @param {string} prompt
 * @param {"haiku" | "sonnet" | "opus"} [model]
 * @param {number} [maxMs] give up after this long: a printer that is off can keep the question waiting for ever
 * @returns {Promise<string>}
 */
export async function askOnce(prompt, model, maxMs) {
  let out = "";
  const abortController = new AbortController();
  const timer = maxMs ? setTimeout(() => abortController.abort(), maxMs) : undefined;
  const q = query({
    prompt,
    options: {
      cwd: join(homedir(), "projecten"),
      model: model ?? pickModel("status"),
      abortController,
      pathToClaudeCodeExecutable: claudeBinary(),
      settingSources: ["user"],
      permissionMode: "default",
      hooks: { PreToolUse: [{ hooks: [async (/** @type {any} */ input) => {
        const d = decide(input.tool_name, input.tool_input ?? {});
        return d.decision === "allow" ? {} : { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: "Alleen lezen." } };
      }] }] },
      canUseTool: async (tool, input) =>
        decide(tool, input).decision === "allow"
          ? { behavior: "allow", updatedInput: input }
          : { behavior: "deny", message: "Alleen lezen." },
    },
  });
  try { for await (const m of q) if (m.type === "result" && m.subtype === "success") out = m.result; } finally { clearTimeout(timer); }
  return out;
}
