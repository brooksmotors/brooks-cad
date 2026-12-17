# Filamentstickers

Leverancierssticker van een spoel namaken (zelfde indeling, QR opnieuw als vector).

1. Gegevens per spoel in `spools/<naam>.json` (alleen van de sticker of de TDS-pagina, bron in `_source`).
2. `pip install reportlab qrcode pymupdf`
3. `python3 make_label.py spools/polymaker-pps-gf20.json --size 62x29 --png` (maat = labelrol van de printer, BxH mm).
4. PDF printen op de labelprinter (100 % schaal), of PNG in de printer-app.

Het script controleert niets aan de QR zelf: na een wijziging de PNG decoderen (`cv2.QRCodeDetector`).
