// @ts-nocheck (browser code, checked by running the app)
// The feedback tab (Brooks 2026-12-20, twin of the Brooks app's tab): a small tab on the right edge. A tap takes a picture of what
// is on screen, you circle what it is about, write one line and send. It is saved on this Mac and becomes a GitHub issue
// (labelled "feedback") that the daily feedback round picks up. Staff only is not needed here: this app is only Brooks's.
(() => {
  const tab = document.createElement("button");
  tab.type = "button"; tab.id = "fb-tab"; tab.className = "glass-btn fb-tab"; tab.setAttribute("aria-label", "Feedback geven");
  tab.innerHTML = window.brooksIcon("Feedback", { size: 20 });
  document.body.append(tab);

  const INK = "#ff3b30"; // own-variant: the circle is Apple's markup red, as in the Brooks app's feedback tab
  const view = () => (document.getElementById("title")?.textContent || "Brooks CAD").trim();

  async function open() {
    tab.disabled = true;
    const shot = await window.cad.feedbackShot().catch(() => null);
    tab.disabled = false;
    const wrap = document.createElement("div"); wrap.className = "fb-wrap";
    const canvas = document.createElement("canvas"); canvas.className = "fb-canvas";
    const ctx = canvas.getContext("2d");
    const strokes = []; let cur = null; let img = null;
    const paint = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (img) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(4, canvas.width / 220); ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const s of cur ? [...strokes, cur] : strokes) { ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
    };
    if (shot) { img = new Image(); img.onload = () => { canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; paint(); }; img.src = shot; }
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height]; };
    canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); cur = [at(e)]; };
    canvas.onpointermove = (e) => { if (cur) { cur.push(at(e)); paint(); } };
    canvas.onpointerup = () => { if (cur) { strokes.push(cur); cur = null; paint(); } };
    const undo = document.createElement("button"); undo.type = "button"; undo.className = "btn btn-sm"; undo.textContent = "Laatste lijn weg";
    undo.onclick = () => { strokes.pop(); paint(); };
    const line = document.createElement("textarea"); line.className = "field fb-line"; line.rows = 3; line.placeholder = "Eén regel: wat klopt er niet?"; line.setAttribute("aria-label", "Feedback");
    const msg = document.createElement("div"); msg.className = "notice"; msg.hidden = true; msg.setAttribute("role", "status");
    const send = document.createElement("button"); send.type = "button"; send.className = "btn btn-primary"; send.textContent = "Verstuur";
    wrap.append(canvas, undo, line, msg, send);
    const sheet = window.brooksSheet({ title: "Feedback", content: wrap, close: "Sluit" });
    send.onclick = async () => {
      send.disabled = true; msg.hidden = true;
      const out = document.createElement("canvas"); const k = Math.min(1, 1000 / (canvas.width || 1000));
      out.width = Math.round((canvas.width || 1000) * k); out.height = Math.round((canvas.height || 600) * k);
      out.getContext("2d")?.drawImage(canvas, 0, 0, out.width, out.height);
      const r = await window.cad.feedbackSend({ body: line.value, shot: shot ? out.toDataURL("image/jpeg", 0.75) : null, view: view() });
      if (r.ok) { sheet.close(); return; }
      msg.hidden = false; msg.className = "notice " + (r.saved ? "notice-warning" : "notice-danger");
      msg.textContent = r.saved ? "Bewaard op de Mac, nog niet naar GitHub. Probeer later opnieuw." : (r.error || "Versturen lukte niet.");
      send.disabled = false;
    };
  }
  tab.onclick = open;
})();
