// Which Claude model Kees uses: picked per task, no switch for Brooks (poka-yoke). Aliases always mean the newest of that size.
const DESIGN = /\b(ontwerp\w*|maat\w*|maten|toleranti\w*|fusion|constru\w+|passing|pas het model|model aan|3mf|stl|step|slice\w*|print\w*|temperatu\w+|filament\w*|assembly|assemblage|set)\b/i;

/** @param {"status" | "chat"} kind @param {string} [prompt] @returns {"haiku" | "sonnet" | "opus"} */
export function pickModel(kind, prompt = "") {
  if (kind === "status") return "haiku";
  return DESIGN.test(prompt) ? "opus" : "sonnet";
}

/** Short Dutch label for the small line under a turn. @param {string} model */
export const modelLabel = (model) => (/opus/i.test(model) ? "Opus" : /haiku/i.test(model) ? "Haiku" : /sonnet/i.test(model) ? "Sonnet" : model);
