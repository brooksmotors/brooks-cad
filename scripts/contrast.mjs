// @ts-nocheck
// Can you see it? Measures every visible word, icon, field and button of the page as it is drawn, against what lies behind it.
// Runs inside the page (Playwright evaluate) and is used by scripts/walk-as-brooks.mjs at every stop, light and dark.
// Limits: words 4.5:1 (large 3:1), switched off 3:1, icons 3:1, the edge or fill of a field 3:1 (WCAG 1.4.3 and 1.4.11).
// A button is known by its word or icon; a button that has a fill of its own also has to stand off a little (1.15:1).
export const contrast = () => {
  document.getAnimations().forEach((a) => { try { a.finish(); } catch { a.cancel(); } }); // measure where a fade ends, not half way
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true });
  const memo = new Map();
  const rgba = (c) => { if (!memo.has(c)) { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "transparent"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data; memo.set(c, [r, g, b, a / 255]); } return memo.get(c); };
  const over = (top, under) => under.map((u, i) => top[i] * top[3] + u * (1 - top[3])).slice(0, 3);
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const base = matchMedia("(prefers-color-scheme: dark)").matches ? [0, 0, 0] : [255, 255, 255];
  const chain = (e) => { const out = []; for (; e; e = e.parentElement) out.unshift(e); return out; };
  const behind = (e, self) => { let c = base; for (const p of chain(e)) { if (p === e && !self) break; c = over(rgba(getComputedStyle(p).backgroundColor), c); } return c; };
  const fade = (e) => chain(e).reduce((o, p) => o * Number(getComputedStyle(p).opacity), 1);
  const dim = (c, o) => [c[0], c[1], c[2], c[3] * o];
  const seen = (e) => { const r = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true }) && r.width > 1 && r.height > 1; };
  const name = (e) => (e.getAttribute("aria-label") || e.placeholder || e.innerText || e.id || e.className?.toString() || e.tagName).replace(/\s+/g, " ").trim().slice(0, 34);
  const bad = new Map(), miss = (what, e, r, want) => { if (r < want - 0.005) bad.set(`${what} "${name(e)}"`, `${what} "${name(e)}" ${r.toFixed(2)} (moet ${want})`); };
  const off = (e) => !!e.closest(":disabled, [aria-disabled=true]");
  const painted = (e) => getComputedStyle(e).backgroundImage !== "none"; // words on a picture are read by eye
  for (const e of document.querySelectorAll("body *")) {
    if (!seen(e) || e.closest("canvas, [data-swatch]")) continue;
    const s = getComputedStyle(e), field = e.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, select");
    const words = field || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (words && !chain(e).some((p) => painted(p) && !p.matches("select"))) {
      const px = parseFloat(s.fontSize), want = off(e) || px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5, bg = behind(e, true);
      const ink = field && e.placeholder && !e.value ? getComputedStyle(e, "::placeholder").color : s.color;
      miss("tekst", e, ratio(over(dim(rgba(ink), fade(e)), bg), bg), want);
    }
    if (e.matches("svg") && !e.closest(".viewer, .ams, .draw")) { // line icons
      const p = e.querySelector("path, line, circle, rect, polyline") ?? e, q = getComputedStyle(p), c = q.stroke !== "none" ? q.stroke : q.fill, bg = behind(e, true);
      if (c !== "none" && !c.startsWith("url")) miss("icoon", e.closest("button, [aria-label]") ?? e, ratio(over(dim(rgba(c), fade(p)), bg), bg), off(e) ? 2 : 3);
    }
    const shell = field ? e.closest(".chat-bar, .search-pill") ?? e : e.matches("button") ? e : null;
    if (!shell) continue;
    const t = getComputedStyle(shell), out = behind(shell, false), o = fade(shell), fill = rgba(t.backgroundColor), edges = [];
    if (fill[3] > 0.02) edges.push(ratio(over(dim(fill, o), out), out));
    if (parseFloat(t.borderTopWidth) > 0 && t.borderTopStyle !== "none") edges.push(ratio(over(dim(rgba(t.borderTopColor), o), out), out));
    if (parseFloat(t.outlineWidth) > 0 && t.outlineStyle !== "none") edges.push(ratio(over(dim(rgba(t.outlineColor), o), out), out));
    for (const m of t.boxShadow.matchAll(/((?:rgba?|color|oklab|oklch)\([^)]*\)) 0px 0px 0px ([\d.]+)px/g)) if (Number(m[2]) >= 0.5) edges.push(ratio(over(dim(rgba(m[1]), o), out), out));
    if (e.matches(".btn") && fill[3] <= 0.02) miss("rand van knop", e, Math.max(1, ...edges), off(e) ? 1.5 : 3);
    if (field) miss("rand van veld", e, Math.max(1, ...edges), 3);
    else if (fill[3] > 0.02 && !off(e)) miss("vlak van knop", e, Math.max(1, ...edges), 1.15);
  }
  return [...bad.values()];
};
