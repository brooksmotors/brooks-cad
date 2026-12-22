// @ts-nocheck (browser/preload code, not Node: checked by running the app)
// Chat page: shows streamed text, tool use, and asks before anything that changes files or runs commands.
const log = document.getElementById("log");
const form = document.getElementById("form");
const input = document.getElementById("input");
const go = document.getElementById("go");
const stop = document.getElementById("stop");
const askBox = document.getElementById("ask");
const askText = document.getElementById("ask-text");
// Current row in the sidebar: aria-current, as the kit styles it.
function setCurrent(list, target) { list.forEach((x) => { x.classList.toggle("is-open", x === target); }); }
// The drawn icons of the shared set (brooks-icons.js).
document.querySelectorAll("[data-icon]").forEach((e) => {
  // strip signs are 22, the phone tab bar 20, the picture of a list row 24
  const size = e.classList.contains("strip-sign") ? 22 : e.classList.contains("row-avatar") ? 24 : 20;
  e.insertAdjacentHTML("afterbegin", window.brooksIcon(e.dataset.icon, { size }));
});
document.getElementById("general-avatar").innerHTML = window.brooksKees({ size: 24 });
let sessionId;
// The chat Kees is working in. A tap on another chat opens it at once; Kees's words keep going into the chat they belong to.
let run = null; // { key, tr, sid } while a turn runs
let bubble = null;
let cwd = "";
window.cwdNow = () => cwd;
let key = "general"; // chat key: "general" or the project path
let transcript = []; // [{ cls, text }] saved per chat, so each project keeps its own conversation

function save() { window.cad.saveChat(key, { sessionId: sessionId ?? null, log: transcript }); }
async function openChat(newKey, newCwd, pressed, view = "chat") {
  key = newKey; cwd = newCwd;
  document.body.dataset.phone = "open"; // phone: a chat is open (the list is the other state)
  setCurrent(document.querySelectorAll("#projects button, #general"), pressed);
  // the conversation comes at once, not after a slow page: until then the chat of the page before stood there, and an answer could be saved under the wrong name
  const shown = typeof show === "function" ? show(view) : null;
  const saved = await window.cad.loadChat(newKey);
  if (key !== newKey) return shown; // he went on to another chat meanwhile
  if (run && run.key === key) { sessionId = run.sid; transcript = run.tr; } else { sessionId = saved.sessionId ?? undefined; transcript = saved.log ?? []; }
  log.textContent = ""; bubble = null;
  for (const m of transcript) paint(m.cls, m.text);
  if (!transcript.length && view !== "project") emptyChat();
  input.placeholder = run && run.key !== key ? `Kees werkt nog aan ${run.key === "general" ? "de algemene chat" : nameOfProject(run.key)}` : "Vraag Kees";
  await shown;
}

// Small picture of the design before the project name; on hover a bigger one floats beside it.
function thumbOf(it) {
  const t = document.createElement("span"); t.className = "row-avatar";
  if (!it.thumb) { t.textContent = (it.name || "?").slice(0, 1).toUpperCase(); (window.brooksModelThumb ?? ((p, n) => (window.thumbWait ??= []).push([p, n])))(it.path, t); return t; } // a project without a drawing shows its 3D model
  t.style.backgroundImage = `url("${it.thumb}")`;
  let pop;
  const out = () => { pop?.remove(); pop = null; };
  t.addEventListener("pointerenter", () => {
    out(); pop = document.createElement("div"); pop.className = "thumb-pop";
    const big = document.createElement("img"); big.src = it.thumb; big.alt = it.name; pop.append(big); document.body.append(pop);
    const r = t.getBoundingClientRect(), side = t.closest("#chats").getBoundingClientRect();
    pop.style.left = side.right + 12 + "px"; pop.style.top = Math.max(8, Math.min(r.top - 8, window.innerHeight - pop.offsetHeight - 8)) + "px";
  });
  t.addEventListener("pointerleave", out);
  window.addEventListener("blur", out);
  return t;
}

