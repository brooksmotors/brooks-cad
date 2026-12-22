// @ts-nocheck (browser code, not Node: checked by running the app)
// Project page: four steps, one sentence that says what to do now with one button, the part big next to it.
// Designing happens in Claude (3D Builds); this app fetches the export and prepares the print. Uses el, panel, show, cwd, input, curV, askKees, toChat from renderer.js (same page scope).

let show3d = true; // false = the photos
let filesOpen = false; // the files list shows all rows (stays open once unfolded or when a hidden row was picked)
let picked3mf = null; // { n, file } of the .3mf in the preview; null = the newest

// Photos sent from the iPhone stay in the list until they are added to a project or the app closes.
const phoneFotos = [];
window.addEventListener("cad-photo", (e) => { phoneFotos.push(e.detail); window.__pjPhone?.(); });
let phoneOpen = false;
let proef = null; // the test print that is being prepared or was just prepared: { cwd, busy, result }; it runs on when you look at another page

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
  let proj = await window.cad.proj.rescan(cwd); // picks up files that landed in the version folder
  window.__projFiles = proj.versions.at(-1)?.files ?? null;
  let view = await window.cad.stage.view(cwd);
  let misfit = false; // "Nee, past niet" tapped: ask what was wrong
  let settingsOpen = false, moreOpen = false;
  const reload = async () => { proj = await window.cad.proj.load(cwd); view = await window.cad.stage.view(cwd); };
  const saveStage = async (patch) => { await window.cad.stage.save(cwd, { ...view.stage, ...patch }); await reload(); };
  const latestV = () => proj.versions.at(-1);
  // version label: 0.n while building, 1.0 at the first good print (same as versionLabel in stage.mjs)
  const lab = (n) => (!view.stage.released || n < view.stage.released ? `0.${n}` : `1.${n - view.stage.released}`);
  const draw = () => {
    keesTo(null); // the chat leaves the panel first, or clearing the panel would throw it away
    panel.textContent = "";
    const page = el("div", "pj"); panel.append(page);
    stepsRow(page);
    const grid = el("div", "pj-grid"); const act = el("div", "pj-act"); const stageCol = el("div", "pj-stage"); grid.append(act, stageCol); page.append(grid);
    nowCard(act); keesTo(act);
    viewCard(stageCol);
    if (phoneOpen) phoneCard(page);
    extras(page);
  };
  // a project that never had a version gets one the first time something needs a place to live; one at a time
  let making = null;
  const ensureVersion = async () => {
    if (!latestV()) { making ??= window.cad.proj.add(cwd, "").then((p) => { proj = p; making = null; }); await making; }
    return latestV();
  };
  const addFiles = async (files) => { const v = await ensureVersion(); for (const x of files) proj = (await window.cad.proj.addFile(cwd, v.n, window.cad.pathOf(x))) ?? proj; await reload(); draw(); };
  const btn = (text, cls, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
  const chosen = () => { const m = view.stage.eisen.materiaal; return m && m !== "Kees adviseert" ? m : undefined; };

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

  // ---- Four steps, each says where it happens ----
  function stepsRow(host) {
    const row = el("ol", "pj-steps"); host.append(row);
    const steps = [["Ontwerpen", "in Claude"], ["Ophalen", "in deze app"], ["Proefprint", "in Bambu Studio"], ["Echte print", "in Bambu Studio"]];
    steps.forEach(([t, where], i) => {
      const done = i < view.step; const now = i === view.step;
      const li = el("li", done ? "is-done" : now ? "is-now" : ""); if (now) li.setAttribute("aria-current", "step");
      const b = el("b", "", done ? ` ${t}` : t); if (done) b.insertAdjacentHTML("afterbegin", window.brooksIcon("Check", { size: 14 }));
      li.append(b, el("small", "", now ? `nu · ${where}` : where));
      row.append(li);
    });
  }

  // ---- What to do now: one headline, one sentence, one button ----
  function nowCard(host) {
    const c = el("div", "pj-now"); host.append(c);
    const note = el("div", "notice stack"); note.hidden = true;
    const say = (text) => { note.hidden = false; note.textContent = ""; note.append(el("p", "", text)); };
    const title = el("h2", "pj-head"); const text = el("p", "pj-say"); const go = el("div", "pj-go"); const also = el("div", "pj-also");
    c.append(title, text, go, note, also);
    // a print is prepared by Kees: the button shows he is working and cannot be pressed twice
    const printBtn = (label, mode, shown) => {
      const b = btn(label, "btn btn-primary", async () => { const prompt = await window.cad.prompt.print(cwd, mode, chosen(), undefined); if (prompt) askKees(prompt, shown); });
      window.__pjStatus = () => { const w = document.body.hasAttribute("data-kees-busy"); b.disabled = w; b.textContent = w ? "Kees is bezig…" : label; };
      window.__pjStatus();
      return b;
    };
    // the test print is prepared by the app itself (src/app/proef.mjs); Kees only when there is no .3mf yet or when it went wrong and Brooks asks him
    const proefByKees = async () => { const prompt = await window.cad.prompt.print(cwd, "proef", chosen(), undefined); if (prompt) askKees(prompt, "Zet een proefprint klaar"); };
    const proefBtn = () => {
      const b = btn("Proefprint klaarzetten", "btn btn-primary", async () => {
        const job = proef = { cwd, busy: true, result: null }; note.hidden = true; paint();
        try { job.result = await window.cad.proef(job.cwd); } catch { job.result = { ok: false, error: "Het klaarzetten lukte niet." }; }
        job.busy = false; window.__pjProef?.();
        if (job.result.kees && cwd === job.cwd) { proef = null; proefByKees(); }
      });
      const paint = () => {
        const mine = proef?.cwd === cwd, kees = document.body.hasAttribute("data-kees-busy");
        b.disabled = !!proef?.busy || kees; b.textContent = proef?.busy ? "Bezig met klaarzetten…" : kees ? "Kees is bezig…" : "Proefprint klaarzetten";
        const r = mine && !proef.busy ? proef.result : null; if (!r || r.kees) return;
        say(r.ok ? `Staat klaar in Bambu Studio. ${r.slotKnown ? "Kijk het na en druk daar op Print." : "Het AMS-vak is nog onbekend: kies daar eerst het vak met PLA, dan pas Print."}` : `${r.error} Probeer het nog eens, of laat Kees kijken.`);
        if (!r.ok) note.append(btn("Vraag Kees", "btn btn-ghost btn-sm", () => { proef = null; note.hidden = true; proefByKees(); }));
      };
      window.__pjStatus = window.__pjProef = paint; paint();
      return b;
    };
    const offHint = () => (window.brooksPrinterOff?.() ? [el("p", "pj-hint", "De printer staat uit of is niet bereikbaar. Zet hem liever eerst aan: dan staat het goede AMS-vak meteen klaar.")] : []);
    const openDesign = async () => { const r = await window.cad.design.open(cwd); if (!r.ok) say(r.error); };
    const pickUp = async () => { const r = await window.cad.design.pickup(cwd); if (!r.ok) { say(r.error); return; } misfit = false; if (!proef?.busy) proef = null; await reload(); draw(); };
    window.__pjStatus = window.__pjProef = null;
    if (view.step === 0) {
      title.textContent = "Ontwerp eerst in Claude.";
      text.textContent = "Druk op de knop. Claude gaat open en je vraag staat klaar om te plakken.";
      const inp = el("input", "field"); inp.type = "url"; inp.placeholder = "https://claude.ai/artifact/…"; inp.setAttribute("aria-label", "Link naar het ontwerp in Claude");
      go.append(btn("Begin in Claude", "btn btn-primary", async () => { await navigator.clipboard.writeText(`Ontwerp een 3D-printbaar onderdeel: ${proj.name}. Vraag mij eerst de maten die je nodig hebt.`); const r = await window.cad.design.start(); say(r.ok ? "Je vraag is gekopieerd. Plak hem in Claude." : r.error); }));
      const back = el("div", "pj-go"); c.insertBefore(back, also);
      const save = btn("Bewaar link", "btn btn-ghost", async () => { const r = await window.cad.design.set(cwd, inp.value); if (!r.ok || !r.url) { say(r.error ?? "Plak eerst de link."); return; } await reload(); draw(); });
      inp.onkeydown = (e) => { if (e.key === "Enter") save.click(); };
      back.append(el("label", "pj-ask", "Ontwerp klaar? Plak hier de link."), inp, save);
      const fp = filePick("Ik heb al een .3mf", ".3mf", "Kies een .3mf-bestand"); fp.input.onchange = () => addFiles(fp.input.files); also.append(fp);
    } else if (view.step === 1) {
      title.textContent = "Haal je ontwerp op.";
      text.textContent = "Kies in Claude: Share, Export, 3MF. Druk dan op de knop.";
      go.append(btn("Haal ontwerp op", "btn btn-primary", pickUp));
      also.append(btn("Open mijn ontwerp", "btn btn-ghost btn-sm", openDesign));
    } else if (view.step === 2) {
      title.textContent = "Maak nu een proefprint.";
      text.textContent = "Druk op de knop. Bambu Studio gaat open. Daar druk je op Print.";
      go.append(proefBtn(), el("p", "pj-hint", "Proefprint in PLA, duurt ongeveer een minuut"), ...offHint());
      also.append(el("span", "pj-ask", "Geprint? Past hij?"),
        btn("Ja, past", "btn btn-ghost btn-sm", async () => { misfit = false; await saveStage({ proef: view.model }); draw(); }),
        btn("Nee", "btn btn-ghost btn-sm", () => { misfit = true; draw(); }));
      if (misfit) misfitBox(c);
    } else if (view.step === 3) {
      title.textContent = "Maak de echte print.";
      text.textContent = "Druk op de knop. Bambu Studio gaat open. Daar druk je op Print.";
      go.append(printBtn("Echte print klaarzetten", "echt", "Zet de echte print klaar"), el("p", "pj-hint", chosen() ?? "Kees kiest het materiaal bij je eisen"), ...offHint());
      also.append(el("span", "pj-ask", "Goed geprint?"),
        btn("Ja, klaar", "btn btn-ghost btn-sm", async () => { await saveStage({ released: view.model }); draw(); }),
        btn("Proef toch niet goed", "btn btn-ghost btn-sm", async () => { await saveStage({ proef: null }); misfit = true; draw(); }));
    } else {
      title.textContent = "Klaar.";
      text.textContent = `Versie ${view.label} is goed geprint.`;
      go.append(printBtn("Nog een keer printen", "echt", "Zet de print klaar"));
      also.append(btn("Toch niet klaar", "btn btn-ghost btn-sm", async () => { await saveStage({ released: null }); draw(); }));
    }
    if (view.step >= 2) {
      const change = el("p", "pj-change", "Iets veranderen? ");
      if (!misfit) change.append(btn("Ga naar Claude", "btn btn-ghost btn-sm", openDesign)); // the box above already goes there
      change.append(btn("Haal nieuwe versie op", "btn btn-ghost btn-sm", pickUp));
      c.append(change);
    }
  }

  // ---- The print did not fit: note it, take the words along to Claude ----
  function misfitBox(host) {
    const c = el("div", "stack"); host.append(c);
    const v = latestV();
    const t = el("textarea", "field is-wide"); t.rows = 2; t.value = v?.feedback ?? ""; t.setAttribute("aria-label", "Wat klopte niet aan de print");
    t.placeholder = "Wat klopte niet? Te krap, scheef, lelijk vlak…";
    const next = btn("Kopieer en ga naar Claude", "btn btn-ghost", async () => {
      const w = await ensureVersion();
      proj = await window.cad.proj.update(cwd, w.n, { feedback: t.value });
      await navigator.clipboard.writeText(`De proefprint van ${lab(w.n)} klopt niet: ${t.value.trim()}. Pas het ontwerp aan.`);
      const r = await window.cad.design.open(cwd);
      c.append(el("p", "hint", r.ok ? "Gekopieerd. Plak het in Claude, exporteer daarna opnieuw." : `Gekopieerd. ${r.error}`));
    });
    next.disabled = !t.value.trim(); t.oninput = () => { next.disabled = !t.value.trim(); };
    c.append(t, next); t.focus();
  }

  // ---- The part, big: 3D or the photos ----
  function viewCard(host) {
    const body = el("div", "group set-body pj-view"); host.append(body);
    const shots = [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt").flatMap((v) => v.files.photo.map((f) => ({ n: v.n, file: f })));
    const seg = el("div", "segmented"); seg.setAttribute("role", "tablist");
    for (const [id, label] of [[true, "3D"], [false, "Foto"]]) {
      const b = el("button", show3d === id ? "is-active" : "", label); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(show3d === id));
      b.onclick = () => { show3d = id; draw(); };
      seg.append(b);
    }
    if (shots.length || view.step > 1) body.append(seg); // nothing to choose between yet: no switch
    if (show3d) { if (view.hasModel) preview3d(body); else body.append(el("p", "hint pj-empty", "Hier komt je onderdeel te staan.")); return; }
    if (!shots.length) { body.append(el("p", "hint pj-empty", "Nog geen foto. Voeg er een toe onder Meer.")); return; }
    const img = el("button", "viewer pj-photo"); img.type = "button"; img.setAttribute("aria-label", "Foto groot bekijken");
    img.onclick = () => lightbox(cwd, shots, 0);
    window.cad.proj.thumb(cwd, shots[0].n, shots[0].file, 1400).then((u) => { if (u) img.style.backgroundImage = `url("${u}")`; });
    body.append(img);
  }

  // ---- Everything you only need now and then ----
  function extras(host) {
    const fold = (label, open, set, fill) => {
      const d = el("details", "pj-fold"); d.open = open; d.ontoggle = () => set(d.open);
      d.append(el("summary", "", label)); const inner = el("div", "stack"); d.append(inner); fill(inner); host.append(d);
    };
    fold("Instellingen voor de print", settingsOpen, (o) => { settingsOpen = o; }, (inner) => eisenCard(inner));
    fold("Meer: bestanden en foto's", moreOpen || filesOpen, (o) => { moreOpen = o; }, (inner) => {
      filesCard(inner);
      if (view.hasModel) inner.append(btn("Koppel aan shop-product", "btn btn-ghost btn-sm", () => window.cad.openApp()));
    });
  }

  // ---- Files: every file of every version, newest version on top ----
  function filesCard(host) {
    const c = el("div", "page-section pj-files"); c.append(el("h2", "group-label", "Alle bestanden"));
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
    const phone = btn("Foto van iPhone", "btn btn-ghost btn-sm", () => { phoneOpen = !phoneOpen; draw(); });
    const fp = filePick("Bestand toevoegen", ".3mf,image/*", "Bestand of foto toevoegen", true);
    fp.input.onchange = () => addFiles(fp.input.files);
    const w = el("div", "set-body row2"); w.append(fp, phone); g.append(w);
  }

  // ---- What the print must be able to do: one line each, a choice list opens on tap ----
  function eisenCard(host) {
    const c = el("div", "pj-card"); c.append(el("div", "pj-lbl", "Waar is het voor?")); host.append(c);
    for (const e of view.eisen) {
      const row = el("label", "pj-row"); row.append(el("span", "", e.label));
      const sel = el("select", "pj-select"); sel.setAttribute("aria-label", e.label);
      for (const o of e.options) { const op = el("option", "", o); op.value = o; sel.append(op); }
      sel.value = view.stage.eisen[e.key] ?? e.options[0];
      sel.onchange = async () => { await saveStage({ eisen: { ...view.stage.eisen, [e.key]: sel.value } }); draw(); };
      row.append(sel); c.append(row);
      if (e.key === "sterkte" && sel.value === "Draagt gewicht") {
        const kg = el("label", "pj-row"); kg.append(el("span", "", "Belasting (kg)"));
        const f = el("input", "pj-select"); f.type = "text"; f.inputMode = "decimal"; f.value = view.stage.kg; f.placeholder = "bijv. 2"; f.setAttribute("aria-label", "Belasting in kg");
        f.onchange = async () => { await saveStage({ kg: f.value }); draw(); };
        kg.append(f); c.append(kg);
      }
    }
    c.append(el("p", "pj-hint", "Claude gebruikt dit bij het klaarzetten van de print."));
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
    box.append(ctl, el("div", "canvas-legend", `${lab(r.version)} · ${r.file}`));
    body.append(el("p", "hint below", `${size.map((n) => Math.round(n * 100) / 100).join(" × ")} mm. Sleep om te draaien, scroll om te zoomen.`));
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

// Kees starts or stops: the status line shows who is on turn
window.addEventListener("cad-busy", () => window.__pjStatus?.());
// a window that crosses the phone breakpoint draws the page again (the chat moves between the two layouts)
