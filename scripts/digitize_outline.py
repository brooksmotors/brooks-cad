#!/usr/bin/env python3
"""Omtrek van een overgetrokken onderdeel (pen op gelinieerd papier) uit een foto naar mm.

Gebruik:  python3 scripts/digitize_outline.py foto.jpg --out uit/  [--pen-min-area 300]
Nodig:    pip install opencv-python-headless numpy scipy scikit-image

Schaal en vertekening komen uit het beeld zelf, niets wordt verzonnen:
  1. De papierlijnen (blauw, evenwijdig, gelijke afstand) leggen de X-richting vast: elke lijn is
     een kruisje van een raster, dus lens- en perspectiefvertekening in X vallen weg.
  2. De rolmaat (5-mm-streepjes) geeft hoeveel mm de lijnafstand is. De spreiding van de
     streepjesafstand over de maat staat in het rapport als onzekerheid.
  3. De pen (donkerblauw) wordt tot een middellijn teruggebracht (skeleton), dus pendikte valt weg.
Uitvoer: <naam>.json (punten + maten + onzekerheid), <naam>.svg, <naam>.dxf, <naam>-controle.png.
De paarse potloodlijn wordt genegeerd (Brooks: te onnauwkeurig).
"""
import argparse, json, math, os, sys
import cv2
import numpy as np
from scipy.signal import find_peaks
from skimage.morphology import skeletonize


# ---------- hulp ----------
def centroids(profile, peaks, half):
    out = []
    for k in peaks:
        a = max(k - half, 0)
        w = np.clip(profile[a:k + half + 1], 0, None)
        if w.sum() > 0:
            out.append((np.arange(a, a + len(w)) * w).sum() / w.sum())
    return np.array(out)


def runs_of_ticks(pos, lo=30, hi=38.5):
    """langste reeks opeenvolgende streepjes met een afstand die bij 5 mm past"""
    d = np.diff(pos)
    ok = (d > lo) & (d < hi)
    best, s = (0, 0), None
    for i, v in enumerate(list(ok) + [False]):
        if v and s is None:
            s = i
        if not v and s is not None:
            if i - s > best[1] - best[0]:
                best = (s, i)
            s = None
    return pos[best[0]:best[1] + 1]