// The time of a row, as the app writes it: the clock today, "Gisteren", the weekday this week, else the date. Real file times only.
function whenLabel(ms) {
  if (!ms) return "";
  const d = new Date(ms), now = new Date(), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const gap = Math.round((day(now) - day(d)) / 864e5);
  if (gap <= 0) return d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  if (gap === 1) return "Gisteren";
  if (gap < 7) return d.toLocaleDateString("nl-NL", { weekday: "short" }).replace(".", "");
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "short" }).replace(".", "");
}
// A project's name as the list shows it (not the folder's name).
function nameOfProject(path) { return [...document.querySelectorAll("#projects .list-row")].find((x) => x.title === path)?.querySelector(".row-title")?.textContent ?? path.split("/").pop(); }
// What Kees said last in a chat, as one plain line under the project's name (real text only; empty chat = no line).
function lastKeesLine(log) {
  const m = [...(log ?? [])].reverse().find((x) => x.cls === "ai" && x.text?.trim());
  return m ? m.text.replace(/^\s*([-*•]|\d+\.)\s+/, "").replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim() : "";
}
// Sidebar: pick a project folder (new chat there) or a ready print (asks about that file).
async function loadSide() {
  const { projects } = await window.cad.projects();
  const ul = document.getElementById("projects");
  ul.textContent = "";
  for (const it of projects) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "list-row"; b.title = it.path;
    b.append(thumbOf(it));
    const body = document.createElement("span"); body.className = "row-body";
    const top = document.createElement("span"); top.className = "row-top";
    const nm = document.createElement("span"); nm.className = "row-title"; nm.textContent = it.name; top.append(nm);
    const tm = document.createElement("span"); tm.className = "row-time"; tm.textContent = whenLabel(it.at); top.append(tm);
    const bottom = document.createElement("span"); bottom.className = "row-bottom";
    const line = document.createElement("span"); line.className = "row-line"; line.textContent = "Nog geen vragen gesteld."; bottom.append(line);
    // the line says where the project stands (status), the same words as the project page
    window.cad.stage.view(it.path).then((v) => { if (v) line.textContent = v.title; }).catch(() => {});
    body.append(top, bottom); b.append(body);
    b.onclick = () => openChat(it.path, it.path, b, "chat"); // Chat is for talking; the head has the way to the project
    ul.append(b);
  }
}
loadSide();
// The general chat's time and the round initial of the Mac account in the strip: both real.
async function stampGeneral() { const c = await window.cad.loadChat("general"); document.getElementById("general-time").textContent = whenLabel(c.at); const t = lastKeesLine(c.log); if (t) document.querySelector("#general .row-line").textContent = t; }
stampGeneral();
window.cad.meName?.().then((n) => { const me = document.getElementById("me-sign"); if (me && typeof n === "string" && n) me.textContent = n.slice(0, 1).toUpperCase(); });
window.addEventListener("cad-done", stampGeneral);
// After a turn the open project's row shows Kees's newest line and time.
window.addEventListener("cad-done", () => {
  const r = window.__lastRun; if (!r || r.key === "general") return;
  const row = [...document.querySelectorAll("#projects .list-row")].find((x) => x.title === r.key); if (!row) return;
  const t = lastKeesLine(r.tr); if (t) row.querySelector(".row-line").textContent = t;
  row.querySelector(".row-time").textContent = whenLabel(Date.now());
});
// Attach: a file or photo goes to Kees by path (the original stays where it is).
document.getElementById("attach-file").addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) { input.value = `Kijk naar dit bestand: ${await window.cad.readablePhoto(window.cad.pathOf(f))}`; fit(); input.focus(); } });
document.getElementById("general").onclick = (e) => openChat("general", "", e.currentTarget);

