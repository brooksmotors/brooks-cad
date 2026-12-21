// @ts-nocheck (browser code, checked by running the app)
// Projecten (Brooks 21 Dec): the page the app opens on. One primary button (Nieuw project), a tile per project that says which step it is at,
// and below that the filament as the real AMS photos (tap a slot to change its spool). The printer pill in the top bar lives here too.
// Loaded after project.js: it uses el(), card(), openChat(), toChat() and show() from renderer.js.
// shortcut: no background polling while the printer is idle (every read is a Kees call); a direct printer link can poll for free later.
(() => {
  const pill = document.getElementById("pill"), pillText = document.getElementById("pill-text"), pillBar = document.getElementById("pill-bar");
  document.getElementById("pill-sign").innerHTML = window.brooksIcon("Printer", { size: 18 });
  const pillOf = (s) => window.brooksPill.pillOf(s);
  let last = null; // { status, at }: the last printer status we read
  let reading = null, timer = null;

  const paintPill = () => {
    const p = pillOf(last?.status ?? null);
    pill.dataset.tone = p.tone; pillText.textContent = p.text;
    pill.title = last?.at ? `${p.title} (gelezen ${new Date(last.at).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })})` : p.title;
    pill.setAttribute("aria-label", `Printer: ${p.text}`);
    pillBar.hidden = p.percent == null; pillBar.style.setProperty("width", (p.percent ?? 0) + "%");
  };
  const notify = (title, body) => { try { new Notification(title, { body }); } catch { /* no notifications: the pill still shows it */ } };
  // One read at a time. A print that was busy and is now done or failed gives a Mac notification; while a print runs it is read every 5 minutes.
  function readPrinter() {
    if (reading) return reading;
    reading = (async () => {
      pill.setAttribute("aria-busy", "true");
      const before = pillOf(last?.status ?? null);
      const r = await window.cad.printerStatus();
      const s = r.ok ? r.status : null;
      if (s && (s.state != null || s.nozzle != null || (s.units ?? []).length)) last = { status: s, at: new Date().toISOString() };
      const now = pillOf(last?.status ?? null);
      paintPill();
      if (before.tone === "busy" && now.tone === "done") notify("Print klaar", last?.status?.job?.name ?? "De printer staat klaar.");
      if (before.tone === "busy" && now.tone === "danger") notify("Print mislukt", now.title);
      pill.removeAttribute("aria-busy"); reading = null;
      clearTimeout(timer); if (now.tone === "busy") timer = setTimeout(readPrinter, 5 * 60 * 1000);
      window.dispatchEvent(new Event("cad-printer"));
    })();
    return reading;
  }
  pill.onclick = () => { readPrinter(); show("printer"); };
  window.cad.printerLast().then((l) => { if (l?.status) { last = l; paintPill(); } if (!l?.at || Date.now() - Date.parse(l.at) > 2 * 60 * 1000) readPrinter(); });
  paintPill();

  // ---- the AMS as the photos (same geometry as the Brooks app's ams-view): the colour of the spool, its height = what is left
  const PRO = { w: 1691, h: 1024, centres: [272, 650, 1030, 1410], top: 70, bottom: 440, width: 330 };
  const HT = { w: 480, h: 967, left: 135, right: 364, top: 90, bottom: 458, display: { x: 100, y: 556, w: 285, h: 66 } };
  const abs = (e, l, t, w, h) => { e.style.setProperty("left", l + "%"); e.style.setProperty("top", t + "%"); e.style.setProperty("width", w + "%"); e.style.setProperty("height", h + "%"); return e; };
  // A spool in its bay: two flanges (the reel) with the filament wound between them; the wound part is as high as what is left.
  // An empty slot shows nothing: the product photo is the empty AMS.
  function fill(box, W, H, x, w, top, bottom, slot) {
    if (!slot || !(slot.material || slot.color)) return;
    const f = slot.remain == null ? 1 : Math.max(0, Math.min(1, slot.remain / 100));
    const reel = el("div", "ams-reel"); abs(reel, (x / W) * 100, (top / H) * 100, (w / W) * 100, ((bottom - top) / H) * 100);
    const wound = el("div", "ams-wound"); wound.style.setProperty("height", f * 100 + "%"); wound.style.setProperty("--wound", slot.color || "var(--system-gray)");
    reel.append(wound); box.append(reel);
  }
  // Tap a slot: pick a spool, type its number, or have Kees read the label photo. The choice is stored per slot (same store as the Printer page).
  let menu = null;
  const closeMenu = () => { menu?.remove(); menu = null; };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  document.addEventListener("pointerdown", (e) => { if (menu && !menu.contains(e.target) && !e.target.closest?.(".ams-lab")) closeMenu(); });
  const spoolKey = (sp) => String(sp.sku ?? sp.name ?? sp.material ?? "");
  const spoolName = (sp) => sp.name ?? sp.material ?? sp.sku ?? "spoel";
  async function slotMenu(anchor, title, slotId, spools, slotMap) {
    closeMenu();
    menu = el("div", "menu-pop slot-menu"); menu.setAttribute("role", "dialog"); menu.setAttribute("aria-label", title);
    menu.append(el("div", "menu-head", title));
    const sel = el("select", "field"); sel.setAttribute("aria-label", `Spoel in ${title}`);
    const none = el("option", "", "Leeg"); none.value = ""; sel.append(none);
    for (const sp of spools) { const o = el("option", "", spoolName(sp)); o.value = spoolKey(sp); sel.append(o); }
    sel.value = slotMap[slotId] ?? "";
    const msg = el("p", "hint", ""); msg.hidden = true;
    const apply = async (key) => { await window.cad.slotsSet(slotId, key); closeMenu(); show("home"); };
    sel.onchange = () => apply(sel.value);
    const num = el("input", "field"); num.placeholder = "Spoelnummer"; num.setAttribute("aria-label", "Spoelnummer"); num.inputMode = "text";
    num.onkeydown = (e) => {
      if (e.key !== "Enter" || !num.value.trim()) return;
      const q = num.value.trim().toLowerCase();
      const hit = spools.find((sp) => [sp.number, sp.nummer, sp.sku, sp.name].some((v) => v != null && String(v).toLowerCase() === q));
      if (hit) apply(spoolKey(hit)); else { msg.hidden = false; msg.textContent = "Geen spoel met dit nummer. Kies hierboven uit de lijst of scan het label."; }
    };
    const fp = filePick("Label fotograferen", "image/*", `Foto van het label van ${title}`);
    fp.input.onchange = () => { const f = fp.input.files[0]; if (!f) return; closeMenu(); toChat(`Lees dit filamentlabel en zeg wat het is (merk, materiaal, kleur, nummer): ${window.cad.pathOf(f)}. Het gaat in ${title}.`); };
    const body = el("div", "stack slot-menu-body"); body.append(sel, num, msg, fp);
    menu.append(body);
    const r = anchor.getBoundingClientRect();
    menu.style.setProperty("left", Math.max(8, Math.min(r.left, innerWidth - 300)) + "px"); menu.style.setProperty("top", r.bottom + 8 + "px");
    document.body.append(menu);
    sel.focus();
  }

  async function amsPicture(units, spools, slotMap) {
    const pics = await window.cad.amsImages();
    const ht = units.find((u) => /HT/i.test(u.name ?? "")), pro = units.find((u) => /pro/i.test(u.name ?? ""));
    const wrap = el("div", "ams-wrap"), labs = el("div", "ams-wrap ams-labels");
    const htBox = el("div", "ams-box ams-box-ht"), proBox = el("div", "ams-box ams-box-pro");
    htBox.style.setProperty("aspect-ratio", `${HT.w} / ${HT.h}`); proBox.style.setProperty("aspect-ratio", `${PRO.w} / ${PRO.h}`);
    for (const [box, src] of [[htBox, pics.ht], [proBox, pics.pro]]) { if (!src) continue; const i = el("img", "ams-img"); i.alt = ""; i.src = src; box.append(i); }
    fill(htBox, HT.w, HT.h, HT.left, HT.right - HT.left, HT.top, HT.bottom, ht?.slots?.[0]);
    const cover = el("div", "ams-cover"); abs(cover, (HT.display.x / HT.w) * 100, (HT.display.y / HT.h) * 100, (HT.display.w / HT.w) * 100, (HT.display.h / HT.h) * 100); htBox.append(cover); // the sample display reading is hidden: the real one is unknown until the printer is read
    PRO.centres.forEach((c, i) => fill(proBox, PRO.w, PRO.h, c - PRO.width / 2, PRO.width, PRO.top, PRO.bottom, pro?.slots?.[i]));
    wrap.append(htBox, proBox);
    const lab = (slot, id, i, unit) => {
      const d = el("button", "ams-lab"); d.type = "button"; const title = `${unit} vak ${i}`; d.setAttribute("aria-label", `${title}: spoel wijzigen`);
      const chosen = spools.find((sp) => spoolKey(sp) === slotMap[`${id}-${i}`]);
      d.append(el("b", "", chosen ? spoolName(chosen) : slot?.material || slot?.color ? (slot.material ?? "Spoel") : "Leeg"), el("span", "set-sub", slot?.remain != null ? slot.remain + "%" : ""));
      d.onclick = () => slotMenu(d, title, `${id}-${i}`, spools, slotMap);
      return d;
    };
    const l1 = el("div", "ams-lab-ht"); l1.append(lab(ht?.slots?.[0], "ht", 1, "AMS HT")); const l2 = el("div", "ams-lab-pro"); for (let i = 0; i < 4; i++) l2.append(lab(pro?.slots?.[i], "pro", i + 1, "AMS 2 Pro"));
    labs.append(l1, l2);
    const has = (s) => !!(s && (s.material || s.color));
    return { wrap, labs, empty: [has(ht?.slots?.[0]) ? null : "AMS HT vak 1", ...[0, 1, 2, 3].map((i) => (has(pro?.slots?.[i]) ? null : `AMS 2 Pro vak ${i + 1}`))].filter(Boolean) };
  }

  // ---- the print library: a tile per project, a picture of its latest 3D model
  const snapKey = (p, v, f) => `cad-thumb:${p}:v${v}:${f}`;
  const queue = []; let running = false;
  async function drain() {
    if (running) return; running = true;
    while (queue.length) {
      const job = queue.shift();
      try {
        const m = await window.cad.mesh.load(job.path);
        if (!m?.ok) continue;
        const url = window.brooksViewer.snapshot(job.tile, m.positions, 320, 240);
        try { localStorage.setItem(snapKey(job.path, m.version, m.file), url); } catch { /* storage full: the picture is made again next time */ }
        job.tile.style.setProperty("background-image", `url("${url}")`); job.tile.dataset.shot = ""; job.after?.();
      } catch { /* no picture: the cube stays */ }
    }
    running = false;
  }
  /** A small 3D picture of a project's latest model on any round or square node (the chat list's logo, the chat head). Same cache and queue as the tiles. */
  window.brooksModelThumb = async function (path, node) {
    try {
      const pr = await window.cad.proj.load(path);
      const v = [...(pr?.versions ?? [])].reverse().find((x) => x.status !== "ingepakt" && x.files.threemf.length);
      if (!v) return;
      const cached = localStorage.getItem(snapKey(path, v.n, v.files.threemf[0]));
      if (cached) { node.textContent = ""; node.style.setProperty("background-image", `url("${cached}")`); node.dataset.shot = ""; return; }
      queue.push({ path, tile: node, after: () => { node.textContent = ""; } }); drain();
    } catch { /* no picture: the letter stays */ }
  };
  for (const [p, n] of window.thumbWait ?? []) window.brooksModelThumb(p, n); // rows drawn before this script ran
  window.thumbWait = [];
  const open = (path) => openChat(path, path, [...document.querySelectorAll("#projects button")].find((x) => x.title === path) ?? null, "project");
  const NEXT = ["Ontwerpen in Claude", "Ontwerp ophalen", "Proefprint", "Echte print", "Klaar"];
  async function library(body) {
    const { projects } = await window.cad.projects();
    if (!projects.length) { body.append(el("p", "hint", "Nog geen projecten.")); return; }
    const grid = el("div", "lib-grid"); body.append(grid);
    for (const it of projects.slice(0, 6)) {
      const [pr, view] = await Promise.all([window.cad.proj.load(it.path), window.cad.stage.view(it.path)]);
      const v = [...(pr?.versions ?? [])].reverse().find((x) => x.status !== "ingepakt" && x.files.threemf.length);
      const tile = el("div", "group lib-tile");
      const thumb = el("button", "viewer lib-thumb"); thumb.type = "button"; thumb.setAttribute("aria-label", `Open ${it.name}`);
      thumb.insertAdjacentHTML("afterbegin", window.brooksIcon("Cube", { size: 28, cls: "lib-cube" }));
      const cached = v ? localStorage.getItem(snapKey(it.path, v.n, v.files.threemf[0])) : null;
      if (cached) { thumb.style.setProperty("background-image", `url("${cached}")`); thumb.dataset.shot = ""; }
      else if (v) { queue.push({ path: it.path, tile: thumb }); }
      thumb.onclick = () => open(it.path);
      const text = el("div", "lib-text"); text.append(el("div", "set-title", it.name), el("div", "set-sub", view.step >= 4 ? "Klaar" : `Nu: ${NEXT[view.step]}`));
      const go = el("button", "btn btn-ghost btn-sm", "Verder"); go.type = "button"; go.setAttribute("aria-label", `Verder met ${it.name}`);
      go.onclick = () => open(it.path);
      tile.append(thumb, text, go); grid.append(tile);
    }
    drain();
    if (projects.length > 6) { const all = el("button", "btn btn-ghost btn-sm lib-all", "Alle projecten"); all.type = "button"; all.onclick = () => show("chat"); body.append(all); }
  }

  // The one primary button: it turns into the name field; Enter (or the button) makes the folder under ~/projecten and opens the project.
  function newProject() {
    const box = el("div", "pj-new");
    const btn = el("button", "btn btn-primary pj-main", "Nieuw project"); btn.type = "button";
    const name = el("input", "field"); name.placeholder = "Hoe heet het onderdeel?"; name.hidden = true; name.setAttribute("aria-label", "Naam van het nieuwe project");
    const msg = el("p", "notice"); msg.hidden = true;
    const make = async () => {
      if (!name.value.trim()) { name.focus(); return; }
      const r = await window.cad.createProject(name.value);
      if (!r.ok) { msg.hidden = false; msg.textContent = r.error; return; }
      await loadSide(); open(r.path);
    };
    btn.onclick = () => { if (name.hidden) { name.hidden = false; btn.textContent = "Maak project"; name.focus(); } else make(); };
    name.onkeydown = (e) => { if (e.key === "Enter") make(); if (e.key === "Escape") show("home"); };
    name.oninput = () => { msg.hidden = true; };
    box.append(name, btn, msg);
    return box;
  }

  window.viewHome = async function viewHome() {
    const l = await window.cad.printerLast();
    if (l?.status && (!last || Date.parse(l.at) > Date.parse(last.at))) { last = l; paintPill(); }
    const head = el("div", "pj-top");
    head.append(el("h1", "pj-head", "Welk onderdeel?"), el("p", "pj-sub", "Kies een project. Daarin staat wat je nu doet."), newProject());
    panel.append(head);
    const lib = el("div", "page-section"); const lb = el("div", "lib-body"); lib.append(lb); panel.append(lib);
    await library(lb);
    // Filament: the AMS photos with the spools in them
    const fil = card("Filament");
    const units = last?.status?.units ?? [];
    if (!units.length) {
      fil.append(el("p", "hint", "De AMS is nog niet gelezen."));
      const read = el("button", "btn btn-ghost btn-sm", "Lees de printer"); read.type = "button"; read.onclick = async () => { read.disabled = true; await readPrinter(); show("home"); }; fil.append(read);
    } else {
      const a = await amsPicture(units, await window.cad.filament(), await window.cad.slotsGet());
      fil.append(a.wrap, a.labs);
      const row = el("div", "row2 lib-actions ams-actions");
      if (a.empty.length) { const load = el("button", "btn btn-ghost btn-sm", `Laad filament (${a.empty[0].replace(/^AMS (HT|2 Pro) /, "")} leeg)`); load.type = "button"; load.title = "Kies welke spoel in dit vak zit"; load.onclick = () => show("printer"); row.append(load); }
      const scan = el("button", "btn btn-ghost btn-sm", "Scan een spoel"); scan.type = "button"; scan.onclick = () => show("printer"); row.append(scan);
      fil.append(row);
    }
  };
  // Home always talks to the general chat: Kees on the right is the main chat, a project starts from it.
  document.querySelectorAll('[data-view="home"]').forEach((x) => { x.onclick = (e) => { e.preventDefault(); openChat("general", "", document.getElementById("general"), "home"); }; });
})();
