// @ts-nocheck (browser code, not Node: checked by running the app)
// Top bar: the round back button (history, hold = path) and the search pill with Kees's lamp, like the Brooks app's bar.
// Loaded after renderer.js and project.js: it wraps show() to record where you have been, and reads the same globals.
(() => {
  const back = document.getElementById("back"), pill = document.getElementById("bar-search");
  const q = document.getElementById("bar-q"), lamp = document.getElementById("lamp");
  back.insertAdjacentHTML("afterbegin", window.brooksIcon("ChevronLeft", { size: 18 }));
  pill.insertAdjacentHTML("afterbegin", window.brooksIcon("Search", { size: 16 }));
  lamp.innerHTML = window.brooksKees({ size: 20 });

  // ---- History: every page you opened, newest last; the app keeps its own stack the same way
  let stack = [{ view: "home", key: "general", cwd: "" }], going = false, menu = null; // the start page counts as the first stop

  const CHATLIKE = new Set(["chat", "project", "versies"]);
  const nameOf = (e) => (CHATLIKE.has(e.view) ? (e.key === "general" ? "Algemene chat" : e.cwd.split("/").pop()) + (e.view === "versies" ? " · versies" : "") : TITLES[e.view]);
  const sync = () => { back.disabled = stack.length < 2; };
  const orig = show;
  show = async (view) => {
    if (!going) {
      const e = { view, key, cwd };
      const top = stack.at(-1);
      if (!top || top.view !== e.view || top.key !== e.key) { stack.push(e); if (stack.length > 50) stack.shift(); }
    }
    sync();
    return orig(view);
  };
  async function restore(e) {
    going = true;
    try {
      if (CHATLIKE.has(e.view)) {
        const pressed = e.key === "general" ? document.getElementById("general") : [...document.querySelectorAll("#projects button")].find((b) => b.title === e.key) ?? null;
        await openChat(e.key, e.cwd, pressed, e.view);
      } else await orig(e.view);
    } finally { going = false; sync(); }
  }
  async function goBack(n) { close(); if (stack.length <= n) return; stack.length -= n; await restore(stack.at(-1)); }
  function close() { menu?.remove(); menu = null; }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  // Mac key (Apple HIG): Cmd+[ is Back, the same one step as the round button.
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key === "[" && !back.disabled) { e.preventDefault(); goBack(1); }
  });
  function showPath() {
    close();
    menu = document.createElement("div"); menu.className = "menu-pop"; menu.setAttribute("role", "menu");
    const h = document.createElement("div"); h.className = "menu-head"; h.textContent = "Terug naar"; menu.append(h);
    // newest first, without the page you are on
    stack.slice(0, -1).map((e, i) => ({ e, i })).reverse().forEach(({ e, i }) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-row"; b.setAttribute("role", "menuitem");
      const t = document.createElement("span"); t.textContent = nameOf(e); b.append(t);
      b.onclick = () => { close(); goBack(stack.length - 1 - i); };
      menu.append(b);
    });
    const r = back.getBoundingClientRect(); menu.style.left = r.left + "px"; menu.style.top = r.bottom + 8 + "px";
    document.body.append(menu);
  }
  let timer = 0, held = false;
  back.addEventListener("pointerdown", (e) => { if (back.disabled || e.button) return; held = false; timer = setTimeout(() => { held = true; showPath(); }, 450); });
  back.addEventListener("pointerup", () => { clearTimeout(timer); });
  back.addEventListener("pointerleave", () => clearTimeout(timer));
  back.addEventListener("click", (e) => { if (held) { held = false; return; } goBack(1); });
  back.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!back.disabled) showPath(); });
  document.addEventListener("pointerdown", (e) => { if (menu && !menu.contains(e.target) && e.target !== back && !back.contains(e.target)) close(); });

  // ---- Search: real CAD data, grouped; Enter opens the first hit
  let res = null, hits = [], at = 0, chatText = null;
  async function chats() {
    if (chatText) return chatText;
    const side = await window.cad.projects();
    const keys = [["general", "", "Algemene chat"], ...side.projects.map((p) => [p.path, p.path, p.name])];
    chatText = [];
    for (const [k, c, name] of keys) {
      const s = await window.cad.loadChat(k).catch(() => null);
      chatText.push({ key: k, cwd: c, name, text: (s?.log ?? []).filter((m) => m.cls !== "tool").map((m) => m.text) });
    }
    return chatText;
  }
  const openProject = (p) => { const b = [...document.querySelectorAll("#projects button")].find((x) => x.title === p) ?? null; openChat(p, p, b, "project"); };
  const name0 = (c) => c.split("/").pop();
  async function find(term) {
    const t = term.toLowerCase(), has = (s) => String(s ?? "").toLowerCase().includes(t);
    const side = await window.cad.projects(), out = [];
    const add = (group, icon, label, line, run) => out.push({ group, icon, label, line, run });
    // On an open project the search looks in THAT project first (its files and its chat); the rest of the app follows below (Brooks 21 Dec, same rule as the web app's costing sheet).
    const inProject = document.body.dataset.view === "project" && cwd;
    if (inProject) {
      for (const f of Object.values(window.__projFiles ?? {}).flat().filter((x) => typeof x === "string" && has(x))) add("In dit project", "File", f, "Bestand", () => { show("project"); setSection("bestanden"); });
      const mine = (await chats()).find((c) => c.cwd === cwd);
      for (const line of (mine?.text ?? []).filter(has).slice(0, 5)) add("In dit project", "MessageCircle", name0(cwd), line.replace(/\s+/g, " ").slice(0, 60), () => { show("project"); setSection("chat"); });
    }
    for (const [view, name] of Object.entries(TITLES)) if (!["project", "versies"].includes(view) && has(name)) add("Schermen", "Cube", name, "", () => show(view));
    for (const p of side.projects) if (has(p.name)) add("Projecten", "Folder", p.name, "Project", () => openProject(p.path));
    for (const b of side.builds) if (has(b.name)) add("Prints klaar", "Printer", b.name, "Klaar om te printen", () => { show("chat"); toChat(`Bekijk ${b.path}: is dit klaar om te printen?`); });
    for (const sp of await window.cad.filament().catch(() => [])) if ([sp.name, sp.material, sp.brand, sp.colour, sp.color, sp.sku].some(has)) add("Filament", "Spool", sp.name ?? sp.material ?? "Spoel", sp.material ?? "", () => show("printer"));
    for (const c of await chats()) {
      const line = c.text.find(has);
      if (line) add("Chats", "MessageCircle", c.name, line.replace(/\s+/g, " ").slice(0, 60), () => (c.key === "general" ? (show("chat"), openChat("general", "", document.getElementById("general"))) : openProject(c.cwd)));
    }
    return out.slice(0, 40);
  }
  function paintHits() {
    res?.remove(); res = null;
    if (!hits.length && !q.value.trim()) return;
    res = document.createElement("div"); res.className = "menu-pop"; res.setAttribute("role", "listbox");
    if (!hits.length) { const h = document.createElement("div"); h.className = "menu-head"; h.textContent = "Niets gevonden"; res.append(h); }
    let last = "";
    hits.forEach((h, i) => {
      if (h.group !== last) { last = h.group; const g = document.createElement("div"); g.className = "menu-head"; g.textContent = h.group; res.append(g); }
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-row"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(i === at));
      b.insertAdjacentHTML("afterbegin", window.brooksIcon(h.icon, { size: 18 }));
      const s = document.createElement("span"); s.textContent = h.label; b.append(s);
      if (h.line) { const l = document.createElement("span"); l.className = "menu-line"; l.textContent = h.line; b.append(l); }
      b.onmousedown = (e) => e.preventDefault();
      b.onclick = () => { closeHits(); q.value = ""; filterList(""); h.run(); };
      res.append(b);
    });
    const r = pill.getBoundingClientRect(); res.style.top = r.bottom + 8 + "px"; res.style.right = window.innerWidth - r.right + "px"; res.style.minWidth = r.width + "px";
    document.body.append(res);
  }
  const closeHits = () => { res?.remove(); res = null; hits = []; };
  let seq = 0;
  // One search: the list on the left filters while you type (when it is in view), the popup finds the rest.
  const filterList = (term) => {
    document.querySelectorAll("#projects .list-row").forEach((r) => { r.hidden = !!term && !r.textContent.toLowerCase().includes(term.toLowerCase()); });
    // a section head with nothing under it goes away while filtering
    for (const id of ["projects"]) { const head = document.getElementById(id).previousElementSibling; if (head?.classList.contains("nav-head")) head.hidden = !!term && !document.querySelector(`#${id} .list-row:not([hidden])`); }
  };
  q.addEventListener("input", () => filterList(q.value.trim()));
  // The pill says what it searches: this project first while one is open.
  const hint = () => { q.placeholder = document.body.dataset.view === "project" && cwd ? "Zoek in dit project of vraag Kees" : "Zoek of vraag Kees"; };
  new MutationObserver(hint).observe(document.body, { attributes: true, attributeFilter: ["data-view"] }); hint();
  q.addEventListener("input", async () => {
    const term = q.value.trim(), mine = ++seq;
    if (!term) return closeHits();
    const found = await find(term);
    if (mine !== seq) return;
    hits = found; at = 0; paintHits();
  });
  q.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { q.value = ""; filterList(""); closeHits(); q.blur(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (hits.length) { at = (at + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length; paintHits(); } }
    else if (e.key === "Enter" && hits[at]) { e.preventDefault(); const h = hits[at]; closeHits(); q.value = ""; filterList(""); h.run(); }
  });
  q.addEventListener("blur", () => setTimeout(closeHits, 120));
  q.addEventListener("focus", () => { if (q.value.trim()) q.dispatchEvent(new Event("input")); });
  window.addEventListener("cad-done", () => { chatText = null; });
  document.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); q.focus(); q.select(); } });

  // ---- Kees's lamp: opens him right here (his side is on every page; Chat is his whole page); words in the pill go to him
  lamp.addEventListener("click", () => {
    const ask = q.value.trim();
    closeHits(); q.value = "";
    if (ask) toChat(ask); else document.getElementById("input").focus();
  });
  // his lines move while he answers (the stop button shows exactly then), the sad mouth after a quiet moment
  // (the twin turns sad after a quiet moment: that is for the voice; here he only moves while answering and smiles when idle)
  const lampSvg = lamp.querySelector("svg"), stopBtn = document.getElementById("stop");
  let stopTalk = null;
  setInterval(() => {
    const talking = !stopBtn.hidden;
    if (talking && !stopTalk) stopTalk = window.brooksKeesTalk(lampSvg, () => 1);
    else if (!talking && stopTalk) {
      stopTalk(); stopTalk = null;
      lampSvg.querySelectorAll(".kees-line").forEach((l) => l.removeAttribute("transform"));
      lampSvg.querySelector(".kees-smile").style.opacity = "1"; lampSvg.querySelector(".kees-sad").style.opacity = "0";
    }
  }, 150);
  sync();
  openChat("general", "", null, "home"); // the app opens on Home, Kees on the right is the general chat
  if (innerWidth < 768) document.body.dataset.phone = "list";
})();