// Kees writes a little markdown: **bold**, `code`, "- " and "1. " lists. Built with DOM nodes (never innerHTML), so no text can inject markup.
function inline(parent, text) {
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) parent.append(Object.assign(document.createElement("strong"), { textContent: part.slice(2, -2) }));
    else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) parent.append(Object.assign(document.createElement("code"), { textContent: part.slice(1, -1) }));
    else if (part) parent.append(part);
  }
}
function markdown(el, text) {
  el.textContent = "";
  let list = null;
  for (const line of text.split("\n")) {
    const li = line.match(/^\s*(?:[-*]|\d+[.)])\s+(.*)$/);
    if (li) {
      const kind = /^\s*\d/.test(line) ? "ol" : "ul";
      if (!list || list.tagName.toLowerCase() !== kind) { list = document.createElement(kind); el.append(list); }
      const item = document.createElement("li"); inline(item, li[1]); list.append(item);
    } else if (line.trim()) { list = null; const p = document.createElement("p"); inline(p, line.trim()); el.append(p); }
    else list = null;
  }
}
function add(cls, text) { transcript.push({ cls, text }); return paint(cls, text); }
// Messages are kit pieces: .bubble.me / .bubble.them (the earlier one of a run gets .more), tool lines .chat-time, errors .form-error.
// An empty chat says what you can ask; a tap asks it right away.
function emptyChat() {
  const box = document.createElement("div"); box.className = "kees-empty";
  const h = document.createElement("h2"); h.className = "pj-head"; h.textContent = "Vraag het aan Kees.";
  const p = document.createElement("p"); p.className = "hint"; p.textContent = cwd ? `Over ${nameOfProject(cwd)}.` : "Over printen, filament of een onderdeel.";
  box.append(h, p);
  const asks = cwd ? ["Welk materiaal past hierbij?", "Hoe print ik dit het sterkst?"] : ["Welk filament kan tegen motorwarmte?", "Hoe droog ik filament?"];
  for (const q of asks) { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn-ghost btn-sm"; b.textContent = q; b.onclick = () => askKees(q); box.append(b); }
  log.append(box);
}
// New words only pull the chat down when he is at the end of it; who scrolled up to read stays there.
const atEnd = () => log.scrollHeight - log.clientHeight - log.scrollTop < 40;
function paint(cls, text) {
  log.querySelector(".kees-empty")?.remove();
  const el = document.createElement(cls === "tool" ? "span" : "div");
  if (cls === "tool") el.className = "chat-time them";
  else if (cls === "ai err") { el.className = "form-error form-error-box"; el.setAttribute("role", "alert"); }
  else el.className = "bubble " + (cls === "me" ? "me" : "them");
  const prev = log.lastElementChild;
  if (prev && el.classList.contains("bubble") && prev.classList.contains("bubble") && prev.classList.contains("me") === el.classList.contains("me")) prev.classList.add("more");
  if (cls === "tool") { el.insertAdjacentHTML("afterbegin", window.brooksIcon("Cog", { size: 14 })); el.append(" " + text.replace(/^\u21b3\s*/, "")); } // old saved lines start with an arrow
  else if (cls === "ai") { el.classList.add("md"); markdown(el, text); }
  else el.textContent = text;
  const end = atEnd() || cls === "me";
  log.append(el);
  if (end) log.scrollTop = log.scrollHeight;
  return el;
}
function busy(on) { document.body.toggleAttribute("data-kees-busy", on); window.dispatchEvent(new CustomEvent("cad-busy", { detail: on })); go.hidden = on; stop.hidden = !on; input.disabled = on; if (!on && document.activeElement === document.body) input.focus({ preventScroll: true }); } // ready for the next question, without pulling a scrolled project down to the chat

// The chat lives under the checks on a Mac and in its normal place elsewhere.
function keesTo(host) {
  const k = document.querySelector(".kees"); const row = document.querySelector(".stage-row");
  const end = atEnd(), top = log.scrollTop; // a moved element forgets where it was scrolled to
  if (host) host.append(k); else if (k.parentElement !== row) row.append(k);
  log.scrollTop = end ? log.scrollHeight : top;
}

// Sends a question to Kees now. `shown` is the short line in the chat when the real question is long (a button's question).
function askKees(prompt, shown) {
  if (!prompt || !stop.hidden) return false; // Kees is busy: a second question waits
  add("me", shown ?? prompt);
  bubble = null;
  run = { key, tr: transcript, sid: sessionId };
  busy(true);
  // after a summary there is no Claude session: the written summary goes in front of the first message, once
  const lead = !sessionId && transcript[0]?.cls === "summary" ? `Samenvatting van het eerdere gesprek:\n${transcript[0].text}\n\nNieuw bericht: ` : "";
  window.cad.send(lead + prompt, sessionId, cwd ? cwd : undefined);
  return true;
}
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const prompt = input.value.trim();
  if (!prompt) return;
  input.value = ""; fit();
  askKees(prompt);
});
input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) form.requestSubmit(); });
stop.addEventListener("click", () => { askBox.hidden = true; window.cad.stop(); });
// Summarise: Kees writes it, the long chat is replaced by it (asks first, names the chat; a failure changes nothing).
async function summarizeChat() {
  if (transcript.length < 6) return;
  const who = key === "general" ? "de algemene chat" : `de chat van ${nameOfProject(key)}`;
  if (!(await brooksConfirm({ title: `${who[0].toUpperCase() + who.slice(1)} samenvatten?`, message: "Kees schrijft een samenvatting. Het lange gesprek wordt daarmee vervangen.", ok: "Samenvatten" }))) return;
  busy(true); document.querySelectorAll("#chats button, #new").forEach((x) => { x.disabled = true; }); const note = add("tool", "Kees vat het gesprek samen…");
  const r = await window.cad.summarizeChat(key);
  busy(false); document.querySelectorAll("#chats button, #new").forEach((x) => { x.disabled = false; });
  if (!r?.ok) { note.remove(); transcript.pop(); add("ai err", r?.error || "Samenvatten lukte niet. Het gesprek is niet veranderd."); return; }
  transcript = r.log; sessionId = undefined; log.textContent = ""; bubble = null;
  for (const m of transcript) paint(m.cls, m.text);
}
// The ⋯ button in the top bar: a menu with the destructive "Chat wissen" (asks first, cannot be undone).
async function clearChat() { if (transcript.length && !(await brooksConfirm({ title: key === "general" ? "De algemene chat wissen?" : `De chat van ${nameOfProject(key)} wissen?`, message: "Dit kan niet terug.", ok: "Wis", danger: true }))) return; sessionId = undefined; transcript = []; log.textContent = ""; save(); }
{
  const btn = document.getElementById("new"); let menu = null;
  const close = () => { menu?.remove(); menu = null; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", () => {
    if (menu) return close();
    menu = document.createElement("div"); menu.className = "menu-pop"; menu.setAttribute("role", "menu");
    const row = document.createElement("button"); row.type = "button"; row.id = "clear-row"; row.className = "menu-row"; row.setAttribute("role", "menuitem");
    row.insertAdjacentHTML("afterbegin", window.brooksIcon("Trash", { size: 18 })); const t = document.createElement("span"); t.textContent = "Chat wissen"; row.append(t);
    row.disabled = !transcript.length; // nothing to wipe: the item waits
    row.onclick = () => { close(); clearChat(); };
    const sum = document.createElement("button"); sum.type = "button"; sum.className = "menu-row"; sum.setAttribute("role", "menuitem"); sum.id = "sum-row";
    sum.insertAdjacentHTML("afterbegin", window.brooksIcon("Sparkles", { size: 18 })); const st = document.createElement("span"); st.textContent = "Chat samenvatten"; sum.append(st);
    sum.disabled = transcript.length < 6; sum.title = sum.disabled ? "Te kort om samen te vatten" : "Kees schrijft een samenvatting; het lange gesprek verdwijnt";
    sum.onclick = () => { close(); summarizeChat(); };
    menu.append(sum, row); const rc = btn.getBoundingClientRect(); menu.style.top = rc.bottom + 8 + "px"; menu.style.right = window.innerWidth - rc.right + "px";
    document.body.append(menu); btn.setAttribute("aria-expanded", "true");
  });
  document.addEventListener("pointerdown", (e) => { if (menu && !menu.contains(e.target) && !btn.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu) { close(); btn.focus(); } });
}

