#!/usr/bin/env python3
"""Maattekening van een gedigitaliseerde hoek naast de v16-maten, 1:1 op A4 liggend.

Gebruik:
  python3 scripts/maattekening_hoek.py hoek.json --kant hoog --out map/ [--naam hoek1]
Invoer: de .json van digitize_outline.py. Kant: hoog of laag (v16-schroefmaten uit bouw_steunbeugel_v16.py).
Uitvoer: <naam>-maattekening.svg (1:1 in mm), .dxf (lagen FOTO, V16, MATEN) en .pdf (print op 100%).
Coordinaten: x langs de horizontale rand, y langs de verticale rand, hoek = 0,0.
v16 (X langs onderrand, Y omhoog) valt hier op (x, y) = (Y, X).
"""
import argparse, json, math, os

# v16 (bouw_steunbeugel_v16.py): schroeven (afstand zijkant, hoogte), R_BUITEN, GAT, RAND_ZIJ
V16 = {
    "hoog": {"schroeven": [(6.0, 177.0), (6.0, 62.0), (134.0, 6.0)]},
    "laag": {"schroeven": [(6.0, 115.0), (72.0, 6.0)]},
}
R_BUITEN = 20.0   # v16: gok
GAT = 4.5         # v16: gok
RAND = 14.5       # v16: gemeten
A4_W, A4_H, M = 297.0, 210.0, 10.0


