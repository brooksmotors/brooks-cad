// @ts-nocheck (browser code, checked by running the app)
// Column widths you can drag (Brooks 20 Dec): the chat list and the project inspector. Remembered on this Mac, double-click = first width,
// arrow keys when the edge has focus. Only on a wide window: on a phone the columns are sections.
(() => {
  const KEY = "cad-columns";
  const root = document.documentElement;
  const SPEC = {
    list: { prop: "--list-w", min: 236, max: 520, first: 388 },
    side: { prop: "--side-w", min: 280, max: 640, first: 384 },
  };
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { /* start fresh */ }
  const clamp = (k, v) => Math.max(SPEC[k].min, Math.min(SPEC[k].max, Math.round(v)));
  const apply = (k, v) => { if (v == null) root.style.removeProperty(SPEC[k].prop); else root.style.setProperty(SPEC[k].prop, clamp(k, v) + "px"); };
  const keep = (k, v) => { if (v == null) delete saved[k]; else saved[k] = clamp(k, v); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* not kept */ } apply(k, saved[k]); };
  for (const k of Object.keys(SPEC)) if (saved[k]) apply(k, saved[k]);

  function grip(k, label, sign, width) {
    const g = document.createElement("button"); g.type = "button"; g.className = "col-grip col-grip-" + k;
    g.setAttribute("role", "separator"); g.setAttribute("aria-orientation", "vertical"); g.setAttribute("aria-label", label);
    g.title = "Sleep om de breedte te veranderen, dubbelklik om terug te gaan";
    let x0 = 0, w0 = 0;
    g.onpointerdown = (e) => { g.setPointerCapture(e.pointerId); x0 = e.clientX; w0 = width(); g.dataset.drag = ""; };
    g.onpointermove = (e) => { if (g.dataset.drag != null) apply(k, w0 + sign * (e.clientX - x0)); };
    g.onpointerup = (e) => { if (g.dataset.drag == null) return; delete g.dataset.drag; keep(k, w0 + sign * (e.clientX - x0)); };
    g.ondblclick = () => keep(k, null);
    g.onkeydown = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); keep(k, width() + sign * (e.key === "ArrowRight" ? 16 : -16)); } };
    return g;
  }
  const list = document.getElementById("chats"), side = document.getElementById("stage");
  if (!list || !side) return;
  list.after(grip("list", "Breedte van de gesprekkenlijst", 1, () => list.getBoundingClientRect().width));
  // the inspector sits after the chat (flex order): its grip stands between them, dragging left makes it wider
  side.before(grip("side", "Breedte van het projectpaneel", -1, () => side.getBoundingClientRect().width));
})();