// The turn ends: the chat it ran in is saved under its own name, wherever the screen is now.
function finish() {
  const r = run ?? { key, tr: transcript, sid: sessionId };
  window.__lastRun = r; run = null; busy(false);
  window.cad.saveChat(r.key, { sessionId: r.sid ?? null, log: r.tr });
  input.placeholder = "Vraag Kees";
}
// What Kees asks, in words. The exact command stays one tap away (Toon de opdracht): his own description is never the only thing you see.
function askWords(tool, i) {
  if (tool === "Bash") return `Mag Kees dit doen op je Mac?${i.description ? ` Volgens Kees: ${i.description}` : ""}`;
  if (i.file_path) return `Mag Kees dit bestand maken of wijzigen: ${String(i.file_path).split("/").pop()}?`;
  return `Mag Kees ${tool.startsWith("mcp__") ? `de koppeling ${tool.split("__")[1]}` : tool} gebruiken?`;
}
window.cad.onEvent((ev) => {
  const here = !run || run.key === key; // Kees's chat is the one on screen
  const put = (cls, text) => { if (here) return add(cls, text); run?.tr.push({ cls, text }); return null; };
  if (ev.type === "session") { if (run) run.sid = ev.id; if (here) sessionId = ev.id; }
  else if (ev.type === "model") put("tool", `Model: ${ev.label}`);
  else if (ev.type === "text") {
    const tr = run ? run.tr : transcript;
    if (here) bubble ??= add("ai", ""); else if (tr.at(-1)?.cls !== "ai") tr.push({ cls: "ai", text: "" });
    tr[tr.length - 1].text += ev.text;
    if (here) { const end = atEnd(); markdown(bubble, tr[tr.length - 1].text); if (end) log.scrollTop = log.scrollHeight; }
  }
  else if (ev.type === "tool") { put("tool", ev.name); if (here) bubble = null; }
  else if (ev.type === "ask") {
    askText.textContent = askWords(ev.tool, ev.input ?? {}); const raw = document.getElementById("ask-raw");
    raw.textContent = ev.tool === "Bash" ? String(ev.input?.command ?? "") : `${ev.tool} ${JSON.stringify(ev.input ?? {}, null, 1)}`; raw.parentElement.open = false;
    askBox.hidden = false; askBox.scrollIntoView({ block: "nearest" }); // Kees waits for this answer: it may not sit below the edge
    const answer = (ok) => { askBox.hidden = true; window.cad.answer(ev.id, ok); };
    document.getElementById("ask-yes").onclick = () => answer(true);
    document.getElementById("ask-no").onclick = () => answer(false);
  }
  else if (ev.type === "roll") window.dispatchEvent(new CustomEvent("cad-roll", { detail: ev }));
  else if (ev.type === "photo") window.dispatchEvent(new CustomEvent("cad-photo", { detail: ev.file }));
  else if (ev.type === "error") { put("ai err", ev.message); finish(); window.dispatchEvent(new Event("cad-fail")); }
  else if (ev.type === "done") { finish(); window.dispatchEvent(new CustomEvent("cad-done", { detail: window.__lastRun })); }
});


