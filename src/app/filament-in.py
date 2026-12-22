"""Which materials are in the printer's AMS now. Reads only, and names a material the same way as prepare_print.py (never a second copy of it).
argv: <folder of prepare_print.py> --filament. Prints one line, APP-FILAMENT {"in": [...], "los": [...]} ("los" = does not go through the AMS);
prints nothing when the printer does not answer. The printer's own answer is never printed."""
import json, signal, sys

sys.path.insert(0, sys.argv[1])
import prepare_print as pp  # noqa: E402


def late(*_):
    raise TimeoutError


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
        print("APP-FILAMENT " + json.dumps({"in": sorted(found), "los": loose}))
except (Exception, SystemExit):
    pass  # not read = not known: the app then blocks nothing
finally:
    if mcp:
        mcp.close()
