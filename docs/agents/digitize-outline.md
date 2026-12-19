# Omtrek uit een foto (pen op gelinieerd papier)

Script: `scripts/digitize_outline.py foto.jpg --out map/ [--mm-per-line 7.78]` (Python: opencv-python-headless, numpy, scipy, scikit-image).
Uitvoer per foto: `.json` (maten + onzekerheid), `.svg` en `.dxf` (1:1 in mm, x langs de horizontale rand, y langs de verticale rand, hoek = 0,0), `-controle.png` (wat het script zag).

Hoe het rekent (niets verzonnen):
- Papierlijnen (blauw, gelijke afstand) = raster in X: lens/perspectief valt weg. Ontbrekende lijnen worden uit het regelmatige patroon aangevuld.
- Rolmaat (5-mm-streepjes) geeft mm per papierlijn. Brooks' papier: 7,72-7,78 mm uit twee foto's (0,9% verschil). Dezelfde blok = zelfde waarde: geef die mee met `--mm-per-line`.
- Pen: alleen donkerblauw (tint 100-135). Paars potlood en vuil doen niet mee. Middellijn via skeleton = pendikte weg.
- Gaatjes: het getekende rondje is een markering van het midden, geen gatmaat.

Direct langs de rolmaat: `direct_langs_rolmaat` in de JSON = afstand gat-rand gelezen op de mm-streepjes zelf (alleen in de richting van de maat). Streepjesafstand is bij de bak-kant 3-6% kleiner (maat staat schuin/gekruld bij het huis), dus gebruik de streepjes zelf, niet één gemiddelde schaal.

Grenzen (gemeten, 19 dec 2026):
- Schaal: +-1% (twee tapes), maar de rolmaat zelf wijkt tot 6% af in streepjesafstand over 14 cm als hij schuin of opgetild ligt. Eén echte schuifmaatwaarde (`--mm-per-line` omrekenen) haalt dat weg.
- Rechte randen: 0,1-0,2 mm rms. Buitenhoek-straal: bereik van twee methodes (dat is de echte onzekerheid, 4-6 mm).
- Hoek tussen randen komt 86-88 graden uit: de getekende rand is licht bol, geen fout in het raster.
- Uiteinden van de pen (krabbels) en foto-afkapping geven geen onderdeelmaat.

Beter fotograferen: recht van boven, rolmaat plat op het papier langs een rand, hele hoek + minstens 10 cm van elke rand in beeld, dikke donkere pen, geen schaduw van de hand.
