// @ts-nocheck
/* Small helpers for the plain twins (ai-rules bouwblokken). Copy it with consumer/apply.mjs ("ui": { "file": "brooks/brooks-ui.js" }).
   brooksProgress({ size: "small" | "large", label })  the app's ProgressView as an SVG string (class progress-view, CSS in the kit).
   brooksConfirm({ title, message, ok, cancel, danger })  the app's alert as a promise (instead of the browser's confirm()).
   brooksCopy(text, button)  writes the clipboard and turns the button's word into "Gekopieerd ✓" for 1.5 s (the app's useCopy / CopiedWord). */
(function (g) {
  var SPOKES = [0, 1, 2, 3, 4, 5, 6, 7];
  function progress(o) {
    var size = (o && o.size) || "small", label = o && o.label;
    return '<svg viewBox="0 0 24 24" fill="none" class="progress-view progress-view-' + size + '"' + (label ? ' role="status" aria-label="' + label + '"' : ' aria-hidden="true"') + ">" +
      SPOKES.map(function (i) { return '<line x1="12" y1="1.2" x2="12" y2="6.6" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" opacity="' + (0.25 + (0.75 * i) / 7).toFixed(2) + '" transform="rotate(' + i * 45 + ' 12 12)"/>'; }).join("") + "</svg>";
  }
  var COPIED_MS = 1500;
  function copy(text, btn, word) {
    return Promise.resolve().then(function () { return navigator.clipboard.writeText(text); }).then(function () {
      if (btn) {
        var was = btn.dataset.was || btn.textContent;
        btn.dataset.was = was; btn.textContent = ""; var s = document.createElement("span"); s.className = "copy-ok"; s.textContent = (word || "Gekopieerd") + " \u2713"; btn.append(s);
        clearTimeout(btn._t); btn._t = setTimeout(function () { btn.textContent = was; delete btn.dataset.was; }, COPIED_MS);
      }
      return true;
    }, function () { return false; });
  }
  // brooksConfirm({ title, message, ok, cancel, danger }) -> Promise<boolean>: the app's alert instead of the browser's confirm().
  function confirmDialog(o) {
    return new Promise(function (resolve) {
      var shade = document.createElement("div"); shade.className = "alert-shade";
      var box = document.createElement("div"); box.className = "alert"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true");
      var body = document.createElement("div"); body.className = "alert-body";
      var t = document.createElement("div"); t.className = "alert-title"; t.textContent = o.title || o.message; body.append(t);
      if (o.title && o.message) { var m = document.createElement("div"); m.className = "alert-message"; m.textContent = o.message; body.append(m); }
      var acts = document.createElement("div"); acts.className = "alert-actions";
      var no = document.createElement("button"); no.type = "button"; no.textContent = o.cancel || "Annuleer";
      var yes = document.createElement("button"); yes.type = "button"; yes.textContent = o.ok || "OK"; if (o.danger) yes.className = "is-danger";
      acts.append(no, yes); box.append(body, acts); shade.append(box);
      var done = function (v) { document.removeEventListener("keydown", key); shade.remove(); resolve(v); };
      var key = function (e) { if (e.key === "Escape") done(false); };
      no.onclick = function () { done(false); }; yes.onclick = function () { done(true); };
      shade.onclick = function (e) { if (e.target === shade) done(false); }; document.addEventListener("keydown", key);
      document.body.append(shade); no.focus();
    });
  }
  g.brooksProgress = progress; g.brooksCopy = copy; g.brooksConfirm = confirmDialog;
})(typeof globalThis !== "undefined" ? globalThis : this);
