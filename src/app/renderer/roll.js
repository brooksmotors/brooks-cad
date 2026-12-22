// @ts-nocheck (browser code, checked by running the app)
// "Rol toevoegen" (Brooks 22 Dec): a QR on the Mac, two photos on the phone, check, one button. The stock is the Brooks app's.
// Uses el() from renderer.js and brooksSheet from brooks-ui.js.
(() => {
  let onRoll = null;
  window.addEventListener("cad-roll", (e) => onRoll?.(e.detail));

  const note = (t, tone = "") => { const n = el("div", `notice ${tone}`.trim(), t); n.setAttribute("role", "status"); return n; };
  const button = (words, cls, go) => { const b = el("button", `btn ${cls}`, words); b.type = "button"; b.onclick = go; return b; };
  const field = (label, value, mode) => {
    const l = el("label", "roll-row"); l.append(el("span", "", label));
    const i = el("input", "field roll-input"); i.value = value ?? ""; i.placeholder = "niet gelezen, mag leeg"; if (mode) i.inputMode = mode; l.append(i); l.input = i; return l;
  };
  const choice = (label, options, value) => {
    const l = el("label", "roll-row"); l.append(el("span", "", label));
    const s = el("select", "field roll-input"); for (const [v, words] of options) { const o = el("option", "", words); o.value = v; s.append(o); }
    s.value = value; l.append(s); l.input = s; return l;
  };

  /** The short manual of a filament (load-guide.mjs): what to do, in order, and what to know. only = just the steps of that moment. */
  window.brooksGuide = (g, { open: isOpen = true, only, ams } = {}) => {
    const d = el("details", "pj-card pj-fold guide"); d.open = isOpen; d.append(el("summary", "", only ? `Zo laad je ${g.key}` : `Zo print je met ${g.key}`));
    const ol = el("ol", "guide-steps"); const on = ams?.[g.side]; // the AMS units on that inlet, when the printer told it
    for (const s of g.steps) {
      if ((only && s.when !== only) || (s.tube && on && !on.length)) continue;
      ol.append(el("li", "", s.tube && on ? s.tube.replace("de AMS", `de ${on.join(" en de ")}`) : s.text));
    }
    const ul = el("ul", "guide-notes"); for (const n of g.notes) ul.append(el("li", "", n));
    d.append(ol, ul); return d;
  };

  /** The check screen: what was read, he corrects, one button. */
  function check(sheet, ev, saved) {
    const l = ev.label, b = el("div", "stack");
    b.append(el("p", "hint", l.ok ? "Kijk het na. Wat onleesbaar was is leeg." : "Het label kon ik niet lezen. Vul in wat je ziet."));
    const product = choice("Heb je dit al?", [["", "Nee, nieuw filament"], ...ev.products.map((p) => [p.id, p.name])], ev.partId);
    const brand = field("Merk", l.brand), material = field("Soort", l.material), colour = field("Kleur", l.colour), diameter = field("Dikte", l.diameter);
    const weight = field("Gewicht (g)", l.weightG ?? "", "numeric"), nozzle = field("Nozzle", l.nozzle), bed = field("Bed", l.bed);
    const kind = choice("Soort in de app", [["", "Geen"], ...ev.kinds.map((k) => [k.key, k.name])], ev.kind);
    const fresh = el("div", "stack tight"); fresh.append(brand, material, colour, diameter, weight, nozzle, bed, kind);
    kind.hidden = !!ev.kind; // only asked when the label did not say it clearly
    const counted = el("label", "roll-row"); const tick = el("input"); tick.type = "checkbox"; counted.append(el("span", "", "Deze rol telde al mee, hij heeft nog geen nummer"), tick);
    const code = el("p", "hint", ev.barcode ? `Barcode ${ev.barcode}` : "Geen barcode gelezen.");
    const msg = note("", "notice-danger"); msg.hidden = true;
    const save = button("Bewaar de rol", "btn-primary", async () => {
      save.disabled = true; msg.hidden = true;
      const r = await window.cad.roll.save({
        partId: product.input.value, barcode: ev.barcode, brand: brand.input.value, material: material.input.value, colour: colour.input.value, diameter: diameter.input.value,
        weightG: Number(String(weight.input.value).replace(/[^\d]/g, "")) || null, nozzle: nozzle.input.value, bed: bed.input.value, kind: kind.input.value, counted: !counted.hidden && tick.checked,
      });
      if (r.error) { msg.hidden = false; msg.textContent = r.error; save.disabled = false; return; }
      const guide = await window.cad.guideFor(r.name);
      sheet.body.textContent = "";
      const done = el("div", "stack"); done.append(note(`Spoel ${r.number} staat erin: ${r.name}. Het label gaat naar de Zebra: plak het op de rol.`, "notice-success"), ...(guide ? [window.brooksGuide(guide, { only: "laden" })] : []), button("Klaar", "btn-primary", () => sheet.close())); sheet.body.append(done);
      saved();
    });
    // A product that exists keeps its own name: only a new one takes the fields.
    const show = () => {
      const p = ev.products.find((x) => x.id === product.input.value);
      fresh.hidden = !!p; counted.hidden = !(p?.unnumbered > 0); if (counted.hidden) tick.checked = false;
      const empty = !p && ![brand, material, colour].some((f) => f.input.value.trim());
      save.disabled = empty; save.title = empty ? "Vul eerst merk, soort of kleur in" : "";
      why.hidden = !empty;
    };
    const why = el("p", "hint", "Vul eerst merk, soort of kleur in.");
    for (const f of [brand, material, colour]) f.input.oninput = show;
    product.input.onchange = show;
    if (ev.photo) { const img = el("img", "roll-photo"); img.src = ev.photo; img.alt = "Je foto van het label"; b.append(img); }
    b.append(product, fresh, counted, code, msg, why, save);
    sheet.body.textContent = ""; sheet.body.append(b); show();
  }

  /** The sheet, from QR to saved. */
  async function open(saved) {
    const sheet = window.brooksSheet({ title: "Rol toevoegen", close: "Sluit", onClose: () => { onRoll = null; window.cad.roll.stop(); } });
    const say = (...nodes) => { sheet.body.textContent = ""; const b = el("div", "stack roll-center"); b.append(...nodes); sheet.body.append(b); };
    say(el("p", "", "Even wachten…"));
    const r = await window.cad.roll.start();
    if (!r.ok) return say(note(r.error, "notice-danger"));
    if (!r.qr) return say(note("De Mac zit niet op wifi. Zet wifi aan en probeer opnieuw.", "notice-danger"));
    const img = el("img", "roll-qr"); img.src = r.qr; img.alt = "QR-code";
    const state = el("p", "hint", "Wachten op je iPhone…"); state.setAttribute("role", "status");
    say(el("p", "", "Scan met de camera van je iPhone."), img, el("p", "hint", "iPhone op dezelfde wifi als de Mac."), state);
    onRoll = (ev) => {
      if (ev.step === "barcode") state.textContent = "Barcode binnen. Nu de foto van het label.";
      else if (ev.step === "reading") say(el("p", "", "Label binnen. Kees leest het…"), el("p", "hint", "Dit duurt even."));
      else if (ev.step === "check") check(sheet, ev, saved);
    };
  }

  /** On the Printer page: connect once, then "Rol toevoegen". Returns true when the stock is there. */
  async function bar(host, redraw) {
    const state = await window.cad.stockState();
    const row = el("div", "pj-new roll-bar"); host.append(row);
    if (state.ok) { row.append(button("Rol toevoegen", "btn-ghost", () => open(() => { window.brooksRoll.added = true; redraw(); }))); return true; }
    const msg = el("span", "hint", state.unlinked ? "Koppel één keer, dan kun je rollen toevoegen. De voorraad staat in de Brooks-app." : state.error);
    if (!state.unlinked) { row.append(msg, button("Probeer opnieuw", "btn-ghost btn-sm", redraw)); return false; }
    const link = button("Koppel met de Brooks-app", "btn-ghost", async () => {
      link.disabled = true; msg.textContent = "Druk in je browser op Allow.";
      const r = await window.cad.stockLink();
      if (r.ok) return redraw();
      link.disabled = false; msg.textContent = r.error;
    });
    row.append(link, msg);
    return false;
  }
  window.brooksRoll = { bar, open };
})();
