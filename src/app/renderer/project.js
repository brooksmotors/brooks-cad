// @ts-nocheck (browser code, not Node: checked by running the app)
// Project page: steps | dimensioned drawing with clickable measures | Kees (the chat) on the right.
// Uses el, panel, show, cwd, input, curV from renderer.js (same page scope).

let material = "PPS-GF20"; // the material of the real print, used by the questions too
let show3d = true;
let filesOpen = false; // the files list shows all rows (stays open once unfolded or when a hidden row was picked)
let picked3mf = null; // { n, file } of the .3mf in the preview; null = the newest // the preview card shows the 3D part (default) or the dimensioned drawing
const CLICK_MS = 250; // single click = note, unless a second click turns it into a double click

async function viewProject() {
  if (!cwd) return;
  let proj = await window.cad.proj.rescan(cwd); // picks up files that landed in the version folder (a Fusion export)
  window.__projFiles = proj.versions.at(-1)?.files ?? null;
  let steps = await window.cad.flow.load(cwd);
  let d = await window.cad.drawing.load(cwd);
  let tool = "meet"; // meet | notitie | cirkel
  const now = () => steps.findIndex((s) => !s.done);
  const saveSteps = async () => { steps = await window.cad.flow.save(cwd, steps); };
  const saveDrawing = async () => { const { url } = d; d = { ...(await window.cad.drawing.save(cwd, d)), url }; };
  const draw = () => {
    panel.textContent = "";
    // one inspector column, top to bottom: preview, files, steps (+ what to do next); data-sec = the phone's sections
    drawingCard(); filesCard(); stepsCard(panel); printCard(panel);
    // only when there is something to react on or to finish: a .3mf exists
    if (proj?.versions.some((x) => x.files.threemf.length)) { feedbackCard(panel); finishCard(panel); }
    [...panel.children].forEach((c, i) => { c.dataset.sec = i === 0 ? "3d" : i === 1 ? "bestanden" : "stappen"; });
  };
  const ask = (text) => { toChat(text); input.setSelectionRange(text.length, text.length); };
  const latestV = () => proj.versions.at(-1);
  // a project that never had a version gets v1 the first time something needs a place to live
  // one at a time: a blur and a click that both need v1 must not make two
  let making = null;
  const ensureVersion = async () => {
    if (!latestV()) { making ??= window.cad.proj.add(cwd, "").then((p) => { proj = p; making = null; }); await making; }
    return latestV();
  };
  const stamp = () => new Date().toISOString();
  const uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 36 ** 2).toString(36);

  // ---- Files: every file of every version, newest version on top ----
  function filesCard() {
    const c = el("div", "page-section"); c.append(el("h2", "group-label", "Bestanden"));
    const g = el("div", "group"); c.append(g); panel.append(c);
    const last = latestV()?.n;
    const newest3mf = [...(proj?.versions ?? [])].reverse().find((x) => x.files.threemf.length && x.status !== "ingepakt");
    let any = false; const rows = [];
    for (const v of [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt")) {
      for (const f of [...v.files.threemf, ...v.files.f3d, ...(v.files.drawing ?? []), ...v.files.photo]) {
        any = true;
        const mesh = f.endsWith(".3mf");
        const seen = mesh && (picked3mf ? picked3mf.n === v.n && picked3mf.file === f : v.n === newest3mf?.n && f === newest3mf.files.threemf[0]);
        // one action per row: a .3mf opens in the preview, every other file shows itself in Finder
        const row = setRow(mesh ? "Cube" : "File", mesh ? "var(--success)" : "var(--system-purple)", f, `v${v.n}${v.n === last ? " · nieuwste" : ""} · ${mesh ? "klik voor 3D" : "klik voor Finder"}`);
        if (seen) { const t = el("span", "badge badge-success", "In beeld"); row.append(t); }
        row.tabIndex = 0; row.setAttribute("role", "button");
        const go = () => { if (mesh) { picked3mf = { n: v.n, file: f }; show3d = true; filesOpen = true; draw(); } else window.cad.reveal(`${cwd}/.brooks-cad/v${v.n}/${f}`); };
        row.onclick = go; row.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
        g.append(row); rows.push(row);
      }
    }
    // five rows are enough to see; the rest unfolds on request so the steps below stay close
    if (rows.length > 5 && !filesOpen) {
      rows.slice(5).forEach((r) => { r.hidden = true; });
      const all = el("button", "btn btn-ghost btn-sm", `Toon alle ${rows.length} bestanden`); all.type = "button";
      all.onclick = () => { filesOpen = true; rows.forEach((r) => { r.hidden = false; }); all.remove(); };
      const w = el("div", "set-body"); w.append(all); g.append(w);
    }
    if (!any) { const w = el("div", "set-body"); w.append(el("p", "hint", "Nog geen bestanden in dit project.")); g.append(w); }
    const fp = filePick("Bestand toevoegen", ".f3d,.f3z,.3mf,.pdf,.dxf,.svg,image/*", "Bestand of foto toevoegen", true); const f = fp.input;
    f.onchange = async () => { const v = await ensureVersion(); for (const x of f.files) proj = (await window.cad.proj.addFile(cwd, v.n, window.cad.pathOf(x))) ?? proj; draw(); };
    const w = el("div", "set-body"); w.append(fp); g.append(w);
  }

  // ---- Steps ----
  function stepsCard(host) {
    const c = el("div", "page-section"); c.append(el("h2", "group-label", "Stappen"));
    const body = el("div", "group set-body"); c.append(body);
    if (!steps.length) {
      // the ready-made route is the door-box one: only offered where it fits; elsewhere Kees makes the plan
      const deurbak = /deurbak/i.test(cwd);
      const b = el("button", "btn btn-primary", deurbak ? "Start de deurbak-route" : "Vraag Kees om een stappenplan"); b.type = "button";
      b.onclick = async () => { if (deurbak) { steps = await window.cad.flow.save(cwd, await window.cad.flow.template()); draw(); } else toChat("Maak een kort stappenplan voor dit project (maximaal 6 stappen, alleen wat er echt moet gebeuren)."); };
      body.append(el("p", "hint", "Nog geen stappen in dit project."), b);
    } else {
      const ol = el("ol", "steps-list");
      const cur = now();
      steps.forEach((s, i) => {
        const li = el("li", s.done ? "is-done" : i === cur ? "is-now" : "");
        if (i === cur) li.setAttribute("aria-current", "step");
        const dot = el("span", "step-dot"); dot.innerHTML = s.done ? window.brooksIcon("Check", { size: 16 }) : String(i + 1);
        const bd = el("div", "step-body", s.title);
        if (i === cur) bd.append(el("p", "step-says", s.says));
        li.append(dot, bd); ol.append(li);
      });
      body.append(ol);
      const go = el("button", "btn btn-primary", cur < 0 ? "Alle stappen klaar" : "Klopt, ga door"); go.type = "button";
      go.disabled = cur < 0;
      go.onclick = async () => { if (now() >= 0) { steps[now()].done = true; await saveSteps(); } draw(); };
      const srow = el("div", "row2 below"); srow.append(go); body.append(srow);
      const undo = el("button", "btn btn-sm btn-ghost", "Stap terug"); undo.type = "button";
      undo.hidden = !steps.some((s) => s.done);
      undo.onclick = async () => { const k = steps.map((s) => s.done).lastIndexOf(true); steps[k].done = false; await saveSteps(); draw(); };
      srow.append(undo);
    }
    host.append(c);
  }

  // ---- Print: Fusion copy, proef, echt ----
  function printCard(host) {
    const c = el("div", "page-section"); c.append(el("h2", "group-label", "Bewerken en printen"));
    const body = el("div", "group set-body"); c.append(body); host.append(c);
    const note = el("div", "notice stack"); note.hidden = true;
    const fusion = el("button", "btn btn-ghost", "Open in Fusion"); fusion.type = "button";
    fusion.onclick = async () => {
      const r = await window.cad.fusionOpen(cwd);
      note.hidden = r.ok; note.textContent = ""; if (r.ok) return;
      note.append(el("p", "", r.error + " Kies het .f3d-bestand: het wordt gekopieerd, het origineel blijft."));
      const fp = filePick("Fusion-bestand kiezen", ".f3d,.f3z", "Fusion-bestand (.f3d)"); const f = fp.input;
      f.onchange = async () => { const v = await ensureVersion(); if (f.files[0]) proj = (await window.cad.proj.addFile(cwd, v.n, window.cad.pathOf(f.files[0]))) ?? proj; draw(); };
      note.append(fp);
    };
    const exp = el("button", "btn btn-ghost", "Exporteer .3mf uit Fusion"); exp.type = "button";
    exp.hidden = !latestV()?.files.f3d.length;
    exp.onclick = async () => ask(await window.cad.prompt.export(cwd));
    const mat = el("input", "field is-wide"); mat.value = material; mat.setAttribute("aria-label", "Materiaal voor de echte print");
    mat.oninput = () => { material = mat.value.trim(); };
    // Which file to print: every .3mf / .f3d of every version, newest first (deel 1, deel 2 ...).
    const pick = el("select", "field is-wide"); pick.setAttribute("aria-label", "Bestand om te printen");
    for (const v of [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt")) for (const f of [...v.files.threemf, ...v.files.f3d]) { const o = el("option", "", `v${v.n} · ${f}`); o.value = `v${v.n}/${f}`; pick.append(o); }
    pick.hidden = pick.options.length < 2;
    const proef = el("button", "btn btn-ghost", "Proefprint klaarzetten (PLA)"); proef.type = "button";
    proef.onclick = async () => ask(await window.cad.prompt.print(cwd, "proef", undefined, pick.value || undefined));
    const echt = el("button", "btn btn-ghost", "Echte print klaarzetten"); echt.type = "button";
    echt.onclick = async () => ask(await window.cad.prompt.print(cwd, "echt", mat.value.trim(), pick.value || undefined));
    // nothing to print before there is a file: the print buttons wait (and say why) instead of failing
    const printable = pick.options.length > 0;
    proef.disabled = echt.disabled = !printable;
    const erow = el("div", "row2"); erow.append(fusion, exp);
    const prow = el("div", "row2"); prow.append(proef, echt);
    body.append(erow, note, el("div", "section-label", "Printen"), pick, prow, mat,
      el("p", "hint", printable ? "Kees slicet en opent het in Bambu Studio. Jij drukt zelf op Print." : "Er is nog niets om te printen. Open in Fusion of voeg een .3mf toe."));
  }

  // ---- Reaction on the print, then the next version ----
  function feedbackCard(host) {
    const c = el("div", "page-section"); c.append(el("h2", "group-label", "Hoe ging de print?"));
    const body = el("div", "group set-body"); c.append(body); host.append(c);
    const v = latestV();
    const t = el("textarea", "field is-wide"); t.rows = 3; t.value = v?.feedback ?? ""; t.setAttribute("aria-label", "Reactie op de print");
    t.placeholder = "Wat klopte niet? Te krap, scheef, lelijk vlak…";
    t.onchange = async () => { const w = await ensureVersion(); proj = await window.cad.proj.update(cwd, w.n, { feedback: t.value }); };
    const next = el("button", "btn btn-ghost", `Kees maakt v${(v?.n ?? 0) + 1} uit deze reactie`); next.type = "button";
    next.disabled = !t.value.trim(); t.oninput = () => { next.disabled = !t.value.trim(); };
    next.onclick = async () => {
      const w = await ensureVersion();
      proj = await window.cad.proj.update(cwd, w.n, { feedback: t.value });
      const text = await window.cad.prompt.improve(cwd);
      proj = await window.cad.proj.add(cwd, ""); curV = latestV().n;
      ask(text); draw();
    };
    body.append(t, next);
  }

  // ---- Afwerking, filament, kleur, afbakken ----
  function finishCard(host) {
    const c = el("div", "page-section"); c.append(el("h2", "group-label", "Afwerking en materiaal"));
    const body = el("div", "group set-body"); c.append(body); host.append(c);
    const brow = el("div", "row2"); body.append(brow);
    const btn = (label, kind, cls = "btn btn-ghost") => { const b = el("button", cls, label); b.type = "button"; b.onclick = async () => ask(await window.cad.prompt.finish(cwd, kind, undefined, material)); brow.append(b); };
    btn("Maattekening 1:1 (A4)", "maat"); btn("Lederlook", "leder"); btn("Afbakken in de oven", "afbakken"); btn("Welk filament?", "filament"); btn("Geschikt voor…", "geschikt");
    body.append(el("div", "section-label", "Kleur matchen"));
    const fp = filePick("Foto voor kleur kiezen", "image/*", "Foto voor kleur"); const f = fp.input;
    f.onchange = async () => { if (f.files[0]) ask(await window.cad.prompt.finish(cwd, "kleur", window.cad.pathOf(f.files[0]))); };
    body.append(fp);
  }

  // ---- 3D preview of the latest .3mf ----
  async function preview3d(body) {
    window.brooksViewer?.dispose();
    const box = el("div", "viewer canvas"); body.append(box);
    const msg = el("p", "notice"); msg.hidden = true; body.append(msg);
    const r = await window.cad.mesh.load(cwd, picked3mf ?? undefined);
    if (!r.ok) { box.remove(); msg.hidden = false; msg.textContent = r.error; return; }
    const size = window.brooksViewer.show(box, r.positions);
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
    box.append(ctl, el("div", "canvas-legend", `v${r.version} · ${r.file}`));
    body.append(el("p", "hint below", `${size.map((n) => Math.round(n * 100) / 100).join(" × ")} mm. Sleep om te draaien, scroll om te zoomen.`));
  }

  // ---- Drawing ----
  function drawingCard() {
    const c = el("div", "page-section"); c.append(el("h2", "group-label", "Voorbeeld"));
    const body = el("div", "group set-body"); c.append(body);
    panel.append(c);
    const pickImage = (f) => async () => { if (f.files[0] && await window.cad.drawing.image(cwd, window.cad.pathOf(f.files[0]))) { d = await window.cad.drawing.load(cwd); draw(); } };
    const seg = el("div", "segmented"); seg.setAttribute("role", "tablist");
    for (const [id, label] of [[true, "3D"], [false, "Tekening"]]) {
      const b = el("button", show3d === id ? "is-active" : "", label); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(show3d === id));
      b.onclick = () => { show3d = id; draw(); };
      seg.append(b);
    }
    body.append(seg);
    if (show3d) { preview3d(body); return; }
    if (!d.url) {
      body.append(el("p", "below", "Kies de maattekening (PNG of JPG). Hij wordt gekopieerd, het origineel blijft."));
      const fp = filePick("Maattekening kiezen", "image/*", "Maattekening"); const f = fp.input; f.onchange = pickImage(f);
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
