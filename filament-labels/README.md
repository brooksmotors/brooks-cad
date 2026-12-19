# Filamentstickers

Leverancierssticker van een spoel namaken (zelfde indeling, QR opnieuw als vector).

1. Gegevens per spoel in `spools/<naam>.json` (alleen van de sticker of de TDS-pagina, bron in `_source`).
2. `pip install reportlab qrcode pymupdf`
3. `python3 make_label.py spools/polymaker-pps-gf20.json --size 62x29 --png` (maat = labelrol van de printer, BxH mm).
4. PDF printen op de labelprinter (100 % schaal), of PNG in de printer-app.

Het script controleert niets aan de QR zelf: na een wijziging de PNG decoderen (`cv2.QRCodeDetector`).

## Printen op de Zebra ZD220 (werkt, Brooks 2026-12-17 "perfect")

Rol 57x19 mm, 203 dpi, direct thermal, USB. Exacte vector-PDF van 57,0 x 19,0 mm, dan:

    lp -d Zebra_Technologies_ZTC_ZD220_203dpi_ZPL -n 1 -o media=Custom.57x19mm -o fit-to-page <bestand>.pdf

Geen browser-printdialoog (die schaalde en printte verkeerd). QR: foutcorrectie M, ~16,6 mm, modules als losse vlakken.
Onderdeellabel: `python3 part_label.py --name "Dust cover" --number 21A1496 --url https://app.turbotwins.nl/parts/<id> --shelf <schap>`.
Mac: Python 3.9 is te oud voor reportlab; venv met uv + Python 3.12.
