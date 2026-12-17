#!/usr/bin/env python3
"""Zet een finish (print-quality/finishes.json) in een KOPIE van een .3mf.

  python3 print-quality/apply_finish.py <in.3mf> <finish> [--out <uit.3mf>]

Het origineel blijft onaangeroerd (AGENTS-lock). Schrijft de keys in Metadata/project_settings.config (JSON).
Let op (bambu-studio.md): de GUI negeert gewijzigde project_settings.config; het betrouwbare pad is
aanpassen -> slicen via CLI/MCP -> het geslicete bestand openen.
"""
import json, sys, zipfile, pathlib

CFG = "Metadata/project_settings.config"

def apply(src, finish, out=None, finishes=None):
    finishes = finishes or json.loads((pathlib.Path(__file__).parent / "finishes.json").read_text())
    if finish not in finishes or finish.startswith("_"):
        raise SystemExit(f"onbekende finish {finish!r}; kies uit {[k for k in finishes if not k.startswith('_')]}")
    src = pathlib.Path(src)
    out = pathlib.Path(out) if out else src.with_name(f"{src.stem}-{finish}{src.suffix}")
    if out.resolve() == src.resolve():
        raise SystemExit("uitvoer mag het origineel niet zijn")
    with zipfile.ZipFile(src) as zin:
        if CFG not in zin.namelist():
            raise SystemExit(f"{CFG} ontbreekt: kale CAD-export. Eerst in Bambu Studio openen en opslaan als project.")
        cfg = json.loads(zin.read(CFG))
        cfg.update(finishes[finish]["keys"])
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = json.dumps(cfg, indent=4).encode() if item.filename == CFG else zin.read(item.filename)
                zout.writestr(item, data)
    return out

if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) < 2:
        raise SystemExit(__doc__)
    print(apply(a[0], a[1], a[a.index("--out") + 1] if "--out" in a else None))
