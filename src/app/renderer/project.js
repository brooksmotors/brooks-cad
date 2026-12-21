// @ts-nocheck (browser code, not Node: checked by running the app)
// Project page (v6): one status line + the one next action, the 3D part big, the five steps, "Eisen en toepassing",
// "Nacontroleren" and a small Kees chat. Uses el, panel, show, cwd, input, curV, askKees, toChat from renderer.js (same page scope).

let show3d = true;
let filesOpen = false; // the files list shows all rows (stays open once unfolded or when a hidden row was picked)
let picked3mf = null; // { n, file } of the .3mf in the preview; null = the newest
const CLICK_MS = 250; // single click = note, unless a second click turns it into a double click
const WIDE = "(width >= 48rem) and (height >= 500px)"; // as the phone breakpoint in style.css: on a Mac the chat sits under the checks, on a phone it is its own section

// Photos sent from the iPhone stay in the list until they are added to a project or the app closes.
const phoneFotos = [];
window.addEventListener("cad-photo", (e) => { phoneFotos.push(e.detail); window.__pjPhone?.(); });
let phoneOpen = false;

// Look at a project's photos large; arrows or the buttons go to the next one, Esc closes.
function lightbox(cwd, shots, start) {
  let i = start; const box = el("div", "pj-light"); box.tabIndex = -1; const img = el("img"); const cap = el("div", "pj-light-cap");
  const prev = el("button", "glass-btn"); prev.type = "button"; prev.setAttribute("aria-label", "Vorige foto"); prev.insertAdjacentHTML("afterbegin", window.brooksIcon("ChevronLeft", { size: 20 }));
  const next = el("button", "glass-btn"); next.type = "button"; next.setAttribute("aria-label", "Volgende foto"); next.insertAdjacentHTML("afterbegin", window.brooksIcon("ChevronRight", { size: 20 }));
  const close = () => { box.remove(); document.removeEventListener("keydown", key, true); };
  const go = async (d) => { i = (i + d + shots.length) % shots.length; const s = shots[i]; cap.textContent = `${s.file} · ${i + 1} van ${shots.length}`; const u = await window.cad.proj.thumb(cwd, s.n, s.file, 1400); if (u) img.src = u; };
  const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
  prev.onclick = (e) => { e.stopPropagation(); go(-1); }; next.onclick = (e) => { e.stopPropagation(); go(1); };
  box.onclick = close; img.alt = "Foto"; box.append(prev, img, next, cap); document.body.append(box); document.addEventListener("keydown", key, true);
  prev.hidden = next.hidden = shots.length < 2; go(0);
}