def arc(cx, cy, r, a0, a1, n=40):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def v16_outline(lx, ly):
    pts = [(0.0, ly)]
    pts += arc(R_BUITEN, R_BUITEN, R_BUITEN, math.pi, 1.5 * math.pi)
    pts.append((lx, 0.0))
    return pts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("json")
    ap.add_argument("--kant", choices=["hoog", "laag"], required=True)
    ap.add_argument("--out", default=".")
    ap.add_argument("--naam", default=None)
    a = ap.parse_args()
    d = json.load(open(a.json))
    naam = a.naam or os.path.splitext(os.path.basename(a.json))[0]
    os.makedirs(a.out, exist_ok=True)

    foto = [tuple(p) for p in d["omtrek_mm_xy_vanaf_hoek"]]
    # gaten uit de foto: (x = afstand tot verticale rand, y = langs verticale rand); rolmaat direct waar die er is
    gaten_foto = []
    direct = d.get("direct_langs_rolmaat") or []
    for k, g in enumerate(d["gaatjes"]):
        x, y = g["afstand_tot_rand_v_mm"], g["langs_verticale_rand_vanaf_hoek_mm"]
        dd = direct[k] if k < len(direct) else {}
        if "afstand_gat_tot_horizontale_rand_mm" in dd:
            y = dd["afstand_gat_tot_horizontale_rand_mm"]
        if "afstand_gat_tot_verticale_rand_mm" in dd:
            x = dd["afstand_gat_tot_verticale_rand_mm"]
        gaten_foto.append((x, y))
    gaten_v16 = [(Y, X) for (X, Y) in V16[a.kant]["schroeven"]]
    lx = max([p[0] for p in gaten_v16] + [60]) + 20
    ly = max([p[1] for p in gaten_v16] + [60]) + 20
    ly = min(ly, A4_H - (M + 38) - 20)
    lx = min(lx, A4_W - 2 * M - 5)

    reg = []   # tekstregels voor de legenda
    reg.append(f"Hoek {a.kant}: blauw = foto (pen-middellijn), rood = v16")
    reg.append(f"Schaal uit rolmaat/papierlijnen, +-3%. Print op 100% (controleer: balk = 100 mm)")
    for (X, Y), (gx, gy) in zip([(g[0], g[1]) for g in gaten_foto], [(0, 0)] * len(gaten_foto)):
        pass
    for k, (x, y) in enumerate(gaten_foto):
        reg.append(f"Gat foto {k + 1}: {x:.1f} mm van de zijrand, {y:.1f} mm vanaf de hoek")
    for k, (x, y) in enumerate(gaten_v16):
        reg.append(f"Gat v16 {k + 1}: {x:.1f} / {y:.1f} mm (gemeten door Tom: 62, 134, 115, 72; rest gok)")
    br = d.get("buitenhoek_radius") or {}
    if br:
        reg.append(f"Buitenhoek: foto R {br['bereik_mm'][0]}-{br['bereik_mm'][1]} mm, v16 R {R_BUITEN:.0f} (gok)")

    v_out = v16_outline(lx, ly)

    # ----- SVG (mm, A4 liggend) -----
    ox, oy = M + 12, M + 38     # hoek op het papier; ruimte links/boven voor maten
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{A4_W}mm" height="{A4_H}mm" viewBox="0 0 {A4_W} {A4_H}">',
         '<rect width="100%" height="100%" fill="#fff"/>',
         f'<g transform="translate({ox} {oy})" fill="none" stroke-linecap="round">']
    pl = lambda P: " ".join(f"{x:.2f},{y:.2f}" for x, y in P)
    # raster elke 10 mm, heel licht
    for t in range(0, int(lx) + 1, 10):
        s.append(f'<line x1="{t}" y1="0" x2="{t}" y2="{ly}" stroke="#e6e6e6" stroke-width="0.15"/>')
    for t in range(0, int(ly) + 1, 10):
        s.append(f'<line x1="0" y1="{t}" x2="{lx}" y2="{t}" stroke="#e6e6e6" stroke-width="0.15"/>')
    s.append(f'<polyline points="{pl(v_out)}" stroke="#c0392b" stroke-width="0.35" stroke-dasharray="2 1.2"/>')
    # randbreedte v16 (14,5 mm gemeten) als lichtrode lijn
    s.append(f'<path d="M{RAND} {ly}V{R_BUITEN + 5}M{R_BUITEN + 5} {RAND}H{lx}" stroke="#e8a09a" stroke-width="0.2" stroke-dasharray="1 1"/>')
    s.append(f'<polyline points="{pl([p for p in foto if p[0] <= lx and p[1] <= ly])}" stroke="#1b2a8c" stroke-width="0.35"/>')
    for (x, y) in gaten_v16:
        s.append(f'<circle cx="{x}" cy="{y}" r="{GAT / 2}" stroke="#c0392b" stroke-width="0.3"/>')
        s.append(f'<path d="M{x - 3} {y}H{x + 3}M{x} {y - 3}V{y + 3}" stroke="#c0392b" stroke-width="0.25"/>')
        s.append(f'<text x="{x + 3.5}" y="{y - 2.5}" font-size="3" fill="#c0392b" stroke="none" font-family="sans-serif">{x:g} / {y:g}</text>')
    for (x, y) in gaten_foto:
        s.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.3" stroke="#1b2a8c" stroke-width="0.3"/>')
        s.append(f'<path d="M{x - 3:.2f} {y:.2f}H{x + 3:.2f}M{x:.2f} {y - 3:.2f}V{y + 3:.2f}" stroke="#1b2a8c" stroke-width="0.25"/>')
        s.append(f'<text x="{x + 3.5:.2f}" y="{y + 5:.2f}" font-size="3" fill="#1b2a8c" stroke="none" font-family="sans-serif">{x:.1f} / {y:.1f}</text>')
    s.append("</g>")
    # schaalbalk 100 mm en legenda
    bx, by = M + 12, A4_H - M - 4
    s.append(f'<path d="M{bx} {by}H{bx + 100}M{bx} {by - 2}V{by + 2}M{bx + 100} {by - 2}V{by + 2}" stroke="#000" stroke-width="0.35" fill="none"/>')
    s.append(f'<text x="{bx + 104}" y="{by + 1}" font-size="3" font-family="sans-serif">100 mm</text>')
    s.append('<g font-size="3" font-family="sans-serif" fill="#222">')
    for k, t in enumerate(reg):
        s.append(f'<text x="{M + 2}" y="{M + 4 + k * 4.2}">{t}</text>')
    s.append("</g></svg>")
    open(os.path.join(a.out, f"{naam}-maattekening.svg"), "w").write("\n".join(s))

    # ----- DXF (y omhoog: spiegelen) -----
    L = ["0", "SECTION", "2", "ENTITIES"]

    def poly(P, layer):
        out = ["0", "LWPOLYLINE", "8", layer, "90", str(len(P)), "70", "0"]
        for x, y in P:
            out += ["10", f"{x:.3f}", "20", f"{-y:.3f}"]
        return out

    def circ(x, y, r, layer):
        return ["0", "CIRCLE", "8", layer, "10", f"{x:.3f}", "20", f"{-y:.3f}", "40", f"{r:.3f}"]

    def txt(x, y, h, t, layer):
        return ["0", "TEXT", "8", layer, "10", f"{x:.3f}", "20", f"{-y:.3f}", "40", f"{h}", "1", t]

    L += poly(v_out, "V16") + poly(foto, "FOTO")
    for (x, y) in gaten_v16:
        L += circ(x, y, GAT / 2, "V16") + txt(x + 3, y - 3, 3, f"{x:g}/{y:g}", "MATEN")
    for (x, y) in gaten_foto:
        L += circ(x, y, 1.3, "FOTO") + txt(x + 3, y + 3, 3, f"{x:.1f}/{y:.1f}", "MATEN")
    for k, t in enumerate(reg):
        L += txt(lx + 10, 5 + k * 5, 3, t, "MATEN")
    L += ["0", "ENDSEC", "0", "EOF"]
    open(os.path.join(a.out, f"{naam}-maattekening.dxf"), "w").write("\n".join(L))
    print(os.path.join(a.out, f"{naam}-maattekening.svg"))


if __name__ == "__main__":
    main()
