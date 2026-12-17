#!/usr/bin/env python3
"""Filamentsticker namaken: zelfde indeling als de leverancierssticker
(links spoelgegevens, midden materiaal + QR, rechts printinstellingen).

Gebruik:
  python3 make_label.py spools/polymaker-pps-gf20.json            # 100x40 mm PDF
  python3 make_label.py spools/x.json --size 62x29 --png           # + PNG voor labelprinter-app
Uitvoer: out/<material>-<WxH>.pdf (en .png op 300 dpi).
"""
import argparse, json, os, sys
import qrcode
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

FONTS = [("Reg", ["/System/Library/Fonts/Supplemental/Arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]),
         ("Bold", ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"])]
for name, paths in FONTS:
    p = next((x for x in paths if os.path.exists(x)), None)
    if not p:
        sys.exit(f"Geen font voor {name}")
    pdfmetrics.registerFont(TTFont(name, p))


def fit(c, text, font, size, maxw):
    while size > 3 and pdfmetrics.stringWidth(text, font, size) > maxw:
        size -= 0.2
    return size


def block(c, x, y, pairs, colw, s, align="left"):
    """Kop (vet) + waarde onder elkaar. y = bovenkant. Geeft nieuwe y terug."""
    for k, v in pairs:
        for txt, font in ((k, "Bold"), (v, "Reg")):
            fs = fit(c, txt, font, s, colw)
            y -= fs * 1.05
            c.setFont(font, fs)
            (c.drawString if align == "left" else c.drawRightString)(x, y, txt)
        y -= s * 0.25
    return y


def draw(path, d, W, H):
    c = canvas.Canvas(path, pagesize=(W * mm, H * mm))
    c.setTitle(f"{d['material']} filamentsticker")
    m = 2.5 * mm
    w, h = W * mm, H * mm
    qr = min(h - 2 * m - 0.30 * h, w * 0.36)       # QR-maat
    s = max(4.5, min(h / mm * 0.17, 9))            # basis-lettergrootte (pt)
    cx = w / 2
    # midden: zwarte balk met materiaalnaam
    bar_h = s * 2.0
    top = h - m
    c.setFillGray(0); c.rect(cx - qr / 2 - 1 * mm, top - bar_h, qr + 2 * mm, bar_h, stroke=0, fill=1)
    c.setFillGray(1)
    fs = fit(c, d["material"], "Reg", s * 1.6, qr)
    c.setFont("Reg", fs); c.drawCentredString(cx, top - bar_h + (bar_h - fs * 0.72) / 2, d["material"])
    c.setFillGray(0)
    # QR (vector, foutcorrectie M)
    qy = top - bar_h - 0.6 * mm - qr
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
    q.add_data(d["qr"]); q.make(fit=True); mtx = q.get_matrix(); n = len(mtx); u = qr / n
    for r, row in enumerate(mtx):          # per rij aaneengesloten stukken = geen haarlijnen
        col = 0
        while col < n:
            if row[col]:
                e = col
                while e < n and row[e]:
                    e += 1
                c.rect(cx - qr / 2 + col * u, qy + qr - (r + 1) * u - 0.15, (e - col) * u, u + 0.15, stroke=0, fill=1)
                col = e
            else:
                col += 1
    # onder QR: bijschrift
    fs = fit(c, d["qr_caption"], "Bold", s, qr + 6 * mm)
    c.setFont("Bold", fs); c.drawCentredString(cx, qy - fs * 0.9, d["qr_caption"])
    if d.get("origin"):
        fs2 = fit(c, d["origin"], "Reg", s * 0.7, qr)
        c.setFont("Reg", fs2); c.drawCentredString(cx, qy - fs * 0.9 - fs2 * 1.15, d["origin"])
    colw = cx - qr / 2 - m - 2 * mm
    left = [("Weight", d["weight"]), ("Color", d["color"]), ("Diameter", d["diameter"]), ("Batch number", d["batch"])]
    right = [("Printing Speed :", d["speed"]), ("Printing Temp :", d["nozzle_temp"]), ("Bed Temp :", d["bed_temp"]), ("SKU", d["sku"])]
    block(c, cx - qr / 2 - 2 * mm, h - m, left, colw, s, align="right")
    block(c, cx + qr / 2 + 2 * mm, h - m, right, colw, s)
    c.showPage(); c.save()


def draw_compact(path, d, W, H):
    """Smalle rol (bv. 57x17 mm): QR links, rechts materiaal + kern-instellingen."""
    c = canvas.Canvas(path, pagesize=(W * mm, H * mm))
    c.setTitle(f"{d['material']} filamentsticker")
    m = 1.2 * mm
    w, h = W * mm, H * mm
    qr = h - 2 * m
    qrect(c, d["qr"], m, m, qr)
    x = m + qr + 1.5 * mm
    colw = w - x - m
    bar = h * 0.30
    c.setFillGray(0); c.rect(x, h - m - bar, colw, bar, stroke=0, fill=1); c.setFillGray(1)
    fs = fit(c, d["material"], "Bold", bar / 1.0 * 0.85, colw - 2 * mm)
    c.setFont("Bold", fs); c.drawString(x + 1 * mm, h - m - bar + (bar - fs * 0.72) / 2, d["material"])
    c.setFillGray(0)
    lines = [
        ("Bold", f"Nozzle {d['nozzle_temp']}  Bed {d['bed_temp']}"),
        ("Reg", f"{d['diameter']} · {d['weight']} · {d['color']}"),
        ("Reg", f"Batch {d['batch']} · SKU {d['sku']}"),
    ]
    room = h - 2 * m - bar
    fs = min(fit(c, t, f, room / len(lines) * 0.95, colw) for f, t in lines)
    y = h - m - bar
    for f, t in lines:
        y -= room / len(lines)
        c.setFont(f, fs); c.drawString(x, y + (room / len(lines) - fs * 0.72) / 2, t)
    c.showPage(); c.save()


def qrect(c, data, x0, y0, size):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
    q.add_data(data); q.make(fit=True); mtx = q.get_matrix(); n = len(mtx); u = size / n
    for r, row in enumerate(mtx):
        col = 0
        while col < n:
            if row[col]:
                e = col
                while e < n and row[e]:
                    e += 1
                c.rect(x0 + col * u, y0 + size - (r + 1) * u - 0.15, (e - col) * u, u + 0.15, stroke=0, fill=1)
                col = e
            else:
                col += 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("spool"); ap.add_argument("--size", default="100x40", help="BxH in mm")
    ap.add_argument("--png", action="store_true"); ap.add_argument("--out", default="out")
    a = ap.parse_args()
    d = json.load(open(a.spool))
    W, H = (float(x) for x in a.size.lower().split("x"))
    os.makedirs(a.out, exist_ok=True)
    pdf = os.path.join(a.out, f"{d['material']}-{a.size}.pdf")
    (draw_compact if H < 25 else draw)(pdf, d, W, H); print(pdf)
    if a.png:
        import pymupdf
        pix = pymupdf.open(pdf)[0].get_pixmap(dpi=300); png = pdf[:-4] + ".png"; pix.save(png); print(png)


if __name__ == "__main__":
    main()
