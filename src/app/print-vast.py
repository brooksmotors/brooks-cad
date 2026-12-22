"""The print with the fixed settings of a project. Runs the shared prepare_print.py (never a second copy of it) and only
replaces its choice of walls and infill by the numbers saved in the app.
argv: <folder of prepare_print.py> <walls or -> <infill % or -> <the normal arguments of prepare_print.py>"""
import re, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, sys.argv[1])
walls, infill = sys.argv[2], sys.argv[3]
sys.argv = ["prepare_print.py"] + sys.argv[4:]
import prepare_print as pp  # noqa: E402

fixed = {}
if walls != "-":
    fixed["wall_loops"] = str(int(walls))
if infill != "-":
    fixed["sparse_infill_density"] = "%d%%" % int(infill)
plan, reslice = pp.plan_settings, pp.apply_and_reslice


def plan_fixed(mat, typ, zicht):
    changes, nozzle, why = plan(mat, typ, zicht)
    changes.update(fixed)
    return changes, nozzle, why + ["%s = %s (vaste instelling uit de app)" % kv for kv in fixed.items()]


def reslice_fixed(src, changes, nozzle, dest):
    """A 3MF can carry walls and infill per part, and those beat the print's own settings: take them out of the working copy."""
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / Path(src).name
        with zipfile.ZipFile(src) as zi, zipfile.ZipFile(copy, "w") as zo:
            for i in zi.infolist():
                d = zi.read(i)
                if i.filename == "Metadata/model_settings.config":
                    for key in fixed:
                        d = re.sub(rb'\s*<metadata key="%s" value="[^"]*"/>' % key.encode(), b"", d)
                zo.writestr(i, d, compress_type=i.compress_type)
        return reslice(copy, changes, nozzle, dest)


pp.plan_settings, pp.apply_and_reslice = plan_fixed, reslice_fixed
pp.main()
