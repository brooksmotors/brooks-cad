// @ts-nocheck (browser code, checked by running the app)
// Projecten (Brooks 21 Dec): the page the app opens on. One primary button (Nieuw project), a tile per project that says which step it is at,
// The Printer page is here too: the state in words and the filament as the real AMS photos (tap a slot to change its spool). The printer pill in the top bar lives here too.
// Loaded after project.js: it uses el(), card(), openChat(), toChat() and show() from renderer.js.
// shortcut: no background polling while the printer is idle (every read is a Kees call); a direct printer link can poll for free later.
(() => {
  const pill = document.getElementById("pill"), pillText = document.getElementById("pill-text"), pillBar = document.getElementById("pill-bar");
  document.getElementById("pill-sign").innerHTML = window.brooksIcon("Printer", { size: 18 });
  const pillOf = (s) => window.brooksPill.pillOf(s);
  let last = null; // { status, at }: the last printer status we read
  let failed = false; // the newest read gave no answer: what we knew before is no longer "now"
  let reading = null, timer = null;

  const paintPill = () => {
    const p = failed ? { tone: "off", text: "Geen antwoord", percent: null, title: "Staat de printer aan, op dezelfde wifi?" } : pillOf(last?.status ?? null);
    pill.dataset.tone = p.tone; pillText.textContent = p.text;
    pill.title = last?.at ? `${p.title} (gelezen ${new Date(last.at).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })})` : p.title;
    pill.setAttribute("aria-label", `Printer: ${p.text}`);
    pillBar.hidden = p.percent == null; pillBar.style.setProperty("width", (p.percent ?? 0) + "%");
  };
  /** The project page asks this: is the printer off or out of reach at the last read? */
  window.brooksPrinterOff = () => failed || (!!last && pillOf(last.status).tone === "off");
  const notify = (title, body) => { try { new Notification(title, { body }); } catch { /* no notifications: the pill still shows it */ } };
  // One read at a time. A print that was busy and is now done or failed gives a Mac notification; while a print runs it is read every 5 minutes.
  function readPrinter() {
    if (reading) return reading;
    reading = (async () => {
      pill.setAttribute("aria-busy", "true");
      const before = pillOf(last?.status ?? null);
      const r = await window.cad.printerStatus();
      const s = r.ok ? r.status : null;
      if (s && (s.state != null || s.nozzle != null || (s.units ?? []).length)) { last = { status: s, at: new Date().toISOString() }; failed = false; } else failed = true;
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
  pill.onclick = () => show("printer"); // the page reads the printer itself when the last read is old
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
    const apply = async (key) => { const r = await window.cad.slotsSet(slotId, key); if (r?.error) { msg.hidden = false; msg.textContent = r.error; return; } closeMenu(); show(document.body.dataset.view, { keep: true }); };
    // A filament for the loose spool holder does not belong in the AMS: said here, before it is in the slot (Brooks 22 Dec).
    const anyway = el("button", "btn btn-ghost btn-sm", "Toch in dit vak"); anyway.type = "button"; anyway.hidden = true;
    const choose = async (key) => {
      const sp = spools.find((x) => spoolKey(x) === key), g = sp && await window.cad.guideFor(spoolName(sp));
      msg.hidden = anyway.hidden = !g?.loose; if (!g?.loose) return apply(key);
      msg.textContent = `${g.key} hoort op de losse spoelhouder achter op de printer, niet in de AMS.`; anyway.onclick = () => apply(key); place();
    };
    sel.onchange = () => choose(sel.value);
    const num = el("input", "field"); num.placeholder = "Spoelnummer"; num.setAttribute("aria-label", "Spoelnummer"); num.inputMode = "text";
    num.onkeydown = (e) => {
      if (e.key !== "Enter" || !num.value.trim()) return;
      const q = num.value.trim().toLowerCase();
      const hit = spools.find((sp) => [sp.number, sp.nummer, sp.sku, sp.name].some((v) => v != null && String(v).toLowerCase() === q));
      if (hit) choose(spoolKey(hit)); else { msg.hidden = false; msg.textContent = "Geen spoel met dit nummer. Kies hierboven uit de lijst of scan het label."; }
    };
    const fp = filePick("Label fotograferen", "image/*", `Foto van het label van ${title}`);
    fp.input.onchange = () => { const f = fp.input.files[0]; if (!f) return; closeMenu(); askKees(`Lees dit filamentlabel en zeg wat het is (merk, materiaal, kleur, nummer): ${window.cad.pathOf(f)}. Het gaat in ${title}.`, `Welk filament is dit? Het gaat in ${title}.`); };
    const body = el("div", "stack slot-menu-body"); body.append(sel, num, msg, anyway, fp);
    menu.append(body);
    const r = anchor.getBoundingClientRect(), place = () => menu?.style.setProperty("top", Math.max(8, Math.min(r.bottom + 8, innerHeight - menu.offsetHeight - 8)) + "px"); // never past the edge of the window
    menu.style.setProperty("left", Math.max(8, Math.min(r.left, innerWidth - 300)) + "px"); document.body.append(menu); place();
    sel.focus();
  }

  async function amsPicture(units, spools, slotMap, grams = {}) {
    const pics = await window.cad.amsImages();
    const ht = units.find((u) => /HT/i.test(u.name ?? "")), pro = units.find((u) => /pro/i.test(u.name ?? ""));
    const wrap = el("div", "ams-wrap"), labs = el("div", "ams-wrap ams-labels");
    const htBox = el("div", "ams-box ams-box-ht"), proBox = el("div", "ams-box ams-box-pro");
    htBox.style.setProperty("aspect-ratio", `${HT.w} / ${HT.h}`); proBox.style.setProperty("aspect-ratio", `${PRO.w} / ${PRO.h}`);
    for (const [box, src] of [[htBox, pics.ht], [proBox, pics.pro]]) { if (!src) continue; const i = el("img", "ams-img"); i.alt = ""; i.src = src; box.append(i); }
    // What the printer read wins; else the spool chosen for the slot, in its own colour if the spool file has one.
    const pick = (id, i, read) => { if (read && (read.material || read.color)) return read; const sp = spools.find((x) => spoolKey(x) === slotMap[`${id}-${i}`]); return sp ? { material: spoolName(sp), color: /^#[0-9a-f]{6}$/i.test(sp.color ?? "") ? sp.color : null } : null; };
    fill(htBox, HT.w, HT.h, HT.left, HT.right - HT.left, HT.top, HT.bottom, pick("ht", 1, ht?.slots?.[0]));
    const cover = el("div", "ams-cover"); abs(cover, (HT.display.x / HT.w) * 100, (HT.display.y / HT.h) * 100, (HT.display.w / HT.w) * 100, (HT.display.h / HT.h) * 100); htBox.append(cover); // the sample display reading is hidden: the real one is unknown until the printer is read
    PRO.centres.forEach((c, i) => fill(proBox, PRO.w, PRO.h, c - PRO.width / 2, PRO.width, PRO.top, PRO.bottom, pick("pro", i + 1, pro?.slots?.[i])));
    wrap.append(htBox, proBox);
    const lab = (slot, id, i, unit) => {
      const d = el("button", "ams-lab"); d.type = "button"; const title = `${unit} vak ${i}`; d.setAttribute("aria-label", `${title}: spoel wijzigen`);
      const chosen = spools.find((sp) => spoolKey(sp) === slotMap[`${id}-${i}`]);
      d.append(el("b", "", chosen ? spoolName(chosen) : slot?.material || slot?.color ? (slot.material ?? "Spoel") : slot ? "Leeg" : "Kies spoel"), el("span", "set-sub", chosen && grams[spoolKey(chosen)] ? `ca. ${grams[spoolKey(chosen)].grams} g` : slot?.remain != null ? slot.remain + "%" : `Vak ${i}`));
      d.onclick = () => slotMenu(d, title, `${id}-${i}`, spools, slotMap);
      return d;
    };
    const names = el("div", "ams-wrap ams-names"); names.append(el("p", "ams-lab-ht", "AMS HT"), el("p", "ams-lab-pro", "AMS 2 Pro"));
    const l1 = el("div", "ams-lab-ht"); l1.append(lab(ht?.slots?.[0], "ht", 1, "AMS HT")); const l2 = el("div", "ams-lab-pro"); for (let i = 0; i < 4; i++) l2.append(lab(pro?.slots?.[i], "pro", i + 1, "AMS 2 Pro"));
    labs.append(l1, l2);
    const has = (s) => !!(s && (s.material || s.color));
    return { wrap, names, labs, empty: [has(ht?.slots?.[0]) ? null : "AMS HT vak 1", ...[0, 1, 2, 3].map((i) => (has(pro?.slots?.[i]) ? null : `AMS 2 Pro vak ${i + 1}`))].filter(Boolean) };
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
  const modelOf = (pr) => [...(pr?.versions ?? [])].reverse().find((x) => x.status !== "ingepakt" && x.files.threemf.length);
  // The picture of a project's newest model; the cube stays when there is no model yet.
  function thumbButton(it, v, cls) {
    const t = el("button", `viewer lib-thumb ${cls}`.trim()); t.type = "button"; t.setAttribute("aria-label", `Open ${it.name}`);
    t.insertAdjacentHTML("afterbegin", window.brooksIcon("Cube", { size: 28, cls: "lib-cube" }));
    const cached = v ? localStorage.getItem(snapKey(it.path, v.n, v.files.threemf[0])) : null;
    if (cached) { t.style.setProperty("background-image", `url("${cached}")`); t.dataset.shot = ""; } else if (v) queue.push({ path: it.path, tile: t });
    t.onclick = () => open(it.path);
    return t;
  }
  // The four steps as four short bars: filled = done, blue = now.
  function stepBars(step) {
    const b = el("div", "pj-bars"); b.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 4; i++) b.append(el("span", i < step ? "is-done" : i === step ? "is-now" : ""));
    return b;
  }

  // New project: the button turns into the name field; Enter (or the button) makes the folder under ~/projecten and opens the project.
  function newProject(primary) {
    const box = el("div", "pj-new");
    const btn = el("button", primary ? "btn btn-primary" : "btn btn-ghost", "Nieuw project"); btn.type = "button";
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
    const here = pageHere(), l = await window.cad.printerLast();
    if (l?.status && (!last || Date.parse(l.at) > Date.parse(last.at))) { last = l; paintPill(); }
    const { projects } = await window.cad.projects();
    const all = await Promise.all(projects.map(async (it) => { const [pr, view] = await Promise.all([window.cad.proj.load(it.path), window.cad.stage.view(it.path)]); return { it, v: modelOf(pr), view }; }));
    if (!here()) return;
    // Newest project that is not finished yet goes first and big: that is what you were doing.
    // A part you already started wins over one that is still an empty idea.
    const now = all.find((x) => x.view.step > 0 && x.view.step < 4) ?? all.find((x) => x.view.step < 4) ?? null;
    const top = el("div", "pj-grid");
    const act = el("div", "pj-act");
    if (now) {
      const go = el("button", "btn btn-primary", "Verder met dit onderdeel"); go.type = "button"; go.setAttribute("aria-label", `Verder met ${now.it.name}`); go.onclick = () => open(now.it.path);
      const row = el("div", "pj-go"); row.append(go);
      act.append(el("h1", "pj-head", now.it.name), el("p", "pj-say", now.view.title), stepBars(now.view.step), row, newProject(false));
      const pic = el("div", "group pj-stage lib-hero"); pic.append(thumbButton(now.it, now.v, "")); top.append(act, pic);
    } else {
      act.append(el("h1", "pj-head", all.length ? "Alles is klaar." : "Je eerste onderdeel."), el("p", "pj-say", all.length ? "Begin iets nieuws, of open een onderdeel hieronder." : "Geef het een naam. Daarna ontwerp je het in Claude."), newProject(true));
      top.append(act);
    }
    panel.append(top);
    const rest = all.filter((x) => x !== now);
    if (rest.length) {
      const lib = el("div", "page-section"), grid = el("div", "lib-grid"); lib.append(el("h2", "group-label", now ? "Andere onderdelen" : "Onderdelen"), grid); panel.append(lib);
      const tileOf = ({ it, v, view }) => {
        const tile = el("div", "group lib-tile"), text = el("button", "lib-text"); text.type = "button"; text.onclick = () => open(it.path);
        text.append(el("div", "set-title", it.name), el("div", "set-sub", view.title)); tile.append(thumbButton(it, v, ""), text, stepBars(view.step)); return tile;
      };
      grid.append(...rest.slice(0, 6).map(tileOf));
      if (rest.length > 6) { const more = el("button", "btn btn-ghost btn-sm lib-all", `Toon alle ${rest.length}`); more.type = "button"; more.onclick = () => { grid.append(...rest.slice(6).map(tileOf)); more.remove(); drain(); }; lib.append(more); }
    }
    drain();
  };
  // ---- Printer: one sentence about the printer, then both AMS units side by side as they stand on it; the spools' numbers are folded away
  const agoOf = (iso) => new Date(iso).toLocaleString("nl-NL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const wordsOf = (p, s) => {
    const off = failed || (s && p.tone === "off");
    if (reading) return off ? ["Printer staat uit.", "Of hij is niet bereikbaar. Ik kijk nu opnieuw, dat duurt even."] : ["Printer lezen.", "Dit duurt even."];
    if (failed) return ["Geen antwoord van de printer.", "Staat hij aan? Lees hem daarna opnieuw."];
    if (p.tone === "off") return s ? ["Printer staat uit.", "Of hij is niet bereikbaar. Zet hem aan en lees hem opnieuw."] : ["Printer nog niet gelezen.", "Lees hem om te zien hoe hij erbij staat."];
    if (p.tone === "danger") return ["Er ging iets mis.", p.title];
    if (p.tone === "busy") return ["Printer is bezig.", [p.text, s?.job?.name].filter(Boolean).join(" · ")];
    if (p.tone === "done") return ["Klaar om te printen.", "Kies een project om te beginnen."];
    return [`Printer: ${p.text.toLowerCase()}.`, p.title];
  };
  window.viewPrinter = async function viewPrinter() {
    const here = pageHere(); if (!last) { const l = await window.cad.printerLast(); if (l?.status) last = l; }
    if (!here()) return;
    const top = el("div", "pj-top"); panel.append(top);
    const paintTop = () => {
      const s = last?.status ?? null, p = pillOf(s), [h, sub] = wordsOf(p, s);
      top.textContent = ""; top.append(el("h1", "pj-head", h), el("p", "pj-say", sub));
      if (s && (s.nozzle != null || s.bed != null)) top.append(el("p", "hint", `Nozzle ${s.nozzle ?? "?"}° · bed ${s.bed ?? "?"}°`));
      const b = el("button", "btn btn-primary", reading ? "Bezig met lezen…" : "Lees de printer"); b.type = "button"; b.disabled = !!reading;
      b.onclick = () => { readPrinter(); paintTop(); };
      const row = el("div", "pj-new"); row.append(b); if (last?.at) row.append(el("span", "hint", `Laatst gelezen: ${agoOf(last.at)}`)); top.append(row);
    };
    const [spools, usage] = await Promise.all([window.cad.filament(), window.cad.usageList()]); if (!here()) return;
    const ams = card("Filament in de printer");
    const paintAms = async () => {
      const s = last?.status, units = s?.units ?? [];
      const a = await amsPicture(units, spools, await window.cad.slotsGet(), await window.cad.spoolGrams());
      ams.textContent = ""; ams.append(a.names, a.wrap, a.labs, el("p", "pj-hint", units.length ? `Tik op een vak om de spoel te kiezen. AMS gelezen: ${agoOf(s.unitsAt ?? last.at)}.` : "Tik op een vak om de spoel te kiezen."));
    };
    const fold = (title) => { const d = el("details", "pj-fold"); d.append(el("summary", "", title)); const b = el("div", "stack"); d.append(b); panel.append(d); return b; };
    paintTop(); const linked = await window.brooksRoll.bar(panel, () => show("printer", { keep: true })); if (!here()) return;
    panel.append(ams.parentElement); // the stock row sits above the AMS
    await paintAms(); if (!here()) return;
    if (linked) { const box = fold(`Alle spoelen (${spools.length})`); box.parentElement.open = window.brooksRoll.added; window.brooksRoll.added = false; await spoolList(box, spools, paintAms); if (!here()) return; } // not connected: an empty list would read as an empty shelf
    if (usage.length) usageRows(fold(`Geprint? Trek het filament af van de spoel (${usage.length})`), usage, spools, () => show("printer", { keep: true }));
    const again = () => { if (!top.isConnected) { window.removeEventListener("cad-printer", again); return; } paintTop(); paintAms(); };
    window.addEventListener("cad-printer", again);
    if (!last || Date.now() - Date.parse(last.at) > 2 * 60 * 1000) { readPrinter(); paintTop(); }
  };
  // Home always talks to the general chat: Kees on the right is the main chat, a project starts from it.
  document.querySelectorAll('[data-view="home"]').forEach((x) => { x.onclick = (e) => { e.preventDefault(); openChat("general", "", document.getElementById("general"), "home"); }; });
})();
