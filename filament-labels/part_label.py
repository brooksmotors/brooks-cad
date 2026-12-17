#!/usr/bin/env python3
"""Onderdeellabel 57x19 mm voor de Zebra ZD220, zelfde opbouw als het app-label
(QR links naar het onderdeel in de app, rechts naam, nummer, Brooks + schap),
maar als exacte vector-PDF. Printen: zie README (lp ... media=Custom.57x19mm).

  python3 part_label.py --name "Dust cover" --number 21A1496 --url https://app.turbotwins.nl/parts/<id> [--shelf B3]
"""
import argparse, os
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from make_label import fit, qrect  # registreert ook de fonts


def draw_part(path, name, number, url, shelf=None, W=57, H=19, photo=None):
    c = canvas.Canvas(path, pagesize=(W * mm, H * mm))
    c.setTitle(f"{number or name} label")
    m = 1.2 * mm
    w, h = W * mm, H * mm
    qr = h - 2 * m
    qrect(c, url, m, m, qr)
    x = m + qr + 1.2 * mm
    if photo:  # zwart-wit foto 15 mm naast de QR, zoals het app-label
        from PIL import Image, ImageOps
        from reportlab.lib.utils import ImageReader
        im = ImageOps.autocontrast(ImageOps.fit(Image.open(photo).convert("L"), (180, 180)))
        ph = 15 * mm
        c.drawImage(ImageReader(im), x, (h - ph) / 2, ph, ph)
        c.setLineWidth(0.4); c.rect(x, (h - ph) / 2, ph, ph)
        x += ph + 1.2 * mm
    colw = w - x - m
    # naam: max 2 regels, zo groot als past
    words, lines = name.split(), []
    size = 8.0 if photo else 9.0
    while size > 5:
        lines, cur = [], ""
        for wd in words:
            t = (cur + " " + wd).strip()
            if c.stringWidth(t, "Bold", size) <= colw:
                cur = t
            else:
                lines.append(cur); cur = wd
        lines.append(cur)
        if len(lines) <= (3 if photo else 2) and all(c.stringWidth(l, "Bold", size) <= colw for l in lines):
            break
        size -= 0.25
    y = h - m - size
    c.setFont("Bold", size)
    for l in lines:
        c.drawString(x, y, l); y -= size * 1.05
    if number:
        fs = fit(c, number, "Reg", min(8, size + 1.5), colw)
        c.setFont("Reg", fs); c.drawString(x, y + size * 1.05 - fs * 1.15, number)
    c.setFont("Bold", 5.5); c.drawString(x, m + 0.3 * mm, "BROOKS")
    if shelf:
        c.setFont("Reg", 5.5); c.drawRightString(w - m, m + 0.3 * mm, f"Shelf {shelf}")
    c.showPage(); c.save()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True); ap.add_argument("--number"); ap.add_argument("--url", required=True)
    ap.add_argument("--shelf"); ap.add_argument("--photo"); ap.add_argument("--out", default="out"); ap.add_argument("--png", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    pdf = os.path.join(a.out, f"part-{(a.number or a.name).replace(' ', '_')}-57x19.pdf")
    draw_part(pdf, a.name, a.number, a.url, a.shelf, photo=a.photo); print(pdf)
    if a.png:
        import pymupdf
        pymupdf.open(pdf)[0].get_pixmap(dpi=300).save(pdf[:-4] + ".png"); print(pdf[:-4] + ".png")