// ---- Views: Chat / Printer / Filament / Scan / Foto's -----------------------------------------------------------
const panel = document.getElementById("panel");
const stage = document.getElementById("stage");
const TITLES = { home: "Projecten", chat: "Chat", printer: "Printer", versies: "Versies", project: "Project" };
const chatEls = [log, form, document.getElementById("ask")];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// A card is a kit .group under a .group-label (settings look); card() returns the body to fill.
const card = (title) => { const c = el("div", "page-section"); c.append(el("h2", "group-label", title)); const b = el("div", "group set-body"); c.append(b); panel.append(c); return b; };
// A line label + value is a kit .set-row.
// A group of rows (kit .group) under a label; list() returns the group to put .set-row's in.
const list = (title) => { const c = el("div", "page-section"); c.append(el("h2", "group-label", title)); const g = el("div", "group"); c.append(g); panel.append(c); return g; };
// One settings row: coloured tile with a drawn icon, title, optional second line, value or control at the end.
function setRow(icon, tile, title, sub, end) {
  const r = el("div", "set-row");
  const t = el("span", "set-tile"); t.style.setProperty("--tile", tile); t.insertAdjacentHTML("afterbegin", window.brooksIcon(icon, { size: 18 }));
  const x = el("div", "set-text"); x.append(el("div", "set-title", title)); if (sub) x.append(el("div", "set-sub", sub));
  r.append(t, x);
  if (end instanceof Node) r.append(end); else if (end != null) r.append(el("span", "set-value", String(end)));
  return r;
}
// FilePick (kit): one dashed box for every file field; the real input stays inside, hidden. Returns the label; .input is the file input.
function filePick(text, accept, aria, multiple = false) {
  const l = el("label", "file-pick"); l.insertAdjacentHTML("afterbegin", window.brooksIcon("Paperclip", { size: 20, cls: "file-pick-icon" }));
  const t = el("span", "", text); const i = el("input"); i.type = "file"; i.accept = accept; i.multiple = multiple; if (aria) i.setAttribute("aria-label", aria);
  i.addEventListener("change", () => { const n = [...i.files].map((x) => x.name).join(", "); l.classList.toggle("is-picked", !!n); t.textContent = n || text; });
  l.append(t, i); l.input = i; return l;
}
const rowOf = (a, b) => { const r = el("div", "set-row is-plain"); const t = el("div", "set-text"); t.append(el("div", "set-title", a)); r.append(t, el("span", "set-value", b)); return r; };
// Label and value on one line (kit ValueRow twin): the value is cut with an ellipsis, never over the label.
const valueRow = (a, b) => { const r = el("div", "value-row"); r.append(el("span", "", a), el("span", "", b)); return r; };
// Kees is on every page now: the question goes in his input right here, the page stays.
function toChat(prompt) { input.value = prompt; fit(); input.focus(); }
// The input grows with a long question (up to its max height) so Kees' text is readable before it is sent.
function fit() { input.style.height = "auto"; input.style.height = input.scrollHeight + "px"; }
input.addEventListener("input", fit);

