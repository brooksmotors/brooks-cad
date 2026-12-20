// @ts-check
/**
 * Keeps a saved chat small without spending tokens: when it passes MAX entries, everything older than KEEP
 * collapses into one "Eerder" entry of the user's own questions (first words). The Claude session itself is
 * compacted by Claude Code's own auto-compaction when it resumes, so the model keeps the real summary.
 */
export const MAX = 60;
export const KEEP = 30;
const TEXT_CAP = 4000;
const AUTO = "Eerder in dit gesprek"; // the automatic list of earlier questions; a written summary (summarize.mjs) is kept as it is

/** @param {{ cls: string, text: string }[]} log */
export function compactLog(log) {
  const cut = log.map((m) => ({ cls: m.cls, text: m.text.length > TEXT_CAP ? m.text.slice(0, TEXT_CAP) + "…" : m.text }));
  if (cut.length <= MAX) return cut;
  const old = cut.slice(0, cut.length - KEEP);
  const asked = old.filter((m) => m.cls === "me").map((m) => "• " + m.text.replace(/\s+/g, " ").slice(0, 100));
  const [first] = old;
  const prev = first?.cls === "summary" && first.text.startsWith(AUTO) ? first.text.split("\n").slice(1) : [];
  const lines = [...prev, ...asked].slice(-40);
  return [{ cls: "summary", text: AUTO + " (samengevat):\n" + lines.join("\n") }, ...cut.slice(-KEEP)];
}
