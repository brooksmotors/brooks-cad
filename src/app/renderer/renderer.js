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
let bubble = null;
let cwd = "";
let key = "general"; // chat key: "general" or the project path
let transcript = []; // [{ cls, text }] saved per chat, so each project keeps its own conversation

function save() { window.cad.saveChat(key, { sessionId: sessionId ?? null, log: transcript }); }
async function openChat(newKey, newCwd, pressed, view = "chat") {
  key = newKey; cwd = newCwd;
  document.body.dataset.phone = "open"; // phone: a chat is open (the list is the other state)
  setCurrent(document.querySelectorAll("#projects button, #general"), pressed);
  if (typeof show === "function") await show(view);
  const saved = await window.cad.loadChat(key);
  sessionId = saved.sessionId ?? undefined; transcript = saved.log ?? []; log.textContent = ""; bubble = null;
  for (const m of transcript) paint(m.cls, m.text);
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
  const lines = [];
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
    const st = window.cad.stage.view(it.path).then((v) => { if (v) { line.textContent = v.title; lines.push({ it, v }); } }).catch(() => {});
    body.append(top, bottom); b.append(body);
    b.onclick = () => openChat(it.path, it.path, b, "project");
    ul.append(b);
    lines.push(st);
  }
  await Promise.all(lines.filter((x) => x instanceof Promise));
  paintOverview(lines.filter((x) => !(x instanceof Promise)));
}
// The main chat shows where every project stands; a tap opens it. (Kees in the main chat reads the same words.)
function paintOverview(rows) {
  const box = document.getElementById("overview"); box.textContent = "";
  if (!rows.length) { box.hidden = true; return; }
  box.append(el("div", "pj-lbl", "Projecten"));
  for (const { it, v } of rows) {
    const b = el("button", "pj-over-row"); b.type = "button";
    b.append(el("b", "", it.name), el("span", "", `${v.title} · versie ${v.label}`));
    b.onclick = () => openChat(it.path, it.path, [...document.querySelectorAll("#projects .list-row")].find((x) => x.title === it.path) ?? null, "project");
    box.append(b);
  }
  window.__overviewRows = rows;
  syncOverview();
}
function syncOverview() { document.getElementById("overview").hidden = !(document.body.dataset.view === "chat" && !cwd) || !window.__overviewRows?.length; }
loadSide();
// The general chat's time and the round initial of the Mac account in the strip: both real.
async function stampGeneral() { const c = await window.cad.loadChat("general"); document.getElementById("general-time").textContent = whenLabel(c.at); const t = lastKeesLine(c.log); if (t) document.querySelector("#general .row-line").textContent = t; }
stampGeneral();
window.cad.meName?.().then((n) => { const me = document.getElementById("me-sign"); if (me && typeof n === "string" && n) me.textContent = n.slice(0, 1).toUpperCase(); });
window.addEventListener("cad-done", stampGeneral);
// After a turn the open project's row shows Kees's newest line and time.
window.addEventListener("cad-done", () => {
  if (key === "general") return;
  const row = [...document.querySelectorAll("#projects .list-row")].find((r) => r.title === key); if (!row) return;
  const t = lastKeesLine(transcript); if (t) row.querySelector(".row-line").textContent = t;
  row.querySelector(".row-time").textContent = whenLabel(Date.now());
});
// Attach: a file or photo goes to Kees by path (the original stays where it is).
document.getElementById("attach-file").addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) { input.value = `Kijk naar dit bestand: ${await window.cad.readablePhoto(window.cad.pathOf(f))}`; fit(); input.focus(); } });
// New project: one quiet row; a click turns it into the name field, Enter makes the folder under ~/projecten and opens its chat.
{
  const row = document.createElement("button"); row.type = "button"; row.className = "list-row"; row.id = "new-project-row";
  const av = document.createElement("span"); av.className = "row-avatar"; av.insertAdjacentHTML("afterbegin", window.brooksIcon("Plus", { size: 22 }));
  const body = document.createElement("span"); body.className = "row-body";
  const top = document.createElement("span"); top.className = "row-top"; const t = document.createElement("span"); t.className = "row-title"; t.textContent = "Nieuw project"; top.append(t); body.append(top); row.append(av, body);
  const f = document.createElement("input"); f.className = "field is-wide"; f.placeholder = "Naam van het project"; f.hidden = true; f.setAttribute("aria-label", "Naam van een nieuw project");
  const msg = document.createElement("div"); msg.className = "notice"; msg.hidden = true;
  row.onclick = () => { row.hidden = true; f.hidden = false; f.focus(); };
  f.onblur = () => { if (!f.value.trim()) { f.hidden = true; row.hidden = false; msg.hidden = true; } };
  f.onkeydown = async (e) => {
    if (e.key === "Escape") { f.value = ""; f.blur(); return; }
    if (e.key !== "Enter" || !f.value.trim()) return;
    const r = await window.cad.createProject(f.value);
    if (!r.ok) { msg.hidden = false; msg.textContent = r.error; return; }
    f.value = ""; msg.hidden = true; f.hidden = true; row.hidden = false; await loadSide();
    const b = [...document.querySelectorAll("#projects button")].find((x) => x.title === r.path);
    if (b) b.click();
  };
  f.oninput = () => { msg.hidden = true; };
  const holder = document.createElement("div"); holder.className = "new-project"; holder.append(row, f, msg);
  document.getElementById("projects").after(holder);
}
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
function paint(cls, text) {
  const el = document.createElement(cls === "tool" ? "span" : "div");
  if (cls === "tool") el.className = "chat-time them";
  else if (cls === "ai err") { el.className = "form-error form-error-box"; el.setAttribute("role", "alert"); }
  else el.className = "bubble " + (cls === "me" ? "me" : "them");
  const prev = log.lastElementChild;
  if (prev && el.classList.contains("bubble") && prev.classList.contains("bubble") && prev.classList.contains("me") === el.classList.contains("me")) prev.classList.add("more");
  if (cls === "tool") { el.insertAdjacentHTML("afterbegin", window.brooksIcon("Cog", { size: 14 })); el.append(" " + text.replace(/^\u21b3\s*/, "")); } // old saved lines start with an arrow
  else if (cls === "ai") { el.classList.add("md"); markdown(el, text); }
  else el.textContent = text;
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}
function busy(on) { document.body.toggleAttribute("data-kees-busy", on); window.dispatchEvent(new CustomEvent("cad-busy", { detail: on })); document.querySelectorAll("#chats button, #new").forEach((x) => { x.disabled = on; }); go.hidden = on; stop.hidden = !on; input.disabled = on; if (!on) input.focus(); }