// The spools: what is left of each one; the numbers open only when you want to change them.
async function spoolList(host, spools, onChange) {
  let grams = await window.cad.spoolGrams();
  const key = (sp) => String(sp.sku ?? sp.name ?? sp.material ?? "");
  const nameOf = (sp) => sp.name ?? sp.material ?? sp.sku ?? "spoel";
  if (!spools.length) { host.append(el("p", "hint", "Nog geen spoelen met een nummer. Voeg er een toe met Rol toevoegen.")); return; }
  const g = el("div", "group"), msg = el("div", "notice"); msg.hidden = true;
  const fail = (t) => { msg.hidden = false; msg.textContent = t; };
  const saved = (r) => { if (r?.error) { fail(r.error); return false; } msg.hidden = true; grams = r.all; rows(); onChange?.(); return true; };
  const rows = () => {
    g.textContent = "";
    for (const sp of spools) {
      const rec = grams[key(sp)];
      const edit = el("button", "btn btn-ghost btn-sm", "Aanpassen"); edit.type = "button"; edit.setAttribute("aria-label", `${nameOf(sp)} aanpassen`); edit.setAttribute("aria-expanded", "false");
      const body = el("div", "set-body stack tight"); body.hidden = true;
      const field = (hint, aria, go) => { const i = el("input", "field is-wide"); i.inputMode = "decimal"; i.placeholder = hint; i.setAttribute("aria-label", `${aria}, ${nameOf(sp)}`); i.onkeydown = async (e) => { if (e.key === "Enter" && i.value.trim()) saved(await go(i.value)); }; return i; };
      const ask = el("button", "btn btn-ghost btn-sm", "Wat kan ik hiermee printen?"); ask.type = "button";
      ask.onclick = () => askKees(`Wat kan ik met deze spoel printen en met welke instellingen? ${JSON.stringify(sp).slice(0, 600)}`, `Wat kan ik printen met ${nameOf(sp)}?`);
      const ar = el("div", "row2"); ar.append(ask);
      body.append(field("Wat zit er nu op, in gram? Enter bewaart", "Gewicht nu in gram", (v) => window.cad.spoolSet(sp, v, null)), field("Verbruik aftrekken, in gram. Enter bewaart", "Verbruik in gram aftrekken", (v) => window.cad.spoolSet(sp, null, v)), ar);
      edit.onclick = () => { body.hidden = !body.hidden; edit.textContent = body.hidden ? "Aanpassen" : "Sluit"; edit.setAttribute("aria-expanded", String(!body.hidden)); if (!body.hidden) body.querySelector("input").focus(); };
      g.append(setRow("Droplet", rec ? "var(--brick)" : "var(--system-gray)", nameOf(sp), rec ? `ca. ${rec.grams} g over` : "Nog geen gewicht ingevuld", edit), body);
    }
  };
  rows(); host.append(g, msg);
}
// Prints that were sliced: take their grams off a spool once the print is done (purge is only in it if the slicer counted it).
function usageRows(host, usage, spools, onChange) {
  const msg = el("div", "notice"); msg.hidden = true;
  for (const u of usage) for (const [i, f] of u.filamenten.entries()) {
    const row = el("div", "pj-card stack");
    row.append(el("span", "", `${u.bestand.split("/").pop()} · ${f.type || u.materiaal} · ${f.used_g} g`));
    const sel = el("select", "field is-wide"); sel.setAttribute("aria-label", "Van welke spoel");
    spools.forEach((sp, n) => { const o = el("option", "", sp.name ?? sp.material ?? sp.sku ?? "spoel"); o.value = String(n); sel.append(o); });
    const extra = el("input", "field is-wide"); extra.inputMode = "decimal"; extra.placeholder = "+ purge (g), mag leeg"; extra.setAttribute("aria-label", "Extra purge in gram");
    const go = el("button", "btn btn-ghost btn-sm", "Print gedaan: aftrekken"); go.type = "button"; go.disabled = !spools.length; if (!spools.length) go.title = "Er is nog geen spoel";
    go.onclick = async () => {
      const add = extra.value.trim() ? Number(extra.value.replace(",", ".")) : 0;
      if (!Number.isFinite(add) || add < 0) { msg.hidden = false; msg.textContent = "Purge: een getal vanaf 0."; return; }
      const r = await window.cad.spoolSet(spools[Number(sel.value)], null, f.used_g + add, `${u.file}#${i}@${u.at}`);
      if (r?.error) { msg.hidden = false; msg.textContent = r.error; return; }
      msg.hidden = true; go.disabled = true; go.textContent = "Afgetrokken"; onChange?.();
    };
    row.append(sel, extra, go); host.append(row);
  }
  host.append(msg);
}
// Every press on a page gets its own number. A page that is still loading asks here() after each wait: is it still the one he looks at?
// Without it a slow Projecten landed under the project he had opened meanwhile (22 Dec).
let pageNo = 0;
const pageHere = () => { const mine = pageNo; return () => mine === pageNo; };
/** keep = the same page again with fresh data: it stays scrolled where it was. */
async function show(view, { keep = false } = {}) {
  pageNo += 1; const here = pageHere(), top = keep ? stage.scrollTop : 0;
  // a project or its versions sit inside the Chat place: Chat shows as the grey "deeper in" disc
  const place = view === "project" || view === "versies" ? "home" : view;
  document.querySelectorAll("[data-view]").forEach((x) => {
    const on = x.dataset.view === place;
    if (x.classList.contains("hand-tab")) { x.classList.toggle("hand-tab-on", on); return; }
    x.toggleAttribute("data-on", on); x.toggleAttribute("data-path", on && view !== place);
  });
  const chat = view === "chat", project = view === "project";
  document.body.dataset.view = view;
  const chatView = chat || project || view === "versies";
  const name = cwd ? nameOfProject(cwd) : "Algemene chat";
  document.getElementById("title").textContent = project && cwd ? name : TITLES[view];
  document.getElementById("title-phone").textContent = project && cwd ? name : TITLES[view] ?? "Brooks CAD";
  document.getElementById("head-name").textContent = name;
  const headLine = document.getElementById("head-line"); headLine.textContent = cwd ? "" : "Vragen zonder project";
  if (cwd) { const at = cwd; window.cad.stage.view(at).then((v) => { if (v && cwd === at) headLine.textContent = v.title; }).catch(() => {}); }
  document.getElementById("head-open").hidden = !cwd;
  const av = document.getElementById("head-avatar"); if (cwd) { av.textContent = name.slice(0, 1).toUpperCase(); av.style.removeProperty("background-image"); window.brooksModelThumb?.(cwd, av); } else { av.style.removeProperty("background-image"); delete av.dataset.shot; av.innerHTML = window.brooksKees({ size: 24 }); } // Kees's lamp is the avatar of the general chat
  chatEls.forEach((x) => { if (x !== document.getElementById("ask")) x.hidden = false; });
  keesTo(null); stage.hidden = chat; panel.textContent = ""; stage.scrollTop = 0; // a new page starts at its top, not where the last one was scrolled
  document.getElementById("new").hidden = !chat && !project;
  document.getElementById("versies").hidden = !project;
  document.getElementById("pill").hidden = view === "printer"; // the page itself says how the printer is
  if (!chat && !project) setCurrent(document.querySelectorAll("#projects button, #general"), null);
  if (view === "home") await viewHome();
  else if (view === "printer") await viewPrinter();
  else if (view === "versies") await viewVersies();
  else if (project) await viewProject();
  if (top && here()) stage.scrollTop = top;
}
document.querySelectorAll("[data-view]").forEach((x) => { x.onclick = (e) => { e.preventDefault(); show(x.dataset.view); }; });


