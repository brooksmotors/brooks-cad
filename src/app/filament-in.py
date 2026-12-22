"""Which materials are in the printer's AMS now. Reads only, and names a material the same way as prepare_print.py (never a second copy of it).
argv: <folder of prepare_print.py> --filament. Prints one line, APP-FILAMENT {"in": [...], "los": [...]} ("los" = does not go through the AMS);
plus "nozzles": [{"kant", "type", "maat"}] and "ams": which AMS units feed each side, when the printer says so.
Prints nothing when the printer does not answer. The printer's own answer is never printed."""
import json, signal, sys

sys.path.insert(0, sys.argv[1])
import prepare_print as pp  # noqa: E402


def late(*_):
    raise TimeoutError


def side_info(mcp):
    """The nozzle in each side and the AMS units on it. Main extruder (0) = right, deputy (1) = left; an AMS keeps its kind in bits 0-3
    of "info" and its side in bits 8-11 (Bambu Studio's own reading: DevNozzleSystem.cpp, DevFilaSystem.cpp). Not told = left out."""
    try:
        r = mcp.tool("get_printer_status", {"bambu_model": "h2d"})
        raw = (r if isinstance(r, dict) else json.loads(r)).get("raw") or {}
        side, kind = {0: "rechts", 1: "links"}, {3: "AMS 2 Pro", 4: "AMS HT"}
        info = ((raw.get("device") or {}).get("nozzle") or {}).get("info") or []
        ams = {"rechts": [], "links": []}
        for a in (raw.get("ams") or {}).get("ams") or []:
            bits = int(str(a.get("info")), 16)
            if side.get((bits >> 8) & 0xF):
                ams[side[(bits >> 8) & 0xF]].append(kind.get(bits & 0xF, "AMS"))
        nozzles = [{"kant": side[n["id"]], "type": str(n.get("type")), "maat": float(n.get("diameter"))} for n in info if n.get("id") in side]
        return {**({"nozzles": nozzles} if nozzles else {}), **({"ams": ams} if raw.get("ams") else {})}
    except (TimeoutError, SystemExit):
        raise
    except Exception:
        return {}


signal.signal(signal.SIGALRM, late)
signal.alarm(30)
mcp = None
try:
    mcp = pp.MCP()
    r = mcp.tool("get_printer_filaments", {"bambu_model": "h2d"})
    trays = (r if isinstance(r, dict) else json.loads(r)).get("trays", [])
    if trays:  # no trays at all = not read, the same rule as prepare_print.py
        found = {pp.match_tray_material(t) for t in trays if t.get("loaded")} - {None}
        loose = [k for k, m in pp.MATERIALS.items() if not k.startswith("_") and m.get("no_ams")]
        print("APP-FILAMENT " + json.dumps({"in": sorted(found), "los": loose, **side_info(mcp)}))
except (Exception, SystemExit):
    pass  # not read = not known: the app then blocks nothing
finally:
    if mcp:
        mcp.close()
