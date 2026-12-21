// @ts-check
// Safe shell: what Kees may run without asking (Brooks 2026-12-20: "ja ja ja ja" on every Bash is irritating).
// Allowed only when EVERY part of the command is a known harmless program, nothing reaches outside ~/projecten (or /tmp),
// and no secret is touched. Anything else still asks. Deleting, moving, force-pushing and merging stay refused or asked.
import { homedir } from "node:os";
import { join, normalize, isAbsolute } from "node:path";

/** Programs that only read or only make things inside the project. */
const SAFE_PROGRAMS = new Set([
  "ls", "cat", "head", "tail", "wc", "grep", "rg", "echo", "pwd", "cd", "mkdir", "cp", "stat", "file", "date", "which", "jq", "sort", "uniq", "cut", "tr",
  "basename", "dirname", "diff", "du", "df", "test", "true", "sleep", "open", "unzip", "zipinfo", "python3", "python", "awk", "sed", "find", "git", "node", "npm",
  "ps", "uname", "printf",
]);
/** git subcommands that only read. */
const GIT_READ = new Set(["status", "log", "diff", "show", "branch", "rev-parse", "ls-files"]);
/** Never without asking: secrets, keychain, network pipes, privilege. */
const SECRET = /\.env\b|keychain|\bsecurity\s+(find|dump)|access[_ -]?code|\bssh\b|\bsudo\b|\bcurl\b|\bwget\b|\bnc\b|id_rsa|\.aws|\.netrc|printer[-_ ]?(ip|secret)|\bserial\b/i;

/** Split on whitespace, respecting quotes. @param {string} seg */
function words(seg) {
  /** @type {string[]} */
  const out = []; let cur = ""; let q = "";
  for (const ch of seg) {
    if (q) { if (ch === q) q = ""; else cur += ch; }
    else if (ch === "'" || ch === '"') q = ch;
    else if (/\s/.test(ch)) { if (cur) out.push(cur); cur = ""; }
    else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

/** Is this path inside the project area (or a scratch place)? @param {string} a @param {string} home */
function inProject(a, home) {
  const root = join(home, "projecten");
  const full = a.startsWith("~") ? join(home, a.slice(1)) : a;
  if (!isAbsolute(full)) return !normalize(full).split("/").includes("..");
  const n = normalize(full);
  return n === root || n.startsWith(root + "/") || n.startsWith("/tmp/") || n === "/dev/null";
}

/**
 * @param {string} cmd
 * @param {string} [home]
 */
export function safeShell(cmd, home = homedir()) {
  if (!cmd.trim() || cmd.length > 2000) return false;
  if (SECRET.test(cmd)) return false;
  // no command substitution, no output redirects (except to /dev/null or the other stream)
  const plain = cmd.replace(/\d?>\s*\/dev\/null/g, "").replace(/2>&1/g, "");
  // a redirect into a file inside the project is fine (writing a script there); any other target, or a quote-hidden trick, asks
  const bare = plain.replace(/'[^']*'|"[^"]*"/g, "''");
  if (/\$\(|`|<\(|\beval\b|\bexec\b/.test(plain)) return false;
  for (const m of bare.matchAll(/>>?\s*([^\s&|;>]*)/g)) {
    const t = m[1];
    const ok = t && !t.startsWith("-") && !t.startsWith("&") && (t.startsWith("/") || t.startsWith("~") ? inProject(t, home) : !t.includes(".."));
    if (!ok) return false;
  }
  if (/</.test(bare)) return false;
  for (const seg of plain.split(/&&|\|\||;|\||\n/)) {
    const w = words(seg.trim());
    while (w.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0])) w.shift(); // leading VAR=value
    if (w[0] === "rtk" && w.length > 1) w.shift(); // rtk only shortens a command's output: judge the command behind it
    while (w.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0])) w.shift();
    if (!w.length) continue;
    const prog = w[0].split("/").pop() ?? "";
    if (!SAFE_PROGRAMS.has(prog)) return false;
    const args = w.slice(1);
    if (prog === "git" && !GIT_READ.has(args.find((a) => !a.startsWith("-")) ?? "")) return false;
    if (prog === "sed" && args.some((a) => /^-[a-z]*i/.test(a))) return false; // in-place edit
    if (prog === "find" && args.some((a) => /^-(delete|exec|execdir|ok|fprint)/.test(a))) return false;
    if (prog === "npm" && !(args[0] === "test" || (args[0] === "run" && /^(check|test|build)/.test(args[1] ?? "")))) return false;
    if (prog === "node" && args.some((a) => a === "-e" || a === "--eval" || a === "-p")) return false;
    if ((prog === "python3" || prog === "python") && args.includes("-c")) return false;
    // copying never overwrites (cp -n), extracting never overwrites (no unzip -o)
    if (prog === "cp" && !args.some((x) => x === "-n" || x === "--no-clobber" || /^-[a-zA-Z]*n[a-zA-Z]*$/.test(x))) return false;
    if (prog === "unzip" && args.some((x) => /^-[a-zA-Z]*[ofu]/.test(x) && x !== "-d")) return false;
    if (prog === "open" && args.some((a) => /^https?:/i.test(a))) return false;
    // every path-looking argument stays in the project area
    for (const a of args) if ((a.startsWith("/") || a.startsWith("~") || a.startsWith("..") || a.includes("/../")) && !inProject(a, home)) return false;
  }
  return true;
}