# ---------- rolmaat ----------
def find_tape(img):
    """Geeft (assen-omgewisseld?, streepjes-posities langs de maat, rij/kolom van de band, rand-info)."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    yel = cv2.inRange(hsv, (22, 90, 170), (45, 255, 255))
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(float)
    best = None
    for transposed in (False, True):
        m = yel.T if transposed else yel
        g = gray.T if transposed else gray
        rows = (m > 0).sum(1)
        if rows.max() < 300:
            continue
        ys = np.where(rows > 0.5 * rows.max())[0]
        y0, y1 = ys.min(), ys.max()
        xs = np.where(m[(y0 + y1) // 2] > 0)[0]
        x0, x1 = xs.min(), xs.max()
        for side in (0, 1):
            for off in range(4, 32):
                y = y0 + off if side == 0 else y1 - off - 2
                band = g[y:y + 3, x0:x1].mean(0)
                band = np.convolve(band, np.ones(3) / 3, "same")
                d = np.convolve(band, np.ones(61) / 61, "same") - band
                if d.max() < 20:
                    continue
                pk, _ = find_peaks(d, height=0.35 * d.max(), distance=20)
                pos = x0 + centroids(d, pk, 3)
                run = runs_of_ticks(pos)
                if len(run) >= 10 and (best is None or len(run) > len(best[1])):
                    best = (transposed, run, y, (y0, y1, x0, x1))
    return best


# ---------- papierlijnen ----------
def paper_lines(img, tape_box_mask):
    """Zoekt de blauwe papierlijnen (bijna verticaal). Geeft lijst (a, b): x = a + b*y."""
    f = img.astype(float)
    blue = f[:, :, 0] - f[:, :, 2]
    h, w = blue.shape
    rows = np.arange(60, h - 60, 30)
    pts = []
    for r in rows:
        p = blue[r - 4:r + 4].mean(0)
        p = p - np.convolve(p, np.ones(31) / 31, "same")
        pk, _ = find_peaks(p, height=5, distance=35)
        for x in centroids(p, pk, 4):
            pts.append((x, r))
    pts = np.array(pts)
    # helling zoeken: pas x - s*y op de lijnen-kam
    best = None
    for s in np.arange(-0.06, 0.0601, 0.002):
        xp = pts[:, 0] - s * pts[:, 1]
        hist, _ = np.histogram(xp, bins=np.arange(xp.min(), xp.max() + 2, 2))
        score = (hist ** 2).sum()
        if best is None or score > best[0]:
            best = (score, s)
    s = best[1]
    xp = pts[:, 0] - s * pts[:, 1]
    # groepeer de kam in lijnen: een gat > 20 px (lijnafstand is ~50) begint een nieuwe lijn
    order = np.argsort(xp)
    gaps = np.diff(xp[order])
    group = np.concatenate([[0], np.cumsum(gaps > 20)])
    idx = np.empty(len(xp), int)
    idx[order] = group
    lines = []
    for i in np.unique(idx):
        sel = idx == i
        if sel.sum() < 8:
            continue
        P = pts[sel]
        b, a = np.polyfit(P[:, 1], P[:, 0], 1)
        for _ in range(3):  # uitschieters (pen, rolmaat) weg
            res = P[:, 0] - (a + b * P[:, 1])
            keep = np.abs(res) < max(1.5, 2.5 * np.median(np.abs(res)) + 0.5)
            if keep.sum() < 6:
                break
            P = P[keep]
            b, a = np.polyfit(P[:, 1], P[:, 0], 1)
        res = P[:, 0] - (a + b * P[:, 1])
        if len(P) >= 8 and np.abs(res).std() < 1.2:
            lines.append((a, b, len(P), float(np.abs(res).std())))
    lines.sort(key=lambda t: t[0] + t[1] * h / 2)
    # ontbrekende lijnen (pen, rolmaat ervoor) aanvullen: regelmatig model door de gevonden lijnen
    xm = np.array([l[0] + l[1] * h / 2 for l in lines])
    pitch0 = float(np.median(np.diff(xm)[np.diff(xm) < 75]))
    k = np.concatenate([[0], np.cumsum(np.round(np.diff(xm) / pitch0).astype(int))])
    while True:
        pa = np.polyfit(k, xm, 2)
        res = xm - np.polyval(pa, k)
        j = int(np.argmax(np.abs(res)))
        if abs(res[j]) < 3 or len(k) <= 10:
            break
        k, xm = np.delete(k, j), np.delete(xm, j)
        lines = lines[:j] + lines[j + 1:]
    pb = np.polyfit(k, [l[1] for l in lines], 1)
    full = []
    for kk in range(k.min(), k.max() + 1):
        xmid = float(np.polyval(pa, kk))
        b = float(np.polyval(pb, kk))
        full.append((xmid - b * h / 2, b, 0, 0.0))
    return full


# ---------- pen ----------
def pen_mask(img, paper_ok):
    """Donkerblauwe pen: tint 100-135 (OpenCV), donker. Paars potlood (tint ~155) en vuil doen niet mee."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    ink = cv2.inRange(hsv, (100, 50, 0), (135, 255, 125)) > 0
    ink &= paper_ok
    ink = cv2.morphologyEx(ink.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    return ink


# ---------- kaart pixel -> mm ----------
class Rectifier:
    """X: uit lijnnummer (raster). Y: langs de lijnrichting met lokale schaal uit de lijnafstand."""

    def __init__(self, lines, mm_per_line, h):
        self.h = h
        self.mm = mm_per_line
        self.lines = lines
        self.slope = float(np.median([l[1] for l in lines]))
        ym = h / 2
        self.xm = np.array([l[0] + l[1] * ym for l in lines])
        # lijnafstand per rij (px) om de Y-schaal te krijgen
        ys = np.linspace(0, h, 40)
        self.pitch_y = ys
        self.pitch_v = np.array([np.median(np.diff([l[0] + l[1] * y for l in lines])) for y in ys])
        # Y in mm: loodrecht op de lijnen (niet langs beeldrijen, de lijnen staan licht scheef).
        # t = afstand langs de lijnrichting; schaal per px = P / lijnafstand(t)
        n = np.hypot(1, self.slope)
        self.t0 = -abs(self.slope) * 3000 / n
        ts = np.linspace(-0.2 * h, 1.4 * h, 120)
        self.t_grid = ts
        pitch_t = np.interp(ts, ys, self.pitch_v) / n   # loodrechte lijnafstand in px
        mmpp = self.mm / pitch_t
        self.ycum = np.concatenate([[0], np.cumsum((mmpp[:-1] + mmpp[1:]) / 2 * np.diff(ts))])
        self.n = n

    def __call__(self, pts):
        pts = np.asarray(pts, float)
        out = np.empty_like(pts)
        for k, (x, y) in enumerate(pts):
            xl = np.array([l[0] + l[1] * y for l in self.lines])
            i = np.searchsorted(xl, x) - 1
            i = int(np.clip(i, 0, len(xl) - 2))
            fr = (x - xl[i]) / (xl[i + 1] - xl[i])
            out[k, 0] = (i + fr) * self.mm
            t = (x * self.slope + y) / self.n
            out[k, 1] = np.interp(t, self.t_grid, self.ycum)
        return out


# ---------- meetkunde ----------
def fit_line(P, tol=0.35, iters=200, rng=np.random.default_rng(1)):
    best = None
    for _ in range(iters):
        a, b = P[rng.choice(len(P), 2, replace=False)]
        d = b - a
        n = np.hypot(*d)
        if n < 1e-6:
            continue
        nrm = np.array([-d[1], d[0]]) / n
        dist = np.abs((P - a) @ nrm)
        cnt = (dist < tol).sum()
        if best is None or cnt > best[0]:
            best = (cnt, a, nrm)
    _, a, nrm = best
    sel = np.abs((P - a) @ nrm) < tol
    Q = P[sel]
    c = Q.mean(0)
    u, s, vt = np.linalg.svd(Q - c)
    d = vt[0]
    nrm = np.array([-d[1], d[0]])
    res = (Q - c) @ nrm
    return c, d, sel, float(res.std())


def fit_circle(P):
    A = np.c_[2 * P[:, 0], 2 * P[:, 1], np.ones(len(P))]
    b = (P ** 2).sum(1)
    cx, cy, c = np.linalg.lstsq(A, b, rcond=None)[0]
    r = math.sqrt(c + cx * cx + cy * cy)
    return np.array([cx, cy]), r


def intersect(c1, d1, c2, d2):
    A = np.array([d1, -d2]).T
    t = np.linalg.solve(A, c2 - c1)
    return c1 + t[0] * d1


# ---------- uitvoer ----------
def write_svg(path, polys, holes, dims, extent):
    x0, y0, x1, y1 = extent
    pad = 10
    w, h = x1 - x0 + 2 * pad, y1 - y0 + 2 * pad
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0 - pad:.2f} {y0 - pad:.2f} {w:.2f} {h:.2f}" width="{w:.1f}mm" height="{h:.1f}mm">',
         '<g fill="none" stroke="#1b2a8c" stroke-width="0.4">']
    for P in polys:
        s.append('<polyline points="' + " ".join(f"{x:.2f},{y:.2f}" for x, y in P) + '"/>')
    for (cx, cy, r) in holes:
        s.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" stroke="#c0392b"/>')
    s.append("</g>")
    s.append('<g font-family="sans-serif" font-size="3" fill="#333">')
    for txt, (x, y) in dims:
        s.append(f'<text x="{x:.1f}" y="{y:.1f}">{txt}</text>')
    s.append("</g></svg>")
    open(path, "w").write("\n".join(s))