// The chat lives under the checks on a Mac and in its normal place elsewhere.
function keesTo(host) {
  const k = document.querySelector(".kees"); const row = document.querySelector(".stage-row");
  if (host) host.append(k); else if (k.parentElement !== row) row.append(k);
}

// Sends a question to Kees now. `shown` is the short line in the chat when the real question is long (a button's question).
function askKees(prompt, shown) {
  if (!prompt || !stop.hidden) return false; // Kees is busy: a second question waits
  add("me", shown ?? prompt);
  bubble = null;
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
  busy(true); const note = add("tool", "Kees vat het gesprek samen…");
  const r = await window.cad.summarizeChat(key);
  busy(false);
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

window.cad.onEvent((ev) => {
  if (ev.type === "session") sessionId = ev.id;
  else if (ev.type === "model") add("tool", `Model: ${ev.label}`);
  else if (ev.type === "text") { bubble ??= add("ai", ""); transcript[transcript.length - 1].text += ev.text; markdown(bubble, transcript[transcript.length - 1].text); log.scrollTop = log.scrollHeight; }
  else if (ev.type === "tool") { add("tool", ev.name); bubble = null; }
  else if (ev.type === "ask") {
    askText.textContent = `${ev.tool}: ${JSON.stringify(ev.input).slice(0, 300)}`;
    askBox.hidden = false;
    const answer = (ok) => { askBox.hidden = true; window.cad.answer(ev.id, ok); };
    document.getElementById("ask-yes").onclick = () => answer(true);
    document.getElementById("ask-no").onclick = () => answer(false);
  }
  else if (ev.type === "photo") window.dispatchEvent(new CustomEvent("cad-photo", { detail: ev.file }));
  else if (ev.type === "error") { add("ai err", ev.message); busy(false); save(); window.dispatchEvent(new Event("cad-fail")); }
  else if (ev.type === "done") { busy(false); save(); window.dispatchEvent(new Event("cad-done")); }
});


// ---- Views: Chat / Printer / Filament / Scan / Foto's -----------------------------------------------------------
const panel = document.getElementById("panel");
const stage = document.getElementById("stage");
const TITLES = { home: "Home", chat: "Chat", printer: "Printer", filament: "Filament", scan: "Scan", koppelen: "Koppelen", foto: "Foto's", versies: "Versies", project: "Project" };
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

async function viewPrinter() {
  const g = list("H2D");
  const btn = document.getElementById("refresh"); // the glass button in the bar
  // Skeleton (kit .bone) until the printer or the last known state answers: grey blocks where the rows will be.
  const bones = () => { const b = el("div", "bone-rows"); for (let i = 0; i < 2; i++) { const r = el("div", "set-row"); r.append(el("span", "bone bone-tile"), el("span", "bone bone-line")); b.append(r); } return b; };
  const out = el("div", ""); out.append(bones()); g.append(out);
  // Status, nozzle/bed and the AMS slots; with a time stamp when it is the last known state (printer off).
  let unitCards = [];
  const show = (s, stamp) => {
    unitCards.forEach((x) => x.remove()); unitCards = []; out.textContent = "";
    // An unreachable printer answers with an error text (it carries the address): never show it, show the one calm line.
    if (/onbereikbaar|ENETUNREACH|ECONN|ETIMEDOUT/i.test(String(s.state ?? "")) && s.nozzle == null) {
      out.append(rowOf("Printer niet bereikbaar", "staat hij aan, op dezelfde wifi?")); return;
    }
    if (stamp) out.append(rowOf("Printer niet bereikbaar, laatst gelezen", new Date(stamp).toLocaleString("nl-NL")));
    out.append(setRow("Printer", "var(--brick)", "Status", null, s.state ?? "onbekend"), setRow("Droplet", "var(--warning)", "Nozzle / bed", null, `${s.nozzle ?? "?"}° / ${s.bed ?? "?"}°`));
    for (const u of s.units ?? []) {
      const ug = list(u.name); unitCards.push(ug.parentElement);
      for (const sl of u.slots ?? []) ug.append(setRow("Droplet", sl.color || "var(--system-gray)", `${sl.slot} ${sl.material ?? "leeg"}`, null, sl.remain == null ? "?" : sl.remain + "%"));
    }
  };
  // The two AMS units as they stand next to the printer, with the spool in every slot and what is left of it (an estimate).
  const pics = await window.cad.amsImages();
  const spools = await window.cad.filament();
  const spoolKey = (sp) => String(sp.sku ?? sp.name ?? sp.material ?? "");
  const spoolName = (sp) => sp.name ?? sp.material ?? sp.sku ?? "spoel";
  let slotMap = await window.cad.slotsGet();
  const grams = await window.cad.spoolGrams();
  // Each AMS unit is a settings group: its picture, then one row per slot with the spool picker at the end and what is left under the name.
  for (const [src, label, id, n] of [[pics.ht, "AMS HT", "ht", 1], [pics.pro, "AMS 2 Pro", "pro", 4]]) {
    const ug = list(label);
    if (src) { const w = el("div", "set-body"); const im = el("img", "ams-pic"); im.src = src; im.alt = label; w.append(im); ug.append(w); }
    for (let i = 1; i <= n; i++) {
      const slot = `${id}-${i}`;
      const sel = el("select", "field slot-pick"); sel.setAttribute("aria-label", `Spoel in ${label} vak ${i}`);
      const none = el("option", "", "Leeg"); none.value = ""; sel.append(none);
      for (const sp of spools) { const o = el("option", "", spoolName(sp)); o.value = spoolKey(sp); sel.append(o); }
      sel.value = slotMap[slot] ?? "";
      const row = setRow("Droplet", "var(--system-gray)", `Vak ${i}`, "Leeg", sel);
      const sub = row.querySelector(".set-sub"), tile = row.querySelector(".set-tile");
      const paint = () => {
        const sp = spools.find((x) => spoolKey(x) === sel.value);
        const g = sp ? grams[spoolKey(sp)] : null;
        sub.textContent = !sp ? "Leeg" : g ? `ca. ${g.grams} g over` : "Begingewicht nog niet ingevuld (Filament)";
        tile.style.setProperty("--tile", !sp ? "var(--system-gray)" : g ? "var(--brick)" : "var(--warning)");
      };
      sel.onchange = async () => { slotMap = (await window.cad.slotsSet(slot, sel.value)) ?? slotMap; paint(); };
      paint(); ug.append(row);
    }
  }
  const last = await window.cad.printerLast();
  if (last?.status) show(last.status, last.at);
  btn.onclick = async () => {
    btn.disabled = true; out.textContent = ""; out.append(bones());
    const r = await window.cad.printerStatus();
    btn.disabled = false; out.textContent = "";
    let s = r.ok ? r.status : null;
    if (s && /onbereikbaar|ENETUNREACH|ECONN|ETIMEDOUT/i.test(String(s.state ?? "")) && s.nozzle == null) s = null; // an error text, not a state: fall back to the last known one
    if (s && (s.state != null || s.nozzle != null || (s.units ?? []).length)) { show(s, null); return; }
    const l = await window.cad.printerLast();
    if (l?.status) show(l.status, l.at); else { out.append(rowOf("Printer niet bereikbaar", "staat hij aan, op dezelfde wifi?")); }
  };
  btn.click();
}
async function viewFilament() {
  const c = list("Spoelen");
  const spools = await window.cad.filament();
  let grams = await window.cad.spoolGrams();
  if (!spools.length) { const e = el("div", "set-body"); e.append(el("p", "", "Geen spoelen gevonden in brooks-cad/filament-labels/spools.")); c.append(e); }
  const key = (sp) => String(sp.sku ?? sp.name ?? sp.material ?? "");
  const msg = el("div", "notice"); msg.hidden = true;
  const rows = () => {
    c.querySelectorAll(".spool").forEach((x) => x.remove());
    for (const sp of spools) {
      const rec = grams[key(sp)];
      const row = el("div", "spool");
      const b = el("button", "btn btn-ghost btn-sm", "Vraag Kees"); b.type = "button";
      b.onclick = () => toChat(`Wat kan ik met deze spoel printen en met welke instellingen? ${JSON.stringify(sp).slice(0, 600)}`);
      const now = el("input", "field is-wide"); now.inputMode = "decimal"; now.placeholder = "Begin of schatting (g)"; now.setAttribute("aria-label", `Gewicht nu in gram, ${sp.name ?? sp.material ?? "spoel"}`);
      const used = el("input", "field is-wide"); used.inputMode = "decimal"; used.placeholder = "Verbruik (g) aftrekken"; used.setAttribute("aria-label", "Verbruik in gram aftrekken");
      const save = async (g, u, tag) => { const r = await window.cad.spoolSet(sp, g, u, tag); if (r?.error) { msg.hidden = false; msg.textContent = r.error; return; } msg.hidden = true; grams = r.all; rows(); };
      now.onkeydown = (e) => { if (e.key === "Enter") save(now.value, null); };
      used.onkeydown = (e) => { if (e.key === "Enter") save(null, used.value); };
      const info = rec ? `Over: ${rec.grams} g (bijgewerkt ${new Date(rec.at).toLocaleDateString("nl-NL")}). Schatting: begin minus verbruik van de prints.` : "Nog geen begingewicht: typ wat er op de rol zat (g) en druk Enter.";
      const body = el("div", "set-body stack tight"); body.append(now, used);
      row.append(setRow("Droplet", "var(--brick)", sp.name ?? sp.material ?? sp.sku ?? "spoel", info, b), body); c.append(row);
    }
  };
  rows(); c.append(msg);
  // Prints that were sliced: take their grams off a spool once the print is done (purge is only in it if the slicer counted it).
  const use = card("Verbruik van de laatste prints");
  const usage = await window.cad.usageList();
  if (!usage.length) use.append(el("p", "", "Nog geen geslicete prints met verbruik."));
  for (const u of usage) {
    for (const [i, f] of u.filamenten.entries()) {
      const row = el("div", "stack below");
      row.append(el("span", "", `${u.bestand.split("/").pop()} · ${f.type || u.materiaal} · ${f.used_g} g`));
      const sel = el("select", "field is-wide"); sel.setAttribute("aria-label", "Van welke spoel");
      for (const sp of spools) { const o = el("option", "", sp.name ?? sp.material ?? sp.sku ?? "spoel"); o.value = String(spools.indexOf(sp)); sel.append(o); }
      const extra = el("input", "field is-wide"); extra.inputMode = "decimal"; extra.placeholder = "+ purge (g)"; extra.setAttribute("aria-label", "Extra purge in gram");
      const go = el("button", "btn btn-ghost btn-sm", "Print gedaan: aftrekken"); go.type = "button";
      go.onclick = async () => {
        const add = extra.value.trim() ? Number(extra.value.replace(",", ".")) : 0;
        if (!Number.isFinite(add) || add < 0) { msg.hidden = false; msg.textContent = "Purge: een getal vanaf 0."; return; }
        const sp = spools[Number(sel.value)]; if (!sp) return;
        const r = await window.cad.spoolSet(sp, null, f.used_g + add, `${u.file}#${i}@${u.at}`);
        if (r?.error) { msg.hidden = false; msg.textContent = r.error; return; }
        msg.hidden = true; grams = r.all; rows(); go.disabled = true; go.textContent = "Afgetrokken";
      };
      row.append(sel, extra, go); use.append(row);
    }
  }
}
function viewScan() {
  const c = card("Filamentlabel scannen");
  c.append(el("p", "", "Kies een foto van het label of de QR."));
  const fp = filePick("Foto van het label kiezen", "image/*", "Foto van het filamentlabel"); const f = fp.input;
  f.onchange = () => { if (f.files[0]) toChat(`Lees dit filamentlabel en zeg wat het is: ${window.cad.pathOf(f.files[0])}`); };
  c.append(fp);
}
async function viewFoto() {
  const c = card("Foto vanaf telefoon");
  const r = await window.cad.phoneStart();
  if (!r.url) { c.append(el("p", "", "Geen wifi-adres gevonden.")); return; }
  const img = el("img", "qr"); img.src = r.qr; img.alt = "QR";
  c.append(img, el("p", "", "Scan met je iPhone (zelfde wifi). Foto's komen hieronder."), el("p", "url", r.url));
  c.id = "photos";
  for (const f of phoneFotos) c.append(photoBtn(f));
}
// The photos that came in stay in the list when you switch tabs (until the app closes; the files are kept anyway).
const phoneFotos = [];
function photoBtn(f) {
  const b = el("button", "btn btn-primary below", "Gebruik in chat: " + f.split("/").pop()); b.type = "button";
  b.onclick = () => toChat(`Kijk naar deze foto: ${f}`);
  return b;
}
window.addEventListener("cad-photo", (e) => {
  phoneFotos.push(e.detail);
  document.getElementById("photos")?.append(photoBtn(e.detail));
});
async function show(view) {
  // a project or its versions sit inside the Chat place: Chat shows as the grey "deeper in" disc
  const place = view === "project" || view === "versies" ? "chat" : view;
  document.querySelectorAll("[data-view]").forEach((x) => {
    const on = x.dataset.view === place;
    if (x.classList.contains("hand-tab")) { x.classList.toggle("hand-tab-on", on); return; }
    x.toggleAttribute("data-on", on); x.toggleAttribute("data-path", on && view !== place);
  });
  const chat = view === "chat", project = view === "project";
  document.body.dataset.view = view;
  const chatView = chat || project || view === "versies";
  const name = cwd ? nameOfProject(cwd) : "Algemene chat";
  document.getElementById("title").textContent = project && cwd ? name : chatView ? "Chat" : TITLES[view];
  document.getElementById("title-phone").textContent = project && cwd ? name : TITLES[view] ?? "Brooks CAD";
  document.getElementById("head-name").textContent = name;
  document.getElementById("head-line").textContent = cwd ? cwd.replace(/^\/Users\/[^/]+/, "~") : "Kees";
  const av = document.getElementById("head-avatar"); if (cwd) { av.textContent = name.slice(0, 1).toUpperCase(); av.style.removeProperty("background-image"); window.brooksModelThumb?.(cwd, av); } else av.innerHTML = window.brooksKees({ size: 24 }); // Kees's lamp is the avatar of the general chat
  chatEls.forEach((x) => { if (x !== document.getElementById("ask")) x.hidden = false; });
  keesTo(null); stage.hidden = chat; panel.textContent = ""; stage.scrollTop = 0; // a new page starts at its top, not where the last one was scrolled
  syncOverview();
  document.getElementById("new").hidden = !chatView;
  document.getElementById("sections").hidden = !project; if (project) setSection(document.body.dataset.sec ?? "chat");
  document.getElementById("refresh").hidden = view !== "printer";
  document.getElementById("versies").hidden = !cwd || view === "home";
  if (!chat && !project) setCurrent(document.querySelectorAll("#projects button, #general"), null);
  if (view === "home") await viewHome();
  else if (view === "printer") await viewPrinter();
  else if (view === "filament") await viewFilament();
  else if (view === "scan") viewScan();
  else if (view === "foto") await viewFoto();
  else if (view === "versies") await viewVersies();
  else if (view === "koppelen") await viewKoppelen();
  else if (project) await viewProject();
}
// Phone: the project's parts are sections of one page (Chat, 3D, Bestanden, Stappen); on a Mac all of them sit side by side.
function setSection(id) {
  document.body.dataset.sec = id;
  document.querySelectorAll("#sections button").forEach((b) => { const on = b.dataset.sec === id; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", String(on)); });
}
document.querySelectorAll("#sections button").forEach((b) => { b.onclick = () => setSection(b.dataset.sec); });
document.querySelectorAll("[data-view]").forEach((x) => { x.onclick = (e) => { e.preventDefault(); show(x.dataset.view); }; });


// ---- Versies (per project): name, versions, notes, files, photos, feedback --------------------------------------
document.getElementById("versies").onclick = () => show("versies");
// Rename a project right where its name stands: tap the name in the chat head, type, Enter (Escape = cancel). The map keeps its name; only the project's name changes.
{
  const head = document.getElementById("head-name");
  head.addEventListener("click", () => {
    if (!cwd || head.querySelector("input")) return;
    const old = head.textContent; const path = cwd;
    const f = document.createElement("input"); f.className = "field head-rename"; f.value = old; f.maxLength = 80; f.setAttribute("aria-label", "Projectnaam");
    head.textContent = ""; head.append(f); f.focus(); f.select();
    let done = false;
    const end = async (ok) => {
      if (done) return; done = true;
      const name = f.value.trim();
      if (ok && name && name !== old) { await window.cad.proj.rename(path, name); await loadSide(); }
      head.textContent = ok && name ? name : old;
      if (cwd === path) setCurrent(document.querySelectorAll("#projects button, #general"), [...document.querySelectorAll("#projects button")].find((x) => x.title === path) ?? null);
    };
    f.onkeydown = (e) => { if (e.key === "Enter") end(true); else if (e.key === "Escape") { e.stopPropagation(); end(false); } };
    f.onblur = () => end(true);
  });
  head.title = "Tik om de naam te veranderen";
}
let curV = 0;
async function viewVersies() {
  if (!cwd) return;
  let proj = await window.cad.proj.load(cwd);
  const redraw = async (p) => { proj = p ?? proj; panel.textContent = ""; await draw(); };
  const draw = async () => {
    const head = card("Project");
    const name = el("input", "field is-wide"); name.value = proj.name; name.setAttribute("aria-label", "Projectnaam");
    name.onchange = async () => { proj = await window.cad.proj.rename(cwd, name.value); await loadSide(); setCurrent(document.querySelectorAll("#projects button, #general"), [...document.querySelectorAll("#projects button")].find((x) => x.title === cwd) ?? null); };
    head.append(name);
    const list = card("Versies"); const vrow = el("div", "row2"); list.append(vrow);
    for (const v of proj.versions) {
      const b = el("button", v.n === curV ? "btn btn-primary" : "btn btn-ghost", [`v${v.n}`, v.label === `v${v.n}` ? null : v.label, v.status].filter(Boolean).join(" · ")); b.type = "button";
      b.onclick = () => { curV = v.n; redraw(); };
      vrow.append(b);
    }
    const add = el("button", "btn btn-primary", "+ Nieuwe versie"); add.type = "button";
    add.onclick = async () => { const p = await window.cad.proj.add(cwd, ""); curV = Math.max(...p.versions.map((x) => x.n)); redraw(p); };
    vrow.append(add);
    const v = proj.versions.find((x) => x.n === curV) ?? proj.versions.at(-1);
    if (!v) return;
    curV = v.n;
    const text = (title, key) => {
      const c = card(title); const t = el("textarea", "field is-wide"); t.rows = 3; t.value = v[key];
      t.onchange = async () => { proj = await window.cad.proj.update(cwd, v.n, { [key]: t.value }); };
      c.append(t);
    };
    text(`v${v.n} · notities`, "notes");
    const files = card(`Bestanden van v${v.n}`);
    for (const [k, label] of [["f3d", "Fusion bron (.f3d)"], ["threemf", "Geslicet (.3mf)"]])
      files.append(valueRow(label, v.files[k].join(", ") || "-"));
    files.append(el("p", "hint", "STL bewaren we niet: vraag in de chat om een export uit de .f3d."));
    const pickFp = filePick("Bestand of foto kiezen", ".f3d,.f3z,.3mf,.pdf,.dxf,.svg,image/*", "Bestand of foto toevoegen", true); const pick = pickFp.input;
    pick.onchange = async () => {
      for (const f of pick.files) proj = (await window.cad.proj.addFile(cwd, v.n, window.cad.pathOf(f))) ?? proj;
      redraw();
    };
    files.append(el("p", "", "Bestand of foto toevoegen (wordt gekopieerd, het origineel blijft):"), pickFp);
    if (v.files.photo.length) files.append(valueRow("Foto's", v.files.photo.join(", ")));
    for (const f of v.files.drawing ?? []) {
      const b = el("button", "btn btn-ghost", `Maattekening openen: ${f}`); b.type = "button";
      b.onclick = () => window.cad.proj.openDrawing(cwd, v.n, f);
      files.append(b);
    }
    text("Reactie voor de volgende print", "feedback");
    const act = card("Acties"); const arow = el("div", "row2"); act.append(arow);
    const next = el("button", "btn btn-primary", `Kees maakt v${v.n + 1} met deze reactie`); next.type = "button";
    next.onclick = async () => {
      const prompt = await window.cad.proj.prompt(cwd, v.n);
      const p = await window.cad.proj.add(cwd, "");
      curV = Math.max(...p.versions.map((x) => x.n));
      toChat(prompt);
    };
    const pack = el("button", "btn btn-ghost", "Inpakken (zip)"); pack.type = "button";
    pack.onclick = async () => { if (await brooksConfirm({ title: `v${v.n} inpakken?`, message: "De map gaat naar de prullenbak, de zip blijft.", ok: "Inpakken" })) { const r = await window.cad.proj.pack(cwd, v.n); redraw(r.project); } };
    const del = el("button", "btn btn-danger", "Naar prullenbak"); del.type = "button";
    del.onclick = async () => { if (await brooksConfirm({ title: `v${v.n} naar de prullenbak?`, ok: "Naar prullenbak", danger: true })) redraw(await window.cad.proj.trash(cwd, v.n)); };
    arow.append(next, pack, del);
  };
  await draw();
}


// ---- Koppelen: the Brooks app's own screens link a print to a product or set ------------------------------------
async function viewKoppelen() {
  const g = list("Print koppelen aan product of set");
  const open = el("button", "btn btn-primary btn-sm", "Open shop"); open.type = "button";
  open.onclick = () => window.cad.openApp();
  g.append(setRow("Cube", "var(--brick)", "Open de shop in de Brooks-app", "Kies daar het product of de set en zet de print op het onderdeel.", open));
  if (!cwd) { const w = el("div", "set-body"); w.append(el("p", "hint", "Kies links een project om de bestanden van je versie hier te zien.")); g.append(w); return; }
  const proj = await window.cad.proj.load(cwd);
  const v = proj.versions.find((x) => x.n === curV) ?? proj.versions.at(-1);
  const f = list(v ? `Bestanden van ${proj.name} v${v.n}` : "Bestanden");
  if (!v) { const w = el("div", "set-body"); w.append(el("p", "hint", "Nog geen versie in dit project.")); f.append(w); return; }
  const dir = `${cwd}/.brooks-cad/v${v.n}`;
  for (const name of [...v.files.threemf, ...v.files.f3d]) {
    const b = el("button", "btn btn-ghost btn-sm", "Toon in Finder"); b.type = "button";
    b.onclick = () => window.cad.reveal(`${dir}/${name}`);
    f.append(setRow("File", name.endsWith(".3mf") ? "var(--success)" : "var(--system-purple)", name, null, b));
  }
  const w = el("div", "set-body"); w.append(el("p", "hint", "Sleep de .3mf uit Finder in het print-veld van het onderdeel in de Brooks-app.")); f.append(w);
}

// Phone: the Chat tab shows the list of conversations first (a chat opens from it); the round back button in the top row returns to it.
{
  const back = document.getElementById("phone-back");
  const sync = () => { const chatView = ["chat", "project", "versies"].includes(document.body.dataset.view); back.hidden = !(chatView && document.body.dataset.phone === "open"); };
  document.querySelectorAll('[data-view="chat"]').forEach((x) => x.addEventListener("click", () => { document.body.dataset.phone = "list"; sync(); }));
  back.onclick = () => { document.body.dataset.phone = "list"; show("chat"); sync(); };
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["data-view", "data-phone"] });
}
// Last: openChat calls show(), which needs the consts above (calling it earlier threw and left the saved chat empty).
openChat("general", "", document.getElementById("general"));
if (innerWidth < 768) { document.body.dataset.phone = "list"; } // start on the list on a phone
