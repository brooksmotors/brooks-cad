// @ts-nocheck (browser code, not Node: checked by running the app)
// Project page: four steps, one sentence that says what to do now with one button, the part big next to it.
// Designing happens in Claude (3D Builds); this app fetches the export and prepares the print. Uses el, panel, show, cwd, input, curV, askKees, toChat from renderer.js (same page scope).

let show3d = true; // false = the photos
let seenFor = ""; // the project these choices belong to
let filesOpen = false; // the files list shows all rows (stays open once unfolded or when a hidden row was picked)
let picked3mf = null; // { n, file } of the .3mf in the preview; null = the file that is printed

// Photos sent from the iPhone stay in the list until they are added to a project or the app closes.
const phoneFotos = [];
window.addEventListener("cad-photo", (e) => { phoneFotos.push(e.detail); window.__pjPhone?.(); });
let phoneOpen = false;
let prep = null; // the print that is being prepared or was just prepared: { cwd, kind, busy, result }; it runs on when you look at another page

let inside = { r: null, at: 0 }; // what the printer said is in the AMS: { in, los }, null = not known (then nothing is blocked)
let looking = null; // that read, while it runs
const lookInside = () => looking ??= window.cad.filamentIn().catch(() => null).then((r) => { inside = { r, at: Date.now() }; looking = null; });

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
  if (!window.cwdNow()) return;
  const cwd = window.cwdNow(), here = pageHere(); // this page's own project: a save that ends after he went on may never land in the next one
  let proj = await window.cad.proj.rescan(cwd); // picks up files that landed in the version folder
  let view = await window.cad.stage.view(cwd); if (!here()) return;
  window.__projFiles = proj.versions.at(-1)?.files ?? null;
  if (seenFor !== cwd) { seenFor = cwd; picked3mf = null; filesOpen = false; show3d = true; } // another part: nothing of the last one stays
  let misfit = false; // "Nee, past niet" tapped: ask what was wrong
  let asking = false; // "Ja, past" with more files: which one has that size
  let settingsOpen = false, moreOpen = false;
  let real = null; // true = the real print is being set, false = the test print; null = what fits the step
  let picks = 0, saving = Promise.resolve(); // the print choices being saved
  const reload = async () => { proj = await window.cad.proj.load(cwd); view = await window.cad.stage.view(cwd); };
  const saveStage = async (patch) => { await window.cad.stage.save(cwd, { ...view.stage, ...patch }); await reload(); };
  const latestV = () => proj.versions.at(-1);
  // version label: 0.n while building, 1.0 at the first good print (same as versionLabel in stage.mjs)
  const lab = (n) => (!view.stage.released || n < view.stage.released ? `0.${n}` : `1.${n - view.stage.released}`);
  const draw = () => {
    if (!here()) return;
    const top = stage.scrollTop, typing = document.activeElement === input; // drawn again = the same place
    keesTo(null); // the chat leaves the panel first, or clearing the panel would throw it away
    panel.textContent = "";
    const page = el("div", "pj"); panel.append(page);
    stepsRow(page);
    const grid = el("div", "pj-grid"); const act = el("div", "pj-act"); const stageCol = el("div", "pj-stage"); grid.append(act, stageCol); page.append(grid);
    nowCard(act); keesTo(act);
    viewCard(stageCol); paperCard(stageCol);
    if (phoneOpen) phoneCard(page);
    extras(page);
    stage.scrollTop = top; if (typing) input.focus({ preventScroll: true });
  };
  // a project that never had a version gets one the first time something needs a place to live; one at a time
  let making = null;
  const ensureVersion = async () => {
    if (!latestV()) { making ??= window.cad.proj.add(cwd, "").then((p) => { proj = p; making = null; }); await making; }
    return latestV();
  };
  const addFiles = async (files) => { const v = await ensureVersion(); for (const x of files) proj = (await window.cad.proj.addFile(cwd, v.n, window.cad.pathOf(x))) ?? proj; await reload(); draw(); };
  const btn = (text, cls, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
  const chosen = () => { if (view.klaar) return view.klaar.material; const m = view.stage.eisen.materiaal; return m && m !== "Kies" ? m : undefined; };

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

  // Which print is being set: his own choice, else what fits the step. The headline, the steps and the question below all follow it.
  // A file that is already sliced is always the real print: nothing left to set.
  const isReal = () => !!view.klaar || (real ?? (view.step > 2 || !!view.bewaard?.same));

  // The real print is being set in a material this file never fitted in.
  const toFit = () => !view.klaar && isReal() && !!view.vast && !view.echt.fits;
  // The material this print needs, when the printer says it is not in it: said before he presses, not after.
  const needs = () => (isReal() ? chosen() : "PLA");
  const absent = () => { const m = needs(), r = inside.r; if (view.klaar && !view.eisen[0].options.includes(m)) return null; return m && r && !r.in.includes(m) && !r.los.includes(m) ? m : null; };
  // The nozzle in the printer cannot do this material (read from the printer): said before he presses, with why.
  const wrongNozzle = () => { const m = needs(), n = inside.r?.nozzle; return (m && n && (n[m] ?? n[""])) || null; };
  // Look again when the last look is old (or he says he loaded it). The page is only drawn again when the answer changed, and never while he types what was wrong.
  const look = async (now) => {
    if (view.step < 2 || prep?.busy || (!now && Date.now() - inside.at < (absent() || wrongNozzle() ? 5_000 : 60_000))) return;
    const seen = () => `${absent()} ${wrongNozzle()} ${JSON.stringify(inside.r?.ams ?? null)}`, was = seen(); await lookInside();
    if (here() && (now || !misfit) && was !== seen()) draw(); else window.__pjStatus?.();
  };
  const pickFile = async (f) => { if (!prep?.busy) prep = null; picked3mf = null; asking = false; await saveStage({ kies: { ...f, model: view.model } }); draw(); };

  // ---- Four steps, each says where it happens ----
  function stepsRow(host) {
    const row = el("ol", "pj-steps"); host.append(row);
    const steps = [["Ontwerpen", "in Claude"], ["Ophalen", "in deze app"], ["Proefprint", "instellen en printen"], ["Echte print", "instellen en printen"]];
    steps.forEach(([t, where], i) => {
      const at = view.step === 2 || view.step === 3 ? (isReal() ? 3 : 2) : view.step; const done = i < view.step && i !== at; const now = i === at;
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
    // The app prepares the print itself (src/app/prepare.mjs): "proef", "vast" (the settings chosen now) or "bewaard" (that print again). Bambu Studio only opens from a press on one of these buttons.
    // Kees does it only when there is no .3mf yet, or when it went wrong and Brooks asks him.
    const byKees = async (kind) => { const prompt = await window.cad.prompt.print(cwd, kind === "proef" ? "proef" : "echt", chosen(), undefined); if (prompt) askKees(prompt, kind === "proef" ? "Zet een proefprint klaar" : "Zet de echte print klaar"); };
    const painters = [];
    const prepBtn = (label, kind, cls = "btn btn-primary") => {
      const b = btn(label, cls, async () => {
        const job = prep = { cwd, kind, busy: true, result: null }; note.hidden = true; window.__pjStatus();
        try { job.result = await window.cad.prepare(job.cwd, kind); } catch { job.result = { ok: false, error: "Het klaarzetten lukte niet." }; }
        job.busy = false;
        const gone = job.result.missing; // the printer said so just now: the page itself tells what to do
        if (gone) { inside = { r: { los: [], ...inside.r, in: (inside.r?.in ?? []).filter((x) => x !== gone) }, at: Date.now() }; if (kind !== "bewaard") prep = null; }
        if (job.result.kees) { prep = null; if (here()) byKees(kind); }
        window.__pjPrep?.();
      });
      painters.push(() => { const kees = document.body.hasAttribute("data-kees-busy"); b.disabled = !!prep?.busy || kees || ((kind === "vast" || kind === "pas") && (!view.vast || !!view.nietKlaar)) || (kind !== "bewaard" && (!!absent() || !!wrongNozzle())); b.textContent = prep?.busy && prep.kind === kind ? "Bezig met klaarzetten…" : kees && cls.includes("primary") ? "Kees is bezig…" : cls.includes("primary") && wrongNozzle() ? "Eerst een andere nozzle" : cls.includes("primary") && absent() ? `Eerst ${absent()} laden` : label; });
      return b;
    };
    const sayPrep = () => {
      const r = prep?.cwd === cwd && !prep.busy ? prep.result : null; if (!r) return;
      if (r.missing) { say(`${r.error} Druk daarna nog eens.`); return; }
      if (!r.ok) { say(`${r.error} Probeer het nog eens, of laat Kees kijken.`); const kind = prep.kind; note.append(btn("Vraag Kees", "btn btn-ghost btn-sm", () => { prep = null; note.hidden = true; byKees(kind); })); return; }
      const min = r.seconds ? Math.round(r.seconds / 60) : 0, time = min >= 60 ? `${Math.floor(min / 60)} u ${min % 60} min` : min ? `${min} min` : "";
      const facts = [time && `Duurt ongeveer ${time}`, r.grams && `${Math.round(r.grams)} g filament`].filter(Boolean).join(", ");
      say([`Staat klaar in Bambu Studio (${r.material}).`, r.dry && !r.guide?.loose && `Droog het filament eerst: ${r.dry}.`, r.guide?.loose ? `Kies daar eerst de losse spoel met ${r.material}, dan pas Print.` : r.slotKnown ? "Kijk het na en druk daar op Print." : `Het AMS-vak is nog onbekend: kies daar eerst het vak met ${r.material}, dan pas Print.`, facts && `${facts}.`].filter(Boolean).join(" "));
    };
    window.__pjStatus = () => painters.forEach((f) => f());
    window.__pjPrep = async () => { if (!c.isConnected) return; await reload(); draw(); }; // a print that worked is now the saved one
    const offHint = () => (window.brooksPrinterOff?.() ? [el("p", "pj-hint", "De printer staat uit of is niet bereikbaar. Zet hem liever eerst aan: dan staat het goede AMS-vak meteen klaar.")] : []);
    const openDesign = async () => { const r = await window.cad.design.open(cwd); if (!r.ok) say(r.error); };
    // Pick it up again later: Claude opens at this design, and what it is and how it is printed is ready to paste.
    const goOn = async () => {
      const w = view.bewaard?.line ?? view.vast, notes = latestV()?.notes?.trim();
      await navigator.clipboard.writeText([`Ik ga verder met ${proj.name}, versie ${view.label}.`, w && `Printinstelling: ${w}.`, notes && `Wat we al weten: ${notes}`, "Vraag mij eerst wat er anders moet."].filter(Boolean).join("\n"));
      const r = proj.designUrl ? await window.cad.design.open(cwd) : await window.cad.design.start();
      say(r.ok ? "Alles over dit onderdeel is gekopieerd. Plak het in Claude." : r.error);
    };
    const pickUp = async () => { const r = await window.cad.design.pickup(cwd); if (!r.ok) { say(r.error); return; } misfit = false; picked3mf = null; if (!prep?.busy) prep = null; await reload(); draw(); };
    // Set it here, then one press: Bambu Studio opens with everything in place and only Print is left (Brooks 22 Dec).
    const printBox = () => {
      const echt = isReal(), b = view.bewaard;
      text.textContent = view.step === 4 ? `Versie ${view.label} is goed geprint. Nog een keer? Eén druk op de knop.` : echt ? "Stel hem in en druk op de knop. In Bambu Studio druk je alleen nog op Print." : "Eerst een proef in goedkoop PLA: past hij? In Bambu Studio druk je alleen nog op Print.";
      const seg = el("div", "segmented"); seg.setAttribute("role", "tablist"); seg.setAttribute("aria-label", "Welke print");
      for (const [on, label] of [[false, "Proefprint"], [true, "Echte print"]]) {
        const t = el("button", echt === on ? "is-active" : "", label); t.type = "button"; t.setAttribute("role", "tab"); t.setAttribute("aria-selected", String(echt === on)); t.onclick = () => { real = on; draw(); }; seg.append(t);
      }
      if (view.klaar) { text.textContent = "Dit bestand is al helemaal ingesteld. In Bambu Studio druk je alleen nog op Print."; if (view.files.length > 1) { const f = el("div", "pj-card"); fileRow(f); go.append(f); } }
      else if (go.append(seg), echt) settings(go); else if (view.files.length > 1) { const f = el("div", "pj-card"); fileRow(f); go.append(f); }
      const m = chosen(), first = echt && toFit(); // no piece in this material has fitted yet: try one before the real print
      if (echt && view.nietKlaar) text.textContent = view.nietKlaar;
      else if (first) text.textContent = `Deze maat is nog niet gepast in ${m}. Elk materiaal krimpt anders, dus print eerst één stuk.`;
      const gone = view.nietKlaar && echt ? null : absent();
      const guide = echt && !view.nietKlaar ? (prep?.cwd === cwd && prep.result?.material === m && prep.result.guide) || view.guide : null; // the sliced print knows its nozzle
      if (gone) {
        if (view.step < 4) title.textContent = `Doe eerst ${gone} in de printer.`;
        text.textContent = echt ? `Je koos ${gone}, maar dat zit nu niet in de AMS. Daarom kan deze print nog niet klaargezet worden.` : "Een proefprint is altijd in PLA, en er zit nu geen PLA in de AMS. Daarom kan hij nog niet klaargezet worden.";
      }
      const nozzle = view.nietKlaar && echt ? null : wrongNozzle();
      if (nozzle) { if (view.step < 4) title.textContent = "Eerst een andere nozzle."; text.textContent = nozzle; }
      go.append(prepBtn(first ? "Zet proef in Bambu Studio" : "Zet in Bambu Studio", first ? "pas" : echt ? "vast" : "proef"),
        el("p", "pj-hint", !echt ? "Proefprint in PLA, klaarzetten duurt ongeveer een minuut" : view.nietKlaar ? "Kies een ander materiaal, of wacht op het profiel" : (first ? `Eén stuk in ${m}, met deze instellingen` : view.klaar ? `${view.vast}. Gaat precies zo naar Bambu Studio.` : view.vast ? `${view.vast}. Deze maat past in ${m}.` : "Kies eerst het materiaal.")), ...(gone || guide?.loose ? [] : offHint()));
      if (nozzle) { const again = btn("Ik heb de nozzle gewisseld", "btn btn-ghost btn-sm", async () => { again.disabled = true; again.textContent = "Even kijken…"; await look(true); if (again.isConnected) { again.disabled = false; again.textContent = "Ik heb de nozzle gewisseld"; } }); go.append(again); }
      else if (gone) go.append(loadBox(gone));
      if (guide) go.append(window.brooksGuide(guide, { open: first, ams: inside.r?.ams }));
      if (first && !view.nietKlaar) {
        const o = view.echt.older;
        if (o) { const p = el("p", "pj-change", `Versie ${lab(o.v)} paste al in ${m}. `); p.append(btn(`Neem versie ${lab(o.v)}`, "btn btn-ghost btn-sm", () => pickFile(o))); go.append(p); }
        go.append(prepBtn("Toch meteen de echte print", "vast", "btn btn-ghost btn-sm"));
      }
      // the last real print, when it is not the one that is set above
      if (b && !(echt && b.same)) { const p = el("p", "pj-change", `Bewaarde print: versie ${lab(b.v)}, ${b.line} `); p.append(prepBtn("Zet opnieuw klaar", "bewaard", "btn btn-ghost btn-sm")); c.append(p); }
    };
    // What to do at the printer, and one press to look again.
    const loadBox = (m) => {
      const box = el("div", "notice notice-warning stack");
      const again = btn(`Ik heb ${m} geladen`, "btn btn-ghost btn-sm", async () => { again.disabled = true; again.textContent = "Even kijken…"; await look(true); if (!again.isConnected) return; again.disabled = false; again.textContent = `Ik heb ${m} geladen`; still.hidden = false; });
      const still = el("p", "", `Ik zie nog geen ${m}. Kijk op het scherm van de printer of het vak op ${m} staat.`); still.hidden = true;
      box.append(el("p", "", `Leg een rol ${m} in een vrij vak van de AMS. Zit hij er al in? Kies dan op de printer ${m} bij dat vak.`), still, again);
      return box;
    };
    // "Ja, past" in the real material: this file fits in it. With more files in the project (a set of test rings) he says which one has that size.
    const fitted = async (f) => { const m = chosen(), had = view.stage.past[m] ?? []; misfit = asking = false; real = true; if (!prep?.busy) prep = null; await saveStage({ proef: view.model, past: { ...view.stage.past, [m]: [f, ...had.filter((x) => x.v !== f.v || x.file !== f.file)] }, kies: { ...f, model: view.model } }); draw(); };
    const askFit = () => {
      const m = chosen(), mine = view.files.filter((f) => f.v === view.echt.pick.v);
      if (!asking) {
        also.append(el("span", "pj-ask", `Proef geprint? Past hij in ${m}?`), btn("Ja, past", "btn btn-ghost btn-sm", () => { if (mine.length > 1) { asking = true; misfit = false; draw(); } else fitted(mine[0]); }),
          btn("Nee", "btn btn-ghost btn-sm", () => { misfit = true; draw(); }));
      } else also.append(el("span", "pj-ask", `Welk bestand heeft de goede maat voor ${m}?`), ...mine.map((f) => btn(f.file, "btn btn-ghost btn-sm", () => fitted(f))), btn("Staat er niet bij", "btn btn-ghost btn-sm", () => { asking = false; misfit = true; draw(); }));
      if (misfit) misfitBox(c);
    };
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
    } else if (view.step < 4 && !isReal()) {
      title.textContent = "Maak nu een proefprint.";
      printBox();
      also.append(el("span", "pj-ask", "Geprint? Past hij?"),
        btn("Ja, past", "btn btn-ghost btn-sm", async () => { misfit = false; real = null; await saveStage({ proef: view.model }); draw(); }),
        btn("Nee", "btn btn-ghost btn-sm", () => { misfit = true; draw(); }));
      if (misfit) misfitBox(c);
    } else if (toFit()) {
      title.textContent = view.nietKlaar ? `${chosen()} kan nog niet.` : `Maak eerst een proef in ${chosen()}.`;
      printBox(); if (!view.nietKlaar) askFit();
    } else if (view.step < 4) {
      title.textContent = "Maak de echte print.";
      printBox();
      also.append(el("span", "pj-ask", "Goed geprint?"),
        btn("Ja, klaar", "btn btn-ghost btn-sm", async () => { const m = chosen(); await saveStage({ released: view.model }); if (m) await fitted(view.echt.pick); else draw(); }),
        view.step === 3 && btn("Proef toch niet goed", "btn btn-ghost btn-sm", async () => { const m = chosen(), f = view.echt.pick, past = { ...view.stage.past }; if (m && past[m]) past[m] = past[m].filter((x) => x.v !== f.v || x.file !== f.file); await saveStage({ proef: null, past }); misfit = true; real = null; draw(); }) || "");
    } else {
      title.textContent = "Klaar.";
      printBox();
      also.append(btn("Toch niet klaar", "btn btn-ghost btn-sm", async () => { await saveStage({ released: null }); draw(); }));
    }
    if (view.step >= 2) {
      const change = el("p", "pj-change", "Iets veranderen? ");
      if (!misfit) change.append(btn("Verder in Claude", "btn btn-ghost btn-sm", goOn)); // the box above already goes there
      change.append(btn("Haal nieuwe versie op", "btn btn-ghost btn-sm", pickUp));
      c.append(change);
    }
    window.__pjStatus(); sayPrep(); window.__pjLook = look; if (inside.at < Date.now() - 60_000) look();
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
      await navigator.clipboard.writeText(`De proefprint van ${isReal() && view.echt.pick ? `${lab(view.echt.pick.v)} in ${chosen()}` : lab(w.n)} klopt niet: ${t.value.trim()}. Pas het ontwerp aan.`);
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

  // ---- The drawing on paper, to hold against the car: the PDFs of the newest version that has one. No PDF = no button. ----
  function paperCard(host) {
    const pdfs = (v) => (v.files.drawing ?? []).filter((f) => /\.pdf$/i.test(f));
    const v = [...proj.versions].reverse().find((x) => x.status !== "ingepakt" && pdfs(x).length); if (!v) return;
    const c = el("div", "pj-card"), note = el("p", "notice"); note.hidden = true; host.append(c);
    c.append(el("div", "pj-lbl", "Maattekening op papier"));
    const say = (text) => { note.hidden = false; note.textContent = text; };
    for (const f of pdfs(v)) {
      if (pdfs(v).length > 1) c.append(el("p", "hint below", f));
      const row = el("div", "row2"), sel = el("select", "pj-select"); sel.setAttribute("aria-label", "Welk blad"); sel.hidden = true;
      const b = btn("Print op ware grootte", "btn btn-ghost", async () => {
        b.disabled = true; const r = await window.cad.proj.printDrawing(cwd, v.n, f, Number(sel.value) || null); b.disabled = false;
        say(r.ok ? `Verstuurd naar ${r.printer}. Meet de liniaal op het papier na: 100 mm moet 100 mm zijn.` : r.error);
      });
      window.cad.proj.sheets(cwd, v.n, f).then((n) => { if (!(n > 1)) return; for (let i = 0; i <= n; i++) { const o = el("option", "", i ? `Blad ${i}` : `Alle ${n} bladen`); o.value = String(i); sel.append(o); } sel.hidden = false; });
      row.append(b, sel, btn("Bekijken", "btn btn-ghost", async () => { const r = await window.cad.proj.openDrawing(cwd, v.n, f); if (!r.ok) say(r.error); })); c.append(row);
    }
    c.append(el("p", "hint below", `Gaat meteen naar je papierprinter: A4, 100%, enkelzijdig. Versie ${lab(v.n)}.`), note);
  }

  // ---- Everything you only need now and then ----
  function extras(host) {
    const fold = (label, open, set, fill) => {
      const d = el("details", "pj-fold"); d.open = open; const sum = el("summary", "", label); sum.onclick = () => set(!d.open); // at once: the toggle event can come after the page was drawn again
      d.append(sum); const inner = el("div", "stack"); d.append(inner); fill(inner); host.append(d);
    };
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
    let any = false; const rows = [];
    const shots = [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt").flatMap((v) => v.files.photo.map((f) => ({ n: v.n, file: f })));
    for (const v of [...(proj?.versions ?? [])].reverse().filter((x) => x.status !== "ingepakt")) {
      for (const f of [...v.files.threemf, ...v.files.f3d, ...(v.files.drawing ?? []), ...v.files.photo]) {
        any = true;
        const mesh = f.endsWith(".3mf");
        const seen = mesh && inView()?.n === v.n && inView().file === f;
        // one action per row: a .3mf opens in the preview, every other file shows itself in Finder
        const row = setRow(mesh ? "Cube" : "File", mesh ? "var(--success-fill)" : "var(--system-purple)", f, `${lab(v.n)}${v.n === last ? " · nieuwste" : ""} · ${mesh ? "klik voor 3D" : "klik voor Finder"}`);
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
    const fp = filePick("Bestand toevoegen", ".3mf,.pdf,image/*", "Bestand of foto toevoegen", true);
    fp.input.onchange = () => addFiles(fp.input.files);
    const w = el("div", "set-body row2"); w.append(fp, phone); g.append(w);
  }

  // The file in the 3D picture: the one he tapped in the list, else the one that is printed.
  const inView = () => { const f = (isReal() ? view.echt : view.proef).pick; return picked3mf ?? (f ? { n: f.v, file: f.file } : null); };
  // Which file is printed: only a question when there is more than one.
  function fileRow(box) {
    const now = (isReal() ? view.echt : view.proef).pick, id = (f) => `${f.v}/${f.file}`;
    const row = el("label", "pj-row"); row.append(el("span", "", "Bestand"));
    const sel = el("select", "pj-select"); sel.setAttribute("aria-label", "Bestand");
    for (const f of view.files) { const op = el("option", "", `${lab(f.v)} · ${f.file}`); op.value = id(f); sel.append(op); }
    sel.value = id(now); sel.onchange = () => pickFile(view.files.find((f) => id(f) === sel.value));
    row.append(sel); box.append(row);
  }

  // ---- The settings of the real print: four that matter every time, the rest one tap away ----
  function settings(host) {
    const rows = (list, box) => {
      for (const e of list) {
        const row = el("label", "pj-row"); row.append(el("span", "", e.label));
        const sel = el("select", "pj-select"); sel.setAttribute("aria-label", e.label);
        for (const o of e.options) { const op = el("option", "", o); op.value = o; sel.append(op); }
        sel.value = view.stage.eisen[e.key] ?? e.options[0];
        sel.onchange = () => { // one save after the other: two quick choices may not lose each other; the page is drawn again after the last
          const value = sel.value, mine = ++picks;
          saving = saving.then(async () => { await saveStage({ eisen: { ...view.stage.eisen, [e.key]: value } }); if (mine === picks) draw(); });
        };
        row.append(sel); box.append(row);
      }
    };
    const c = el("div", "pj-card"); host.append(c);
    if (view.files.length > 1) fileRow(c);
    rows(view.eisen.filter((e) => e.main), c);
    const d = el("details", "pj-fold"); d.open = settingsOpen; const sum = el("summary", "", "Meer instellingen"); sum.onclick = () => { settingsOpen = !d.open; };
    d.append(sum); rows(view.eisen.filter((e) => !e.main), d); c.append(d);
  }

  // ---- 3D preview of the latest .3mf ----
  async function preview3d(body) {
    window.brooksViewer?.dispose();
    const box = el("div", "viewer canvas"); body.append(box);
    const msg = el("p", "notice"); msg.hidden = true; body.append(msg);
    const r = await window.cad.mesh.load(cwd, inView() ?? undefined);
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
    body.append(el("p", "hint below", `${(r.parts.length > 1 ? r.parts : [size]).map((s) => `${s.map((n) => Math.round(n * 100) / 100).join(" × ")} mm`).filter((t, i, all) => all.indexOf(t) === i).join(" en ")}${r.parts.length > 1 ? ` (${r.parts.length} onderdelen)` : ""}. Sleep om te draaien, knijp om te zoomen.`));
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
  if (before === now || document.body.dataset.view !== "project") return;
  // a new file drops a card in the conversation; tapping it opens the preview on the right
  const names = (j) => Object.values(JSON.parse(j) ?? {}).flat();
  const old = new Set(names(before));
  for (const f of names(now).filter((x) => !old.has(x))) fileCard(f, `v${p.versions.at(-1).n} · nieuw bestand`, () => { show3d = f.endsWith(".3mf") || show3d; show("project"); });
  window.__pjPrep?.(); // the page he is on, with the new file in it, where he had scrolled to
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

// back from the printer or from another app: is the filament in now?
window.addEventListener("focus", () => { if (document.body.dataset.view === "project") window.__pjLook?.(); });

// Kees starts or stops: the status line shows who is on turn
window.addEventListener("cad-busy", () => window.__pjStatus?.());
// a window that crosses the phone breakpoint draws the page again (the chat moves between the two layouts)
