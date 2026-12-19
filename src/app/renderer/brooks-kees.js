// @ts-nocheck
/* Kees's lamp (plain twin of the app's DrawnKees / KeesListeningMark in (app)/icons.tsx and chat/ui/listening-kees.tsx):
   his glass, three lines under it, eyes and a smile, in Brooks's felt-pen hand (stroke 1.75, colour = currentColor).
   brooksKees({ size: 22, cls: "x" })  returns an SVG string.
   brooksKeesTalk(svgEl, () => level)  moves his three lines with a level 0..1 (the app: the voice; a page without voice:
   1 while he is answering, 0 when quiet). After 1.6 s of quiet he gets the sad mouth. Returns a stop function.
   Paths come from the app's icons.tsx: when that file changes, check-twins fails until this file follows. */
(function (g) {
  var GLASS = "M11.20 3.40L12.00 3.42L12.68 3.44L13.35 3.55L14.00 3.72L14.63 3.98L15.23 4.31L15.78 4.72L16.28 5.19L16.71 5.72L17.07 6.30L17.36 6.92L17.56 7.58L17.68 8.26L17.71 8.95L17.66 9.64L17.52 10.31L17.28 10.97L16.97 11.59L16.59 12.17L16.16 12.72L15.70 13.25L15.28 13.82L14.97 14.45L14.81 15.14L14.46 15.49L13.76 15.50L13.05 15.51L12.35 15.51L11.65 15.52L10.95 15.53L10.24 15.54L9.54 15.55L9.12 15.15L8.95 14.48L8.63 13.88L8.21 13.33L7.73 12.82L7.28 12.27L6.87 11.68L6.53 11.05L6.27 10.38L6.10 9.68L6.02 8.96L6.03 8.23L6.13 7.51L6.33 6.81L6.61 6.13L6.98 5.50L7.43 4.92L7.95 4.40L8.53 3.95L9.16 3.57L9.84 3.28L10.54 3.07L11.27 2.94L12.00 2.90L12.80 2.89";
  var LINES = ["M8.60 17.03L9.40 17.07L10.06 17.05L10.72 17.00L11.38 16.94L12.04 16.91L12.71 16.92L13.37 16.98L14.04 17.08L14.70 17.20L15.49 17.24","M9.01 18.89L9.81 18.94L10.53 19.02L11.27 19.12L12.00 19.21L12.74 19.23L13.47 19.21L14.19 19.20L14.99 19.24","M9.99 21.01L10.79 21.09L11.40 21.16L12.00 21.10L12.60 21.03L13.20 20.96L14.00 20.96"];
  var EYES = "M10.4 8.6h.1M13.6 8.6h.1", SMILE = "M10.5 10.8c.9.7 2.1.7 3 0", SAD = "M10.5 11.4c.9-.7 2.1-.7 3 0";
  function kees(o) {
    var s = (o && o.size) || 22;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" overflow="visible" aria-hidden="true" data-kees' + (o && o.cls ? ' class="' + o.cls + '"' : "") + '>' +
      '<path d="' + GLASS + '"/>' + LINES.map(function (d, i) { return '<path class="kees-line kees-line-' + i + '" d="' + d + '"/>'; }).join("") +
      '<path d="' + EYES + '"/><path class="kees-smile" d="' + SMILE + '"/><path class="kees-sad" opacity="0" d="' + SAD + '"/></svg>';
  }
  function talk(svg, level) {
    var lines = svg.querySelectorAll(".kees-line"), smile = svg.querySelector(".kees-smile"), sad = svg.querySelector(".kees-sad");
    var raf = 0, quietSince = performance.now(), t0 = quietSince, shown = [1, 1, 1];
    function tick(now) {
      var v = level();
      if (v > 0.06) quietSince = now;
      var t = (now - t0) / 1000;
      shown = shown.map(function (was, i) {
        var wobble = 0.8 + 0.2 * Math.sin(t * 15 + i * 1.9);
        var goal = 1 + Math.min(1, v * (1 - 0.16 * i) * wobble * 1.25);
        var next = goal > was ? was + (goal - was) * 0.6 : was + (goal - was) * 0.25;
        return Math.max(1, next);
      });
      shown.forEach(function (s, i) { if (lines[i]) lines[i].setAttribute("transform", "translate(12 0) scale(" + s.toFixed(3) + " 1) translate(-12 0)"); });
      var isSad = now - quietSince > 1600;
      if (smile) smile.style.opacity = isSad ? "0" : "1";
      if (sad) sad.style.opacity = isSad ? "1" : "0";
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return function () { cancelAnimationFrame(raf); };
  }
  g.brooksKees = kees; g.brooksKeesTalk = talk;
})(typeof globalThis !== "undefined" ? globalThis : this);