def write_dxf(path, polys, holes):
    L = ["0", "SECTION", "2", "ENTITIES"]
    for P in polys:
        L += ["0", "LWPOLYLINE", "8", "OMTREK", "90", str(len(P)), "70", "0"]
        for x, y in P:
            L += ["10", f"{x:.3f}", "20", f"{-y:.3f}"]
    for cx, cy, r in holes:
        L += ["0", "CIRCLE", "8", "GAT", "10", f"{cx:.3f}", "20", f"{-cy:.3f}", "40", f"{r:.3f}"]
    L += ["0", "ENDSEC", "0", "EOF"]
    open(path, "w").write("\n".join(L))


# ---------- hoofdprogramma ----------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("foto")
    ap.add_argument("--out", default="digitize-out")
    ap.add_argument("--mm-per-line", type=float, default=None,
                    help="bekende lijnafstand van het papier in mm; anders uit de rolmaat")
    ap.add_argument("--pen-min-area", type=int, default=300)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    name = os.path.splitext(os.path.basename(a.foto))[0]
    img = cv2.imread(a.foto)
    if img is None:
        sys.exit("foto niet te lezen")
    h, w = img.shape[:2]

    rep = {"foto": os.path.basename(a.foto)}
    tape = find_tape(img)
    lines = paper_lines(img, None)
    if len(lines) < 8:
        sys.exit("te weinig papierlijnen gevonden")
    pitch_px = float(np.median(np.diff([l[0] + l[1] * h / 2 for l in lines])))
    rep["papierlijnen"] = {"aantal": len(lines), "afstand_px": round(pitch_px, 2)}

    if a.mm_per_line:
        mm_line = a.mm_per_line
        rep["schaal_bron"] = "opgegeven lijnafstand"
        rep["schaal_onzekerheid_pct"] = None
    else:
        if tape is None:
            sys.exit("geen rolmaat gevonden; geef --mm-per-line")
        transposed, run, _, box = tape
        d = np.diff(run) / 5.0
        px_per_mm = float(d.mean())
        third = max(len(d) // 3, 1)
        trend = float((d[-third:].mean() - d[:third].mean()) / d.mean() * 100)
        # lijnafstand op de plek van de rolmaat
        y0, y1, x0, x1 = box
        if transposed:
            cy = (run[0] + run[-1]) / 2
        else:
            cy = (y0 + y1) / 2
        loc_pitch = float(np.median(np.diff([l[0] + l[1] * cy for l in lines])))
        # evenwijdig aan de lijnen (maat verticaal): schaal langs Y, loodrecht daarop is de lijnafstand
        mm_line = loc_pitch / px_per_mm
        rep["rolmaat"] = {"streepjes": int(len(run)), "px_per_mm_gemiddeld": round(px_per_mm, 3),
                          "afstand_trend_pct_over_maat": round(trend, 1),
                          "richting": "evenwijdig aan papierlijnen" if transposed else "loodrecht op papierlijnen"}
        rep["schaal_bron"] = "rolmaat (gemiddelde streepjesafstand)"
        rep["schaal_onzekerheid_pct"] = round(max(abs(trend) / 2, 0.5), 1)
    rep["mm_per_papierlijn"] = round(mm_line, 3)

    R = Rectifier(lines, mm_line, h)

    # papier = licht gebied (hull van de grootste lichte vlek); rolmaat en bak vallen er buiten
    gblur = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (0, 0), 6)
    hsv_all = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    yel = cv2.inRange(hsv_all, (18, 70, 120), (45, 255, 255))
    bright = ((gblur > 125) & (yel == 0)).astype(np.uint8)
    nb, lb, sb, _ = cv2.connectedComponentsWithStats(bright)
    big = 1 + int(np.argmax(sb[1:, 4]))
    cnts, _ = cv2.findContours((lb == big).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    hull = cv2.convexHull(max(cnts, key=cv2.contourArea))
    hull_m = np.zeros((h, w), np.uint8)
    cv2.fillConvexPoly(hull_m, hull, 1)
    hull_m = cv2.erode(hull_m, np.ones((41, 41), np.uint8))
    near_tape = cv2.dilate(yel, np.ones((81, 81), np.uint8)) > 0
    paper_ok = (hull_m > 0) & ~near_tape
    ink = pen_mask(img, paper_ok)
    n, lab, st, cen = cv2.connectedComponentsWithStats(ink)

    # hoofdlijn = grootste/langste component; gaatjes = kleine ronde lussen
    comps = sorted(range(1, n), key=lambda i: -st[i, 4])
    main_i = comps[0]
    holes_px = []
    for i in comps[1:]:
        x, y, cw, ch, ar = st[i]
        if 80 < ar < 1500 and 0.6 < cw / ch < 1.6 and 12 < cw < 60:
            holes_px.append((x, y, cw, ch, i))
    sk = skeletonize(lab == main_i)
    ys, xs = np.nonzero(sk)
    pts_px = np.c_[xs, ys].astype(float)
    pts = R(pts_px)

    # randen: twee rechte stukken (verticaal en horizontaal in papiervlak)
    mx = pts[:, 0] - np.median(pts[:, 0])
    vert_mask = np.zeros(len(pts), bool)
    # Verticale rand: punten met kleine Y-spreiding in X (rechte stuk) -> RANSAC op alle punten, dan op de rest
    c1, d1, sel1, sd1 = fit_line(pts)
    rest = pts[~sel1]
    c2, d2, sel2, sd2 = fit_line(rest)
    m1 = sel1.copy()
    m2 = np.zeros(len(pts), bool)
    m2[np.where(~sel1)[0][sel2]] = True
    # bepaal welke de verticale is
    if abs(d1[0]) > abs(d1[1]):
        (ch_, dh, selh, sdh), (cv_, dv, selv, sdv) = (c1, d1, sel1, sd1), (c2, d2, sel2, sd2)
        horiz_pts = pts[sel1]; vert_pts = rest[sel2]; mh, mv = m1, m2
    else:
        (cv_, dv, selv, sdv), (ch_, dh, selh, sdh) = (c1, d1, sel1, sd1), (c2, d2, sel2, sd2)
        vert_pts = pts[sel1]; horiz_pts = rest[sel2]; mv, mh = m1, m2
    corner = intersect(cv_, dv, ch_, dh)
    hdir = dh if (horiz_pts.mean(0) - corner) @ dh > 0 else -dh
    vdir = dv if (vert_pts.mean(0) - corner) @ dv > 0 else -dv
    nh = np.array([-hdir[1], hdir[0]])
    nv = np.array([-vdir[1], vdir[0]])
    angle = math.degrees(math.acos(abs(hdir @ vdir)))
    # boog: punten dicht bij beide randen tussen de rechte stukken
    along_h = (pts - corner) @ hdir
    along_v = (pts - corner) @ vdir
    dist_h = np.abs((pts - corner) @ nh)
    dist_v = np.abs((pts - corner) @ nv)
    # buitenhoek: cirkel met de meeste punten in het hoekvenster (RANSAC), straal 8-60 mm
    win = (along_h < 60) & (along_v < 60) & (along_h > -3) & (along_v > -3) & ~((dist_h < 0.5) & (along_h > 35)) & ~((dist_v < 0.5) & (along_v > 35))
    W = pts[win]
    radius = None
    rng = np.random.default_rng(3)
    best = None
    if len(W) > 30:
        for _ in range(1500):
            tri = W[rng.choice(len(W), 3, replace=False)]
            try:
                cc, r = fit_circle(tri)
            except Exception:
                continue
            if not (8 < r < 60):
                continue
            err = np.abs(np.hypot(*(W - cc).T) - r)
            cnt = int((err < 0.3).sum())
            if best is None or cnt > best[0]:
                best = (cnt, cc, r)
    if best:
        err = np.abs(np.hypot(*(W - best[1]).T) - best[2])
        cc, r = fit_circle(W[err < 0.3])
        rr = []
        for tol in (0.2, 0.3, 0.45):
            e2 = np.abs(np.hypot(*(W - cc).T) - r)
            c2, r2 = fit_circle(W[e2 < tol]); rr.append(r2)
        radius = {"mm": round(float(r), 1), "spreiding_mm": round(float(max(rr) - min(rr)), 1),
                  "punten": int((err < 0.3).sum()),
                  "midden_vanaf_hoek": [round(float((cc - corner) @ hdir), 1), round(float((cc - corner) @ vdir), 1)]}
        arc_c, arc_r = cc, r
        # tweede schatting: afstand van de snijhoek tot de dichtstbijzijnde boogpunt
        near = pts[(along_h > 0) & (along_v > 0) & (along_h < 60) & (along_v < 60)]
        d_b = float(np.hypot(*(near - corner).T).min())
        th_ = math.radians(angle)
        r_b = d_b / (1 / math.sin(th_ / 2) - 1)
        radius["mm_via_hoekafstand"] = round(r_b, 1)
        lo, hi = sorted([float(r), r_b])
        radius["bereik_mm"] = [round(lo, 1), round(hi, 1)]

    holes = []
    for (x, y, cw, ch, i) in holes_px:
        cpx = np.array([[cen[i][0], cen[i][1]]])
        c_mm = R(cpx)[0]
        # pendiameter van de lus: buitenmaat minus 1 pendikte, middellijn gemeten uit het skeleton
        sk_h = skeletonize(lab == i)
        yy, xx = np.nonzero(sk_h)
        P = R(np.c_[xx, yy].astype(float))
        cc, r = fit_circle(P)
        if np.abs(np.hypot(*(P - cc).T) - r).std() > 0.35 * r:
            continue
        holes.append({"midden_mm": [float(cc[0]), float(cc[1])], "diameter_mm": round(2 * r, 1),
                      "afstand_tot_rand_h_mm": round(float(abs((cc - corner) @ nh)), 1),
                      "afstand_tot_rand_v_mm": round(float(abs((cc - corner) @ nv)), 1),
                      "langs_horizontale_rand_vanaf_hoek_mm": round(float((cc - corner) @ hdir), 1),
                      "langs_verticale_rand_vanaf_hoek_mm": round(float((cc - corner) @ vdir), 1)})
    # directe meting langs de rolmaat (zonder papierlijnen): streepje k = 5k mm, lineair tussen streepjes
    if tape is not None and holes_px:
        transposed, run, _, _ = tape
        mm_of = lambda u: float(np.interp(u, run, 5.0 * np.arange(len(run))))   # binnen de maat
        vx = pts_px[mv]; hx = pts_px[mh]
        direct = []
        for (x, y, cw, ch, i), hh in zip(holes_px, holes):
            cx_, cy_ = cen[i]
            if transposed:   # maat loopt langs beeld-y: afstand gat tot horizontale rand
                cf = np.polyfit(hx[:, 0], hx[:, 1], 1)
                ye = np.polyval(cf, cx_)
                direct.append({"afstand_gat_tot_horizontale_rand_mm": round(abs(mm_of(ye) - mm_of(cy_)), 1)})
            else:            # maat loopt langs beeld-x: afstand gat tot verticale rand
                cf = np.polyfit(vx[:, 1], vx[:, 0], 1)
                xe = np.polyval(cf, cy_)
                direct.append({"afstand_gat_tot_verticale_rand_mm": round(abs(mm_of(cx_) - mm_of(xe)), 1)})
        rep["direct_langs_rolmaat"] = direct
    rep.update({
        "rand_horizontaal": {"rechtheid_rms_mm": round(sdh, 2), "punten": int(len(horiz_pts))},
        "rand_verticaal": {"rechtheid_rms_mm": round(sdv, 2), "punten": int(len(vert_pts))},
        "hoek_tussen_randen_graden": round(angle, 1),
        "buitenhoek_radius": radius,
        "gaatjes": holes,
        "pen": "middellijn van de pen (skeleton), pendikte dus gecompenseerd",
    })

    # controle-plaatje
    ov = img.copy()
    ov[sk] = (0, 0, 255)
    for (x, y, cw, ch, i) in holes_px:
        cv2.circle(ov, (int(x + cw / 2), int(y + ch / 2)), 25, (0, 160, 0), 3)
    if tape is not None:
        transposed, run, yb, _ = tape
        for p in run:
            q = (int(yb), int(p)) if transposed else (int(p), int(yb))
            cv2.circle(ov, q, 4, (255, 0, 255), -1)
    for (a_, b_, _, _) in lines:
        cv2.line(ov, (int(a_), 0), (int(a_ + b_ * h), h), (0, 200, 255), 1)
    cv2.imwrite(os.path.join(a.out, name + "-controle.png"), ov)

    # svg/dxf: coordinaten t.o.v. de snijhoek, x langs horizontale rand, y langs verticale rand
    def local(P):
        P = np.asarray(P)
        return np.c_[(P - corner) @ hdir, (P - corner) @ vdir]
    # nette omtrek uit het model: rechte rand + boog + rechte rand (x langs horizontale, y langs verticale rand)
    Lv = float(((vert_pts - corner) @ vdir).max())
    Lh = float(((horiz_pts - corner) @ hdir).max())
    poly_pts = []
    if radius:
        R_m = sum(radius["bereik_mm"]) / 2          # model: boog raakt beide randen, straal = midden van het bereik
        poly_pts.append([0.0, Lv])
        for an in np.linspace(math.pi, 1.5 * math.pi, 40):
            poly_pts.append([R_m + R_m * math.cos(an), R_m + R_m * math.sin(an)])
        poly_pts.append([Lh, 0.0])
    else:
        poly_pts = [[0.0, Lv], [0.0, 0.0], [Lh, 0.0]]
    poly = np.array(poly_pts)
    hs = [(float(local([h_["midden_mm"]])[0][0]), float(local([h_["midden_mm"]])[0][1]), h_["diameter_mm"] / 2) for h_ in holes]
    ext = (-5, -5, max(poly[:, 0].max(), 10) + 5, max(poly[:, 1].max(), 10) + 5)
    dims = [(f"gat {k + 1}: {holes[k]['afstand_tot_rand_v_mm']} mm van de zijrand, {holes[k]['langs_verticale_rand_vanaf_hoek_mm']} mm vanaf de hoek", (30, 50 + 5 * k)) for k in range(len(holes))]
    if radius:
        dims.insert(0, (f"buitenhoek R {radius['bereik_mm'][0]} - {radius['bereik_mm'][1]} mm", (30, 40)))
    write_svg(os.path.join(a.out, name + ".svg"), [poly], hs, dims, ext)
    write_dxf(os.path.join(a.out, name + ".dxf"), [poly], hs)
    rep["omtrek_mm_xy_vanaf_hoek"] = [[round(float(x), 2), round(float(y), 2)] for x, y in poly]
    rep["zichtbare_rand_lengte_mm"] = {"horizontaal": round(Lh, 1), "verticaal": round(Lv, 1),
                                       "let_op": "uiteinden zijn door de foto of het krabbelen afgekapt, geen onderdeelmaat"}
    json.dump(rep, open(os.path.join(a.out, name + ".json"), "w"), indent=1, ensure_ascii=False)
    summ = {k: v for k, v in rep.items() if k != "omtrek_mm_xy_vanaf_hoek"}
    print(json.dumps(summ, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