async function viewProject() {
  if (!cwd) return;
  let proj = await window.cad.proj.rescan(cwd); // picks up files that landed in the version folder (a Fusion export)
  window.__projFiles = proj.versions.at(-1)?.files ?? null;
  let view = await window.cad.stage.view(cwd);
  let d = await window.cad.drawing.load(cwd);
  let tool = "meet"; // meet | notitie | cirkel
  let modelSize = "";
  const saveDrawing = async () => { const { url } = d; d = { ...(await window.cad.drawing.save(cwd, d)), url }; };
  const reload = async () => { proj = await window.cad.proj.load(cwd); view = await window.cad.stage.view(cwd); };
  const saveStage = async (patch) => { await window.cad.stage.save(cwd, { ...view.stage, ...patch }); await reload(); };
  const latestV = () => proj.versions.at(-1);
  // version label: 0.n while building, 1.0 at the first good print (same as versionLabel in stage.mjs)
  const lab = (n) => (!view.stage.released || n < view.stage.released ? `0.${n}` : `1.${n - view.stage.released}`);
  const draw = () => {
    keesTo(null); // the chat leaves the panel first, or clearing the panel would throw it away
    panel.textContent = "";
    const grid = el("div", "pj"); const main = el("div", "pj-main"); const side = el("div", "pj-side"); grid.append(main, side); panel.append(grid);
    statusCard(main); if (phoneOpen) phoneCard(main); drawingCard(main); stepsRow(main); if (view.step >= 4) feedbackCard(main); moreCard(main); filesCard(main);
    eisenCard(side); checkCard(side);
    const wide = matchMedia(WIDE).matches;
    if (wide) keesTo(side); else keesTo(null);
    [...main.children].forEach((c, i) => { c.dataset.sec = c.classList.contains("pj-files") ? "bestanden" : i === 0 || c.classList.contains("pj-view") ? "3d" : "stappen"; });
    [...side.children].forEach((c) => { if (!c.classList.contains("kees")) c.dataset.sec = "stappen"; });
  };
  const stamp = () => new Date().toISOString();
  const uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 36 ** 2).toString(36);
  // a project that never had a version gets one the first time something needs a place to live; one at a time
  let making = null;
  const ensureVersion = async () => {
    if (!latestV()) { making ??= window.cad.proj.add(cwd, "").then((p) => { proj = p; making = null; }); await making; }
    return latestV();
  };
  const addFiles = async (files) => { const v = await ensureVersion(); for (const x of files) proj = (await window.cad.proj.addFile(cwd, v.n, window.cad.pathOf(x))) ?? proj; await reload(); draw(); };
  const btn = (text, cls, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
  // a button that starts a real action: Kees runs it and the result shows in the chat and on the page
  // `after` runs when Kees has finished (not when the question is sent), so a step never jumps ahead of the work
  const kees = (text, make, shown, after) => btn(text, "btn btn-primary", async () => { const prompt = await make(); if (prompt && askKees(prompt, shown ?? text)) { window.__pjAfter = after ? async () => { await after(); } : null; draw(); } });

  // ---- Status line + the one next action ----
  function statusCard(host) {
    const c = el("div", "pj-status"); host.append(c);
    const text = el("div", "pj-status-text"); const title = el("b", "", view.title); const sub = el("span", "", view.sub); text.append(title, sub);
    const act = el("div", "pj-status-act"); c.append(text, act);
    const working = () => document.body.hasAttribute("data-kees-busy");
    const paint = () => {
      const w = working(); c.classList.toggle("is-working", w);
      title.textContent = w ? "Kees is bezig" : view.title;
      sub.textContent = w ? `Versie ${view.label} · je ziet het resultaat hier en in het gesprek` : view.sub;
      act.textContent = "";
      if (w) return;
      const n = view.step;
      if (n === 0) { const fp = filePick("Foto of maat erbij", ".f3d,.f3z,.3mf,.pdf,.dxf,.svg,image/*", "Foto of maat erbij", true); fp.input.onchange = () => addFiles(fp.input.files); act.append(fp, btn("Foto van iPhone", "btn btn-ghost btn-sm", () => { phoneOpen = !phoneOpen; draw(); })); }
      else if (n === 1) act.append(kees("Kees maakt het model", () => window.cad.stage.prompt(cwd, "model"), "Maak een model uit mijn foto en maten"));
      else if (n === 2) act.append(kees("Kees verwerkt dit", () => window.cad.stage.prompt(cwd, "eisen"), "Verwerk mijn eisen in het model", async () => { const cur = await window.cad.stage.load(cwd); await window.cad.stage.save(cwd, { ...cur, eisenDone: true }); }));
      else if (n === 3) act.append(btn("Klopt", "btn btn-primary", async () => { await saveStage({ checkDone: true }); draw(); }));
      else if (n === 4) act.append(kees("Print klaarzetten", async () => window.cad.prompt.print(cwd, "echt", material(), undefined), "Zet de print klaar"));
    };
    paint();
    // the page follows Kees: busy shows who is working, done refreshes the files
    window.__pjStatus = paint;
  }
  const material = () => { const m = view.stage.eisen.materiaal; return m && m !== "Kees adviseert" ? m : "PPS-GF20"; };

  // ---- A photo from the iPhone: scan the code, the photos land here, one tap adds them to this project ----
  function phoneCard(host) {
    const c = el("div", "pj-card"); c.append(el("div", "pj-lbl", "Foto van iPhone")); host.append(c);
    window.cad.phoneStart().then((r) => {
      if (!r.url) { c.append(el("p", "pj-hint", "Geen wifi-adres gevonden.")); return; }
      const img = el("img", "qr"); img.src = r.qr; img.alt = "QR-code";
      const list = el("div", "pj-more");
      c.append(img, el("p", "pj-hint", "Scan met je iPhone (zelfde wifi). Foto's komen hieronder."), list);
      const paint = () => {
        list.textContent = "";
        for (const f of phoneFotos) list.append(btn("Voeg toe: " + f.split("/").pop(), "btn btn-ghost btn-sm", async () => {
          const v = await ensureVersion(); proj = (await window.cad.proj.addFile(cwd, v.n, f)) ?? proj;
          phoneFotos.splice(phoneFotos.indexOf(f), 1); phoneOpen = false; await reload(); draw();
        }));
      };
      paint(); window.__pjPhone = paint;
    });
  }

  // ---- The five steps as one row; the current one is blue ----
  function stepsRow(host) {
    const row = el("ol", "pj-steps"); host.append(row);
    const names = ["Foto en maat", "Model", "Eisen", "Nacontroleren", "Print klaarzetten"];
    names.forEach((t, i) => {
      const done = i < view.step; const now = i === view.step;
      const li = el("li", done ? "is-done" : now ? "is-now" : "", ""); if (now) li.setAttribute("aria-current", "step");
      const b = el("b"); if (done) b.insertAdjacentHTML("afterbegin", window.brooksIcon("Check", { size: 14 })); b.append(" " + (done ? "" : `${i + 1} `) + t); li.append(b);
      row.append(li);
    });
    if (view.step === 5) row.append(el("li", "is-done", "Geprint"));
  }

  // ---- Quiet extras under the steps: each one starts something real ----
  function moreCard(host) {
    const c = el("div", "pj-more"); host.append(c);
    const note = el("div", "notice stack"); note.hidden = true;
    const fusion = btn("Open in Fusion", "btn btn-ghost btn-sm", async () => {
      const r = await window.cad.fusionOpen(cwd);
      note.hidden = r.ok; note.textContent = ""; if (r.ok) return;
      note.append(el("p", "", r.error + " Kies het .f3d-bestand: het wordt gekopieerd, het origineel blijft."));
      const fp = filePick("Fusion-bestand kiezen", ".f3d,.f3z", "Fusion-bestand (.f3d)"); fp.input.onchange = () => fp.input.files[0] && addFiles(fp.input.files);
      note.append(fp);
    });
    // 3D Builds (claude.ai) is where the model is designed: open it from here, and take its .3mf export back in as a new version
    const builds = btn("Open in 3D Builds", "btn btn-ghost btn-sm", async () => {
      const r = await window.cad.design.open(cwd);
      note.hidden = r.ok; note.textContent = ""; if (r.ok) return;
      note.append(el("p", "", r.error + " Plak de link van het ontwerp (claude.ai/artifact/…)."));
      const inp = el("input", "field"); inp.type = "url"; inp.placeholder = "https://claude.ai/artifact/…"; inp.setAttribute("aria-label", "Link naar het ontwerp in 3D Builds");
      note.append(inp, btn("Bewaar link", "btn btn-ghost btn-sm", async () => {
        const s = await window.cad.design.set(cwd, inp.value);
        if (!s.ok) { note.append(el("p", "", s.error)); return; }
        note.hidden = true; note.textContent = ""; window.cad.design.open(cwd);
      }));
    });
    const pickup = btn("Haal export uit 3D Builds", "btn btn-ghost btn-sm", async () => {
      const r = await window.cad.design.pickup(cwd);
      note.hidden = r.ok; note.textContent = ""; if (!r.ok) { note.append(el("p", "", r.error)); return; }
      await reload(); draw();
    });
    c.append(el("div", "pj-lbl pj-lbl-wide", "Ook handig"), builds, pickup, fusion);
    if (latestV()?.files.f3d.length) c.append(btn("Exporteer .3mf uit Fusion", "btn btn-ghost btn-sm", async () => askKees(await window.cad.prompt.export(cwd), "Exporteer het model naar .3mf")));
    if (view.hasModel) {
      c.append(btn("Koppel aan shop-product", "btn btn-ghost btn-sm", () => window.cad.openApp()));
      c.append(btn("Maattekening 1:1 (A4)", "btn btn-ghost btn-sm", async () => askKees(await window.cad.prompt.finish(cwd, "maat", undefined, material()), "Maak een maattekening 1:1")));
      c.append(btn("Proefprint (PLA)", "btn btn-ghost btn-sm", async () => askKees(await window.cad.prompt.print(cwd, "proef", undefined, undefined), "Zet een proefprint klaar")));
    }
    // one step back for a wrong tap (only the steps Brooks confirms himself)
    if (view.stage.checkDone || view.stage.eisenDone || view.stage.released) {
      c.append(btn("Stap terug", "btn btn-ghost btn-sm", async () => { await saveStage(view.stage.released ? { released: null } : view.stage.checkDone ? { checkDone: false } : { eisenDone: false }); draw(); }));
    }
    c.append(note);
  }

  // ---- Files: every file of every version, newest version on top ----
  function filesCard(host) {
    const c = el("div", "page-section pj-files"); c.append(el("h2", "group-label", "Bestanden"));
    const g = el("div", "group"); c.append(g); host.append(c);
    const last = latestV()?.n;
    const newest3mf = [...(proj?.versions ?? [])].reverse().find((x) => x.files.threemf.length && x.status !== "ingepakt");
    let any = false; const rows = [];
    const shots = [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt").flatMap((v) => v.files.photo.map((f) => ({ n: v.n, file: f })));
    for (const v of [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt")) {
      for (const f of [...v.files.threemf, ...v.files.f3d, ...(v.files.drawing ?? []), ...v.files.photo]) {
        any = true;
        const mesh = f.endsWith(".3mf");
        const seen = mesh && (picked3mf ? picked3mf.n === v.n && picked3mf.file === f : v.n === newest3mf?.n && f === newest3mf.files.threemf[0]);
        // one action per row: a .3mf opens in the preview, every other file shows itself in Finder
        const row = setRow(mesh ? "Cube" : "File", mesh ? "var(--success)" : "var(--system-purple)", f, `${lab(v.n)}${v.n === last ? " · nieuwste" : ""} · ${mesh ? "klik voor 3D" : "klik voor Finder"}`);
        if (seen) { const t = el("span", "badge badge-success", "In beeld"); row.append(t); }
        row.tabIndex = 0; row.setAttribute("role", "button");
        const photo = v.files.photo.includes(f);
        if (photo) {
          // a photo shows itself in the row and opens large; the others open in Finder
          const tile = row.querySelector(".set-tile"); tile.dataset.shot = "1";
          window.cad.proj.thumb(cwd, v.n, f).then((u) => { if (u) { tile.replaceChildren(); tile.style.backgroundImage = `url("${u}")`; } });
          row.querySelector(".set-sub").textContent = `${lab(v.n)} · klik om te bekijken`;
        }
        const go = () => { if (mesh) { picked3mf = { n: v.n, file: f }; show3d = true; filesOpen = true; draw(); } else if (photo) lightbox(cwd, shots, shots.findIndex((s) => s.n === v.n && s.file === f)); else window.cad.reveal(`${cwd}/.brooks-cad/v${v.n}/${f}`); };
        row.onclick = go; row.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
        g.append(row); rows.push(row);
      }
    }
    // three rows are enough to see; the rest unfolds on request
    if (rows.length > 3 && !filesOpen) {
      rows.slice(3).forEach((r) => { r.hidden = true; });
      const all = el("button", "btn btn-ghost btn-sm", `Toon alle ${rows.length} bestanden`); all.type = "button";
      all.onclick = () => { filesOpen = true; rows.forEach((r) => { r.hidden = false; }); all.remove(); };
      const w = el("div", "set-body"); w.append(all); g.append(w);
    }
    if (!any) { const w = el("div", "set-body"); w.append(el("p", "hint", "Nog geen bestanden in dit project.")); g.append(w); }
    const fp = filePick("Bestand toevoegen", ".f3d,.f3z,.3mf,.pdf,.dxf,.svg,image/*", "Bestand of foto toevoegen", true);
    fp.input.onchange = () => addFiles(fp.input.files);
    const w = el("div", "set-body"); w.append(fp); g.append(w);
  }

  // ---- Eisen en toepassing: one line each, a choice list opens on tap ----
  function eisenCard(host) {
    const c = el("div", "pj-card"); c.append(el("div", "pj-lbl", "Eisen en toepassing")); host.append(c);
    for (const e of view.eisen) {
      const row = el("label", "pj-row"); row.append(el("span", "", e.label));
      const sel = el("select", "pj-select"); sel.setAttribute("aria-label", e.label);
      for (const o of e.options) { const op = el("option", "", o); op.value = o; sel.append(op); }
      sel.value = view.stage.eisen[e.key] ?? e.options[0];
      sel.onchange = async () => { await saveStage({ eisen: { ...view.stage.eisen, [e.key]: sel.value }, eisenDone: false, checkDone: false }); draw(); };
      row.append(sel); c.append(row);
      if (e.key === "sterkte" && sel.value === "Draagt gewicht") {
        const kg = el("label", "pj-row"); kg.append(el("span", "", "Belasting (kg)"));
        const f = el("input", "pj-select"); f.type = "text"; f.inputMode = "decimal"; f.value = view.stage.kg; f.placeholder = "bijv. 2"; f.setAttribute("aria-label", "Belasting in kg");
        f.onchange = async () => { await saveStage({ kg: f.value }); draw(); };
        kg.append(f); c.append(kg);
      }
    }
    c.append(el("p", "pj-hint", view.step === 2 ? "Klaar? Druk bovenaan op \u201cKees verwerkt dit\u201d." : "Een wijziging hier zet je terug naar de stap Eisen."));
  }

  // ---- Nacontroleren: model against photo and drawing ----
  function checkCard(host) {
    const c = el("div", "pj-card"); c.append(el("div", "pj-lbl", "Nacontroleren")); host.append(c);
    const size = el("div", "pj-row"); size.append(el("span", "", "Maten van het model"), el("span", "pj-val", modelSize || (view.hasModel ? "wordt gelezen…" : "nog geen model"))); size.id = "pj-size"; c.append(size);
    const run = btn("Laat Kees controleren", "btn btn-ghost btn-sm", async () => askKees(await window.cad.stage.prompt(cwd, "check"), "Controleer het model tegen foto en tekening"));
    run.disabled = !view.hasModel; c.append(run);
    if (view.step === 3) {
      const row = el("div", "row2 below");
      row.append(btn("Klopt", "btn btn-primary", async () => { await saveStage({ checkDone: true }); draw(); }), btn("Aanpassen", "btn btn-ghost", () => { toChat("Pas het model aan: "); input.setSelectionRange(input.value.length, input.value.length); }));
      c.append(row);
    } else c.append(el("p", "pj-hint", view.step > 3 ? "Gecontroleerd." : "Eerst een model en de eisen."));
  }

  // ---- Print gone wrong: reaction, then the next version; print gone right: 1.0 ----
  function feedbackCard(host) {
    const c = el("div", "pj-card"); c.append(el("div", "pj-lbl", view.step === 5 ? "Verbeteren" : "Hoe ging de print?")); host.append(c);
    const v = latestV();
    const t = el("textarea", "field is-wide"); t.rows = 2; t.value = v?.feedback ?? ""; t.setAttribute("aria-label", "Reactie op de print");
    t.placeholder = "Wat klopte niet? Te krap, scheef, lelijk vlak…";
    t.onchange = async () => { const w = await ensureVersion(); proj = await window.cad.proj.update(cwd, w.n, { feedback: t.value }); };
    const next = btn(`Kees maakt versie ${lab((v?.n ?? 0) + 1)} uit deze reactie`, "btn btn-ghost btn-sm", async () => {
      const w = await ensureVersion();
      proj = await window.cad.proj.update(cwd, w.n, { feedback: t.value });
      const text = await window.cad.prompt.improve(cwd);
      proj = await window.cad.proj.add(cwd, ""); curV = latestV().n;
      if (askKees(text, "Maak de volgende versie uit mijn reactie")) { await reload(); draw(); }
    });
    next.disabled = !t.value.trim(); t.oninput = () => { next.disabled = !t.value.trim(); };
    c.append(t, next);
    if (view.step === 4) c.append(btn("Print gelukt (wordt 1.0)", "btn btn-primary btn-sm", async () => { await saveStage({ released: latestV().n }); draw(); }));
  }

  // ---- 3D preview of the latest .3mf ----
  async function preview3d(body) {
    window.brooksViewer?.dispose();
    const box = el("div", "viewer canvas"); body.append(box);
    const msg = el("p", "notice"); msg.hidden = true; body.append(msg);
    const r = await window.cad.mesh.load(cwd, picked3mf ?? undefined);
    if (!r.ok) { box.remove(); msg.hidden = false; msg.textContent = r.error; return; }
    const size = window.brooksViewer.show(box, r.positions);
    modelSize = size.map((n) => Math.round(n * 100) / 100).join(" × ") + " mm";
    const sz = document.getElementById("pj-size"); if (sz) sz.lastChild.textContent = modelSize;
    // Canvas block: round glass controls in the corner (Fit, zoom in, zoom out; + and - show on hover) and a legend strip
    const ctl = el("div", "canvas-controls");
    // Groot = the picture fills the window (Esc or the same button goes back); Passend = the first view again; + and - zoom.
    const big = (on) => { box.classList.toggle("is-big", on); bigBtn.innerHTML = window.brooksIcon(on ? "Minimize" : "Maximize", { size: 18 }); bigBtn.title = on ? "Terug" : "Groot scherm"; bigBtn.setAttribute("aria-label", bigBtn.title); };
    const bigBtn = el("button", "glass-btn"); bigBtn.type = "button"; bigBtn.onclick = () => big(!box.classList.contains("is-big")); big(false); ctl.append(bigBtn);
    box.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("is-big")) { e.stopPropagation(); big(false); } });
    box.tabIndex = -1;
    for (const [icon, label, go] of [["Target", "Passend", () => window.brooksViewer.fit()], ["Plus", "Inzoomen", () => window.brooksViewer.zoom(0.8)], ["Minus", "Uitzoomen", () => window.brooksViewer.zoom(1.25)]]) {
      const b = el("button", "glass-btn"); b.type = "button"; b.setAttribute("aria-label", label); b.title = label;
      b.insertAdjacentHTML("afterbegin", window.brooksIcon(icon, { size: 18 })); b.onclick = go; ctl.append(b);
    }
    box.append(ctl, el("div", "canvas-legend", `${lab(r.version)} · ${r.file}`));
    body.append(el("p", "hint below", `${size.map((n) => Math.round(n * 100) / 100).join(" × ")} mm. Sleep om te draaien, scroll om te zoomen.`));
  }

  // ---- Drawing ----
  const drawingTried = new Set();
  function drawingCard(host) {
    const c = el("div", "page-section pj-view"); c.append(el("h2", "group-label", "Voorbeeld"));
    const body = el("div", "group set-body"); c.append(body);
    host.append(c);
    const seg = el("div", "segmented"); seg.setAttribute("role", "tablist");
    for (const [id, label] of [[true, "3D"], [false, "Tekening"]]) {
      const b = el("button", show3d === id ? "is-active" : "", label); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(show3d === id));
      b.onclick = () => { show3d = id; draw(); };
      seg.append(b);
    }
    body.append(seg);
    if (show3d) { preview3d(body); return; }
    if (!d.url) {
      // the drawing is made from the project's own latest photo (PNG or JPG): no upload here
      const shot = [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt").flatMap((v) => v.files.photo.filter((f) => /\.(png|jpe?g)$/i.test(f)).map((f) => `${cwd}/.brooks-cad/v${v.n}/${f}`))[0];
      if (shot && !drawingTried.has(cwd)) {
        drawingTried.add(cwd); body.append(el("p", "hint below", "Tekening wordt gemaakt…"));
        window.cad.drawing.image(cwd, shot).then(async (r) => { if (r) { d = await window.cad.drawing.load(cwd); } draw(); });
        return;
      }
      body.append(el("p", "below", shot ? "De tekening kon niet gemaakt worden van je foto." : "Er is nog geen foto of maat. Voeg die toe, dan staat hier meteen je tekening."));
      const fp = filePick("Foto of maat erbij", ".f3d,.f3z,.3mf,.pdf,.dxf,.svg,image/*", "Foto of maat erbij", true); fp.input.onchange = async () => { drawingTried.delete(cwd); await addFiles(fp.input.files); };
      body.append(fp);
      return;
    }
    body.append(el("p", "hint below", "Maten uit het model staan aan de rand: sleep elk bolletje naar zijn maatlijn. Dubbelklik een maat = aanpassen. Klik of rechtermuis = notitie, meteen typen. Sleep een maat naar de goede plek. Cirkel = omcirkelen. Lege plek = nieuwe maat."));
    const wrap = el("div", "draw"); body.append(wrap);
    const tools = el("div", "segmented below"); tools.setAttribute("role", "tablist"); tools.setAttribute("aria-label", "Gereedschap"); body.insertBefore(tools, wrap);
    for (const [id, , label] of [["meet", "", "Maten"], ["notitie", "", "Notitie"], ["cirkel", "", "Cirkel"]]) {
      const b = el("button", tool === id ? "is-active" : "", label); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tool === id));
      b.onclick = () => { tool = id; draw(); };
      tools.append(b);
    }
    const stage = el("div", "draw-stage"); wrap.append(stage);
    const img = el("img"); img.src = d.url; img.alt = "Maattekening"; img.draggable = false; stage.append(img);
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none"); svg.classList.add("draw-svg");
    stage.append(svg);
    // percent space is not square: a round circle needs ry = rx * (width / height)
    const ratio = () => (img.clientWidth && img.clientHeight ? img.clientWidth / img.clientHeight : 1);
    const ellipse = (x, y, r) => { const e = document.createElementNS(NS, "ellipse"); e.classList.add("draw-circle"); e.setAttribute("cx", x); e.setAttribute("cy", y); e.setAttribute("rx", r); e.setAttribute("ry", r * ratio()); return e; };
    const redrawCircles = () => { svg.textContent = ""; for (const k of d.circles) svg.append(ellipse(k.x, k.y, k.r)); };
    img.onload = redrawCircles; redrawCircles();
    const at = (ev) => { const r = stage.getBoundingClientRect(); return [((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100]; };

    // pins: one per measure, showing its current value
    for (const m of d.measures) {
      const pin = el("button", "draw-pin" + (m.history.length > 1 ? " draw-pin-changed" : ""), String(m.history.at(-1).value)); pin.type = "button";
      pin.style.left = m.x + "%"; pin.style.top = m.y + "%"; pin.title = m.label;
      let timer = 0, moved = false;
      // drag a pin to where its measure belongs on the picture
      pin.onpointerdown = (ev) => {
        if (ev.button !== 0) return;
        const [x0, y0] = at(ev); moved = false;
        const move = (e) => { const [x, y] = at(e); if (Math.hypot(x - x0, y - y0) > 1) { moved = true; m.x = Math.min(100, Math.max(0, x)); m.y = Math.min(100, Math.max(0, y)); pin.style.left = m.x + "%"; pin.style.top = m.y + "%"; } };
        const up = async () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); if (moved) { await saveDrawing(); } };
        window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
      };
      pin.onclick = (ev) => { ev.stopPropagation(); if (moved) { moved = false; return; } clearTimeout(timer); timer = setTimeout(() => noteBox(m.x, m.y, m.id), CLICK_MS); };
      pin.ondblclick = (ev) => { ev.stopPropagation(); clearTimeout(timer); measureBox(m); };
      pin.oncontextmenu = (ev) => { ev.preventDefault(); ev.stopPropagation(); clearTimeout(timer); noteBox(m.x, m.y, m.id); };
      stage.append(pin);
    }
    for (const n of d.notes) {
      const t = el("span", "draw-note", n.text); t.style.left = n.x + "%"; t.style.top = n.y + "%"; stage.append(t);
    }

    stage.oncontextmenu = (ev) => { ev.preventDefault(); const [x, y] = at(ev); noteBox(x, y); };
    stage.onclick = (ev) => {
      if (ev.target !== img && ev.target !== svg && ev.target !== stage) return;
      const [x, y] = at(ev);
      if (tool === "notitie") noteBox(x, y); else if (tool === "meet") newMeasureBox(x, y);
    };
    stage.onpointerdown = (ev) => {
      if (tool !== "cirkel" || ev.button !== 0 || (ev.target !== img && ev.target !== svg && ev.target !== stage)) return;
      const [x0, y0] = at(ev);
      let r = 0; const e = ellipse(x0, y0, 0); svg.append(e);
      const move = (m) => { const [x, y] = at(m); r = Math.hypot(x - x0, (y - y0) * ratio()); e.setAttribute("rx", r); e.setAttribute("ry", r * ratio()); };
      const up = async () => {
        stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerup", up);
        if (r > 1) { d.circles.push({ id: uid("c"), x: x0, y: y0, r }); await saveDrawing(); }
        draw();
      };
      stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up);
    };

    // note: typing at once
    function noteBox(x, y, measure) {
      closeBox();
      const b = popover(x, y, measure ? "Notitie bij maat" : "Notitie");
      const t = el("textarea", "field"); t.rows = 2; t.setAttribute("aria-label", "Notitie"); b.append(t);
      const ok = el("button", "btn btn-sm btn-primary", "Bewaar"); ok.type = "button";
      const done = async () => { const text = t.value.trim(); if (text) { d.notes.push({ id: uid("n"), x, y, text, measure, at: stamp() }); await saveDrawing(); } draw(); };
      ok.onclick = done;
      t.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); done(); } if (e.key === "Escape") closeBox(); };
      b.append(ok); t.focus();
    }
    // measure: value with - / + and the steps so far
    function measureBox(m) {
      closeBox();
      const b = popover(m.x, m.y, `Maat: ${m.label}`);
      const row = el("div", "draw-edit");
      const minus = el("button", "btn btn-sm btn-ghost", "−"); minus.type = "button"; minus.setAttribute("aria-label", "Min 0,1");
      const plus = el("button", "btn btn-sm btn-ghost", "+"); plus.type = "button"; plus.setAttribute("aria-label", "Plus 0,1");
      const v = el("input", "field draw-value"); v.type = "number"; v.step = "0.1"; v.value = m.history.at(-1).value; v.setAttribute("aria-label", "Maat in mm");
      row.append(minus, v, el("span", "", m.unit), plus); b.append(row);
      const step = (dx) => { v.value = (Math.round((Number(v.value) + dx) * 10) / 10).toString(); };
      minus.onclick = () => step(-0.1); plus.onclick = () => step(0.1);
      const list = el("ol", "draw-history");
      m.history.slice().reverse().forEach((h, i, a) => {
        const prev = a[i + 1];
        list.append(el("li", "", prev ? `${prev.value} naar ${h.value} (${h.from})` : `${h.value} uit ${h.from}`));
      });
      b.append(list);
      const ok = el("button", "btn btn-sm btn-primary", "Bewaar maat"); ok.type = "button";
      const done = async () => {
        const val = Math.round(Number(v.value) * 100) / 100;
        if (Number.isFinite(val) && val > 0 && val !== m.history.at(-1).value) { m.history.push({ value: val, from: "jij", at: stamp() }); await saveDrawing(); }
        draw();
      };
      ok.onclick = done; v.onkeydown = (e) => { if (e.key === "Enter") done(); if (e.key === "Escape") closeBox(); };
      b.append(ok); v.focus(); v.select();
    }
    function newMeasureBox(x, y) {
      closeBox();
      const b = popover(x, y, "Nieuwe maat");
      const name = el("input", "field"); name.placeholder = "Naam, bijv. Gat 1"; name.setAttribute("aria-label", "Naam van de maat");
      const val = el("input", "field"); val.type = "number"; val.step = "0.1"; val.placeholder = "mm"; val.setAttribute("aria-label", "Maat in mm");
      const ok = el("button", "btn btn-sm btn-primary", "Zet erbij"); ok.type = "button";
      const done = async () => {
        const n = Number(val.value);
        if (name.value.trim() && n > 0) { d.measures.push({ id: uid("m"), label: name.value.trim(), x, y, unit: "mm", history: [{ value: n, from: "jij", at: stamp() }] }); await saveDrawing(); }
        draw();
      };
      ok.onclick = done; val.onkeydown = (e) => { if (e.key === "Enter") done(); if (e.key === "Escape") closeBox(); };
      b.append(name, val, ok); name.focus();
    }
    function popover(x, y, title) {
      const pop = el("div", "panel draw-pop"); pop.id = "draw-pop";
      pop.style.left = Math.min(x, 55) + "%"; pop.style.top = Math.min(y + 4, 65) + "%";
      const b = el("div", "panel-body draw-pop-body"); b.append(el("div", "section-label", title)); pop.append(b); stage.append(pop); return b;
    }
    function closeBox() { document.getElementById("draw-pop")?.remove(); }

    // actions under the drawing
    const act = el("div", "draw-actions"); body.append(act);
    const open = d.notes.length + d.measures.filter((m) => m.history.length > 1).length;
    const kees = el("button", "btn btn-ghost", `Kees past model aan (${open})`); kees.type = "button";
    kees.disabled = open === 0;
    kees.onclick = async () => {
      const prompt = await window.cad.drawing.prompt(cwd, proj.versions.at(-1)?.n ?? 1);
      toChat(prompt);
    };
    const pickImage = (f) => async () => { if (f.files[0] && await window.cad.drawing.image(cwd, window.cad.pathOf(f.files[0]))) { d = await window.cad.drawing.load(cwd); draw(); } };
    const swapFp = filePick("Andere tekening kiezen", "image/*", "Andere tekening kiezen"); const swap = swapFp.input; swap.onchange = pickImage(swap);
    const read = el("button", "btn btn-ghost", "Kees leest de maten"); read.type = "button";
    read.hidden = d.measures.length > 0;
    read.onclick = () => toChat(`Lees de maten die op de maattekening staan en zet ze als lijst in de chat (alleen wat je echt leest, niets verzinnen). Ik zet ze zelf op de tekening: ${cwd}/.brooks-cad/maattekening.png`);
    const model = el("button", "btn btn-ghost", "Maten uit het model"); model.type = "button";
    const msg = el("p", "notice"); msg.hidden = true;
    model.onclick = async () => {
      const r = await window.cad.drawing.fromModel(cwd);
      if (r.ok) { d = await window.cad.drawing.load(cwd); draw(); return; }
      msg.hidden = false; msg.textContent = r.error;
    };
    act.append(kees, model, read, swapFp, msg);
  }
  draw();
}

