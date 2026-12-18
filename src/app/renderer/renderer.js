// @ts-nocheck (browser/preload code, not Node: checked by running the app)
// Chat page: shows streamed text, tool use, and asks before anything that changes files or runs commands.
const log = document.getElementById("log");
const form = document.getElementById("form");
const input = document.getElementById("input");
const go = document.getElementById("go");
const stop = document.getElementById("stop");
const askBox = document.getElementById("ask");
const askText = document.getElementById("ask-text");
let sessionId;
let bubble = null;
let cwd = "";
let key = "general"; // chat key: "general" or the project path
let transcript = []; // [{ cls, text }] saved per chat, so each project keeps its own conversation

function save() { window.cad.saveChat(key, { sessionId: sessionId ?? null, log: transcript }); }
async function openChat(newKey, newCwd, pressed) {
  key = newKey; cwd = newCwd;
  document.querySelectorAll("aside button").forEach((x) => x.setAttribute("aria-pressed", String(x === pressed)));
  const saved = await window.cad.loadChat(key);
  sessionId = saved.sessionId ?? undefined; transcript = saved.log ?? []; log.textContent = ""; bubble = null;
  for (const m of transcript) paint(m.cls, m.text);
}

// Sidebar: pick a project folder (new chat there) or a ready print (asks about that file).
async function loadSide() {
  const { projects, builds } = await window.cad.projects();
  for (const [id, list, isBuild] of [["projects", projects, false], ["builds", builds, true]]) {
    const ul = document.getElementById(id);
    ul.textContent = "";
    for (const it of list) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button"; b.textContent = it.name; b.title = it.path; b.setAttribute("aria-pressed", "false");
      b.onclick = () => {
        if (isBuild) { input.value = `Bekijk ${it.path}: is dit klaar om te printen?`; input.focus(); return; }
        openChat(it.path, it.path, b);
      };
      li.append(b); ul.append(li);
    }
  }
}
loadSide();
document.getElementById("general").onclick = (e) => openChat("general", "", e.currentTarget);
openChat("general", "", document.getElementById("general"));

function add(cls, text) { transcript.push({ cls, text }); return paint(cls, text); }
function paint(cls, text) {
  const el = document.createElement("div");
  el.className = "msg " + cls;
  el.textContent = text;
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}
function busy(on) { document.querySelectorAll("aside button, #new").forEach((x) => { x.disabled = on; }); go.hidden = on; stop.hidden = !on; input.disabled = on; if (!on) input.focus(); }

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const prompt = input.value.trim();
  if (!prompt) return;
  add("me", prompt);
  input.value = "";
  bubble = null;
  busy(true);
  window.cad.send(prompt, sessionId, cwd ? cwd : undefined);
});
input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) form.requestSubmit(); });
stop.addEventListener("click", () => { askBox.hidden = true; window.cad.stop(); });
document.getElementById("new").addEventListener("click", () => { sessionId = undefined; transcript = []; log.textContent = ""; save(); });

window.cad.onEvent((ev) => {
  if (ev.type === "session") sessionId = ev.id;
  else if (ev.type === "text") { bubble ??= add("ai", ""); bubble.textContent += ev.text; transcript[transcript.length - 1].text += ev.text; log.scrollTop = log.scrollHeight; }
  else if (ev.type === "tool") { add("tool", "↳ " + ev.name); bubble = null; }
  else if (ev.type === "ask") {
    askText.textContent = `${ev.tool}: ${JSON.stringify(ev.input).slice(0, 300)}`;
    askBox.hidden = false;
    const answer = (ok) => { askBox.hidden = true; window.cad.answer(ev.id, ok); };
    document.getElementById("ask-yes").onclick = () => answer(true);
    document.getElementById("ask-no").onclick = () => answer(false);
  }
  else if (ev.type === "error") { add("ai err", ev.message); busy(false); save(); }
  else if (ev.type === "done") { busy(false); save(); }
});