// ---- Versies (per project): name, versions, notes, files, photos, feedback --------------------------------------
document.getElementById("head-open").onclick = () => show("project");
document.getElementById("versies").onclick = () => show("versies");
let curV = 0;
// Versions: the project's name, every version with its note, and the two ways to put an old one away. Files, photos and "does it fit?" are on the project page.
async function viewVersies() {
  if (!cwd) return;
  const here = pageHere(), path = cwd; let proj = await window.cad.proj.load(path);
  const redraw = async (p) => { if (!here()) return; proj = p ?? proj; const top = stage.scrollTop; panel.textContent = ""; await draw(); if (here()) stage.scrollTop = top; };
  const draw = async () => {
    const { label: newest } = await window.cad.stage.view(path); if (!here()) return;
    const top = el("div", "pj-top"); top.append(el("h1", "pj-head", "Versies."), el("p", "pj-say", proj.versions.length ? "De nieuwste staat bovenaan. Elke keer dat je een ontwerp ophaalt, komt er een bij." : "Nog geen versies. Haal eerst je ontwerp op.")); panel.append(top);
    const head = card("Naam van het project");
    const name = el("input", "field is-wide"); name.value = proj.name; name.maxLength = 80; name.setAttribute("aria-label", "Projectnaam");
    name.onchange = async () => { if (!name.value.trim()) { name.value = proj.name; return; } proj = await window.cad.proj.rename(path, name.value.trim()); await loadSide(); };
    head.append(name);
    if (!proj.versions.length) return;
    const g = list("Alle versies");
    for (const v of [...proj.versions].reverse()) {
      const last = v === proj.versions.at(-1), packed = v.status === "ingepakt";
      const files = [...v.files.threemf, ...v.files.f3d, ...(v.files.drawing ?? []), ...v.files.photo].length;
      const open = el("button", "btn btn-ghost btn-sm", curV === v.n ? "Sluit" : "Meer"); open.type = "button"; open.setAttribute("aria-expanded", String(curV === v.n)); open.setAttribute("aria-label", `${curV === v.n ? "Sluit" : "Meer over"} versie ${v.n}`);
      open.onclick = () => { curV = curV === v.n ? 0 : v.n; redraw(); };
      g.append(setRow("Cube", packed ? "var(--system-gray)" : "var(--brick)", last ? `Versie ${v.n} (${newest ?? "nieuwste"})` : `Versie ${v.n}`, packed ? "Ingepakt als zip" : [last ? "Nieuwste" : null, `${files} ${files === 1 ? "bestand" : "bestanden"}`, v.feedback ? `Paste niet: ${v.feedback}` : null].filter(Boolean).join(" · "), open));
      if (curV !== v.n) continue;
      const body = el("div", "set-body stack");
      const t = el("textarea", "field is-wide"); t.rows = 2; t.value = v.notes; t.placeholder = "Notitie bij deze versie"; t.setAttribute("aria-label", `Notitie bij versie ${v.n}`);
      t.onchange = async () => { proj = await window.cad.proj.update(path, v.n, { notes: t.value }); };
      body.append(t);
      const row = el("div", "row2");
      const pack = el("button", "btn btn-ghost btn-sm", "Inpakken (zip)"); pack.type = "button"; pack.disabled = packed; if (packed) pack.title = "Is al ingepakt";
      pack.onclick = async () => { if (await brooksConfirm({ title: `Versie ${v.n} inpakken?`, message: "De map gaat naar de prullenbak, de zip blijft.", ok: "Inpakken" })) { const r = await window.cad.proj.pack(path, v.n); redraw(r.project); } };
      const del = el("button", "btn btn-danger btn-sm", "Naar prullenbak"); del.type = "button";
      del.onclick = async () => { if (await brooksConfirm({ title: `Versie ${v.n} naar de prullenbak?`, ok: "Naar prullenbak", danger: true })) redraw(await window.cad.proj.trash(path, v.n)); };
      row.append(pack, del); body.append(row); g.append(body);
    }
  };
  await draw();
}


// ---- Koppelen: the Brooks app's own screens link a print to a product or set ------------------------------------
// Phone: the Chat tab shows the list of conversations first (a chat opens from it); the round back button in the top row returns to it.
{
  const back = document.getElementById("phone-back");
  const sync = () => { const chatView = ["chat", "project", "versies"].includes(document.body.dataset.view); back.hidden = !(chatView && document.body.dataset.phone === "open"); };
  document.querySelectorAll('[data-view="chat"]').forEach((x) => x.addEventListener("click", () => { document.body.dataset.phone = "list"; sync(); }));
  back.onclick = () => { document.body.dataset.phone = "list"; show("chat"); sync(); };
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["data-view", "data-phone"] });
}
// The app opens on Projecten: nav.js, loaded last, does that (opening the chat here first showed it for a moment).
if (innerWidth < 768) { document.body.dataset.phone = "list"; } // start on the list on a phone