// After a Kees turn ends on the project page: new files in the version folder (an export) show up without a restart.
window.addEventListener("cad-done", async () => {
  if (document.body.dataset.view !== "project" || !cwd) return;
  if (window.__pjAfter) {
    const f = window.__pjAfter; window.__pjAfter = null;
    // Kees ended with a question: the work is not done, the step stays where it is
    const last = [...(window.__lastRun?.tr ?? transcript)].reverse().find((t) => t.cls === "ai");
    if (!(last && /\?\s*$/.test(String(last.text).trim()))) await f();
    show("project");
  }
  const before = JSON.stringify(window.__projFiles ?? null);
  const p = await window.cad.proj.rescan(cwd);
  const now = JSON.stringify(p.versions.at(-1)?.files ?? null);
  window.__projFiles = p.versions.at(-1)?.files ?? null;
  if (before === now) return;
  // a new file drops a card in the conversation; tapping it opens the preview on the right
  const names = (j) => Object.values(JSON.parse(j) ?? {}).flat();
  const old = new Set(names(before));
  for (const f of names(now).filter((x) => !old.has(x))) fileCard(f, `v${p.versions.at(-1).n} · nieuw bestand`, () => { show3d = f.endsWith(".3mf") || show3d; show("project"); });
  show("project");
});

// A file card in the conversation (kit list row): tap = open it in the right-hand panel.
function fileCard(name, sub, open) {
  const b = el("button", "list-row"); b.type = "button";
  const av = el("span", "row-avatar"); av.insertAdjacentHTML("afterbegin", window.brooksIcon(name.endsWith(".3mf") ? "Cube" : "File", { size: 18 }));
  const top = el("span", "row-top"); top.append(el("span", "row-title", name));
  const bottom = el("span", "row-bottom"); bottom.append(el("span", "row-line", sub));
  const body = el("span", "row-body"); body.append(top, bottom); b.append(av, body); b.onclick = open;
  log.append(b); log.scrollTop = log.scrollHeight;
}

// Kees starts or stops: the status line shows who is on turn
window.addEventListener("cad-busy", () => window.__pjStatus?.());
window.addEventListener("cad-fail", () => { window.__pjAfter = null; });
// a window that crosses the phone breakpoint draws the page again (the chat moves between the two layouts)
matchMedia(WIDE).addEventListener("change", () => { if (document.body.dataset.view === "project" && cwd) show("project"); });
