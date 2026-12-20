// @ts-nocheck (browser code, checked by running the app)
// Home (Brooks 20 Dec): the page the app opens on. Filament as the real AMS photos, one way to start something new,
// and the print library as tiles with a picture of the latest 3D model. The printer pill in the top bar lives here too.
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
  function fill(box, W, H, x, w, top, bottom, slot) {
    if (!slot || !(slot.material || slot.color)) return;
    const f = slot.remain == null ? 1 : Math.max(0, Math.min(1, slot.remain / 100)), h = (bottom - top) * f;
    const d = el("div", "ams-fill"); abs(d, (x / W) * 100, ((bottom - h) / H) * 100, (w / W) * 100, (h / H) * 100);
    d.style.setProperty("background", slot.color || "var(--system-gray)"); box.append(d);
  }
  async function amsPicture(units) {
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
    const lab = (slot) => { const d = el("div", "ams-lab"); d.append(el("b", "", slot?.material || slot?.color ? (slot.material ?? "Spoel") : "Leeg"), el("span", "set-sub", slot?.remain != null ? slot.remain + "%" : "")); return d; };
    const l1 = el("div", "ams-lab-ht"); l1.append(lab(ht?.slots?.[0])); const l2 = el("div", "ams-lab-pro"); for (let i = 0; i < 4; i++) l2.append(lab(pro?.slots?.[i]));
    labs.append(l1, l2);
    const has = (s) => !!(s && (s.material || s.color));
    return { wrap, labs, empty: [has(ht?.slots?.[0]) ? null : "AMS HT vak 1", ...[0, 1, 2, 3].map((i) => (has(pro?.slots?.[i]) ? null : `AMS 2 Pro vak ${i + 1}`))].filter(Boolean) };
  }

  // ---- start something new: one name, then Kees designs it or Fusion
  async function startProject(name, how) {
    const r = await window.cad.createProject(name);
    if (!r.ok) return r;
    await loadSide();
    const b = [...document.querySelectorAll("#projects button")].find((x) => x.title === r.path);
    if (b) b.click();
    await new Promise((res) => setTimeout(res, 300));
    toChat(how === "fusion"
      ? `Nieuw project ${name}. Ik ontwerp dit zelf in Fusion. Open Fusion met een nieuw ontwerp via de Fusion-koppeling en zet de export (.3mf) in de map van versie 1 van dit project. Verzin geen maten.`
      : `Nieuw project ${name}. Ik wil dit door jou laten ontwerpen. Vraag mij eerst om een foto, schets of maten. Verzin geen maten: alleen uit het model, een meting van mij of een genoemde bron.`);
    return r;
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
        job.tile.style.setProperty("background-image", `url("${url}")`); job.tile.dataset.shot = "";
      } catch { /* no picture: the cube stays */ }
    }
    running = false;
  }
  async function library(body) {
    const { projects } = await window.cad.projects();
    if (!projects.length) { body.append(el("p", "hint", "Nog geen projecten. Begin hierboven iets nieuws.")); return; }
    const grid = el("div", "lib-grid"); body.append(grid);
    for (const it of projects.slice(0, 6)) {
      const pr = await window.cad.proj.load(it.path);
      const v = [...(pr?.versions ?? [])].reverse().find((x) => x.status !== "ingepakt" && x.files.threemf.length);
      const tile = el("div", "group lib-tile");
      const thumb = el("button", "viewer lib-thumb"); thumb.type = "button"; thumb.setAttribute("aria-label", `Open ${it.name}`);
      thumb.insertAdjacentHTML("afterbegin", window.brooksIcon("Cube", { size: 28, cls: "lib-cube" }));
      const cached = v ? localStorage.getItem(snapKey(it.path, v.n, v.files.threemf[0])) : null;
      if (cached) { thumb.style.setProperty("background-image", `url("${cached}")`); thumb.dataset.shot = ""; }
      else if (v) { queue.push({ path: it.path, tile: thumb }); }
      const open = () => openChat(it.path, it.path, [...document.querySelectorAll("#projects button")].find((b) => b.title === it.path) ?? null, "project");
      thumb.onclick = open;
      const text = el("div", "lib-text"); text.append(el("div", "set-title", it.name), el("div", "set-sub", [v ? `v${v.n}` : null, whenLabel(it.at)].filter(Boolean).join(" · ")));
      const again = el("button", "btn btn-ghost btn-sm", "Opnieuw printen"); again.type = "button";
      again.disabled = !v; if (!v) again.title = "Geen .3mf bij dit project";
      again.onclick = async () => { await open(); toChat(await window.cad.prompt.print(it.path, "echt", undefined, undefined)); };
      tile.append(thumb, text, again); grid.append(tile);
    }
    drain();
    if (projects.length > 6) { const all = el("button", "btn btn-ghost btn-sm lib-all", "Alle projecten"); all.type = "button"; all.onclick = () => show("chat"); body.append(all); }
  }

  window.viewHome = async function viewHome() {
    const l = await window.cad.printerLast();
    if (l?.status && (!last || Date.parse(l.at) > Date.parse(last.at))) { last = l; paintPill(); }
    // Filament: the AMS photos with the spools in them
    const fil = card("Filament");
    const units = last?.status?.units ?? [];
    if (!units.length) {
      fil.append(el("p", "hint", "De AMS is nog niet gelezen."));
      const read = el("button", "btn btn-ghost btn-sm", "Lees de printer"); read.type = "button"; read.onclick = async () => { read.disabled = true; await readPrinter(); show("home"); }; fil.append(read);
    } else {
      const a = await amsPicture(units);
      fil.append(a.wrap, a.labs);
      const row = el("div", "row2 lib-actions");
      if (a.empty.length) { const load = el("button", "btn btn-primary btn-sm", `Laad filament (${a.empty[0].replace(/^AMS (HT|2 Pro) /, "")} leeg)`); load.type = "button"; load.title = "Kies welke spoel in dit vak zit"; load.onclick = () => show("printer"); row.append(load); }
      const scan = el("button", "btn btn-ghost btn-sm", "Scan een spoel"); scan.type = "button"; scan.onclick = () => show("scan"); row.append(scan);
      fil.append(row);
    }
    // Start something new: one name, then Kees or Fusion
    const nw = card("Begin iets nieuws");
    nw.append(el("p", "hint", "Eén vraag: wat ga je maken?"));
    const name = el("input", "field is-wide"); name.placeholder = "Naam, bijv. Deurbak steunbeugel"; name.setAttribute("aria-label", "Naam van een nieuw project");
    const msg = el("div", "notice", ""); msg.hidden = true;
    const kees = el("button", "btn btn-primary", "Laat Kees het ontwerpen"), fusion = el("button", "btn btn-ghost", "Ontwerp zelf in Fusion");
    for (const b of [kees, fusion]) { b.type = "button"; b.disabled = true; }
    const hint = el("p", "hint", "Vul eerst een naam in.");
    name.oninput = () => { const ok = !!name.value.trim(); kees.disabled = fusion.disabled = !ok; hint.hidden = ok; msg.hidden = true; };
    const go2 = (how) => async () => { const r = await startProject(name.value.trim(), how); if (r && !r.ok) { msg.hidden = false; msg.textContent = r.error; } };
    kees.onclick = go2("kees"); fusion.onclick = go2("fusion");
    const brow = el("div", "row2"); brow.append(kees, fusion);
    nw.append(name, msg, brow, hint);
    // Print library
    const lib = el("div", "page-section"); lib.append(el("h2", "group-label", "Printbibliotheek")); const lb = el("div", "lib-body"); lib.append(lb); panel.append(lib);
    await library(lb);
  };
  // Home always talks to the general chat: Kees on the right is the main chat, a project starts from it.
  document.querySelectorAll('[data-view="home"]').forEach((x) => { x.onclick = (e) => { e.preventDefault(); openChat("general", "", document.getElementById("general"), "home"); }; });
})();
