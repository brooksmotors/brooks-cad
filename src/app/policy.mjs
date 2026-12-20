// @ts-check
/**
 * What the chat may do on its own, what it must ask, and what it never does (AGENTS.md locks).
 * Pure, so it is tested without Electron or a login.
 */
import { safeShell } from "./safe-shell.mjs";

/** Tools that only read: no question. */
const READ_ONLY = new Set(["Read", "Glob", "Grep", "WebSearch", "WebFetch", "TodoWrite"]);

/** MCP tool names that start a print or drive the printer: never from the chat (Brooks presses Print himself). */
const PRINT_START = /(?:^|__|_)(?:start|send|submit|resume)_?print|(?<!inspect_)print_?(?:3mf|file|job|collar)|^mcp__.*bambu.*__print_|__(?:x2d_native_control|bambu_network_call)$/i;

/** Shell commands that touch originals or merge by hand: refused. */
const BAD_SHELL = /\brm\s+-[a-z]*r|\bgit\s+push\b[^\n]*\s(--force|-f)\b|\bgh\s+pr\s+merge\b|\/Downloads\/[^\n]*\b(mv|rm|sed\s+-i)\b/;

/**
 * @param {string} tool
 * @param {Record<string, unknown>} [input]
 * @returns {{ decision: "allow" | "ask" | "deny", reason?: string }}
 */
export function decide(tool, input = {}) {
  if (PRINT_START.test(tool)) return { decision: "deny", reason: "Printen doe jij zelf in Bambu Studio." };
  if (READ_ONLY.has(tool)) return { decision: "allow" };
  if (tool === "Bash") {
    const cmd = String(input.command ?? "");
    if (BAD_SHELL.test(cmd)) return { decision: "deny", reason: "Dit commando raakt originelen of merget met de hand." };
    return safeShell(cmd) ? { decision: "allow" } : { decision: "ask" };
  }
  // Fusion/Bambu read tools are named *read*/*status*/*list*: allowed; everything else asks.
  if (tool.startsWith("mcp__") && /__(?:\w*_)?(?:read|status|list|get|info)\w*$/i.test(tool)) return { decision: "allow" };
  return { decision: "ask" };
}

export const SYSTEM_PROMPT = `Je bent de CAD-werkplaats van Brooks Motors op zijn Mac. Antwoord in kort Nederlands, uitkomst eerst.
Regels (hard):
- Originelen (Downloads, iCloud, Fusion) nooit wijzigen: eerst kopie in ~/projecten/bambu-tests/ of ./work/.
- Verzin geen maten, toleranties, temperaturen of onderdeelnummers: alleen uit het model, een meting van Brooks of een genoemde bron. Ontbreekt het: vraag.
- Na elk ontwerp eerst een maattekening naar Brooks, pas na zijn "klopt" slicen.
- Je slicet en opent in Bambu Studio. Je start nooit zelf een print: Brooks drukt op Print.
- Printer-IP, access code en serienummer nooit tonen of opslaan.
- Filament bestellen of een nieuwe externe dienst: eerst Brooks' ja.`;
