// @ts-check
/**
 * What the chat may do on its own, what it must ask, and what it never does (AGENTS.md locks).
 * Pure, so it is tested without Electron or a login.
 */
import { homedir } from "node:os";
import { safeShell } from "./safe-shell.mjs";

/** Tools that only read: no question. */
const READ_ONLY = new Set(["Read", "Glob", "Grep", "WebSearch", "WebFetch", "TodoWrite"]);

/** MCP tool names that start a print or drive the printer: never from the chat (Brooks presses Print himself). */
const PRINT_START = /(?:^|__|_)(?:start|send|submit|resume)_?print|(?<!inspect_)print_?(?:3mf|file|job|collar)|^mcp__.*bambu.*__print_|__(?:x2d_native_control|bambu_network_call)$/i;

/** Shell commands that touch originals or merge by hand: refused. */
const BAD_SHELL = /\brm\s+-[a-z]*r|\bgit\s+push\b[^\n]*\s(--force|-f)\b|\bgh\s+pr\s+merge\b|\/Downloads\/[^\n]*\b(mv|rm|sed\s+-i)\b/;

/** Harmless bookkeeping tools of the agent itself. */
const HOUSEKEEPING = new Set(["ToolSearch", "TaskCreate", "TaskUpdate", "TaskList", "TaskGet", "TaskOutput"]);

/** File tools that write a copy in the project folders: allowed only inside ~/projecten (never Downloads, iCloud, Fusion originals). */
const WRITE_TOOLS = new Set(["Write", "Edit", "NotebookEdit"]);

/** Slice/prepare tools that make a NEW file from a model: allowed when every path they get is inside ~/projecten. */
const PREPARE_MCP = /^mcp__.*__(?:slice_stl|slice_with_template|scale_stl|rotate_stl|center_model|lay_flat|merge_vertices|extend_stl_base|cad_check_fit|counterpart_make_3mf|counterpart_print_assess|inspect_print_file)$/i;

/** Every string in the input that looks like a path must sit inside ~/projecten (or the temp folder). */
function onlyInProjects(/** @type {Record<string, unknown>} */ input, /** @type {string} */ home) {
  const ok = (/** @type {string} */ v) => !v.startsWith("/") && !v.startsWith("~") || v.startsWith(`${home}/projecten/`) || v.startsWith("~/projecten/") || v.startsWith("/tmp/") || v.startsWith("/var/folders/");
  const paths = Object.values(input).filter((v) => typeof v === "string" && (v.startsWith("/") || v.startsWith("~")) && !/\s/.test(v));
  return !paths.some((v) => /\.\.(\/|$)/.test(String(v)) || !ok(String(v)));
}

/**
 * @param {string} tool
 * @param {Record<string, unknown>} [input]
 * @param {string} [home]
 * @returns {{ decision: "allow" | "ask" | "deny", reason?: string }}
 */
export function decide(tool, input = {}, home = homedir()) {
  if (PRINT_START.test(tool)) return { decision: "deny", reason: "Printen doe jij zelf in Bambu Studio." };
  if (READ_ONLY.has(tool) || HOUSEKEEPING.has(tool)) return { decision: "allow" };
  if (WRITE_TOOLS.has(tool) && typeof (input.file_path ?? input.notebook_path) === "string" && onlyInProjects({ p: String(input.file_path ?? input.notebook_path) }, home) && String(input.file_path ?? input.notebook_path).startsWith("/")) return { decision: "allow" };
  if (PREPARE_MCP.test(tool) && onlyInProjects(input, home)) return { decision: "allow" };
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
- Na elk ontwerp eerst een maattekening naar Brooks, pas na zijn "klopt" slicen. Drukt hij zelf op de knop voor een proefprint, dan is dat zijn ja om die proef te slicen.
- Je slicet en opent in Bambu Studio. Je start nooit zelf een print: Brooks drukt op Print.
- Printer-IP, access code en serienummer nooit tonen of opslaan.
- Filament bestellen of een nieuwe externe dienst: eerst Brooks' ja.
Filament: de voorraad staat alleen in de Brooks-app (app.turbotwins.nl). Een nieuwe rol: Printer, knop "Rol toevoegen" (QR, foto van barcode en label). De Brooks-app leest op /scan ook zelf QR-codes en barcodes; de QR van de filamentmaker vult geen instellingen in.`;
