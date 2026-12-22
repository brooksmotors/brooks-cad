"""The print with the settings chosen in the app. Runs the shared prepare_print.py (never a second copy of it) and only
replaces the choices made in the app; what is not in there stays the script's own choice for that material.
argv: <folder of prepare_print.py> <json: slicer settings, plus "copies"> <the normal arguments of prepare_print.py>"""
import json, re, subprocess, sys, tempfile, zipfile
from pathlib import Path

sys.path.insert(0, sys.argv[1])
fixed = json.loads(sys.argv[2])
copies = int(fixed.pop("copies", 1))
sys.argv = ["prepare_print.py"] + sys.argv[3:]
import prepare_print as pp  # noqa: E402

plan, reslice, real_run = pp.plan_settings, pp.apply_and_reslice, subprocess.run


def plan_fixed(mat, typ, zicht):
    changes, nozzle, why = plan(mat, typ, zicht)
    changes.update(fixed)
    return changes, nozzle, why + ["%s = %s (gekozen in de app)" % kv for kv in fixed.items()]


def parts(f):
    with zipfile.ZipFile(f) as z:
        return len(re.findall(rb"<object ", z.read("Metadata/slice_info.config")))


def plates(f):
    with zipfile.ZipFile(f) as z:
        return len([n for n in z.namelist() if re.fullmatch(r"Metadata/plate_\d+\.gcode", n)])


def missed(f):
    """The choices that are not in the sliced file as asked. Only what the file itself says counts."""
    with zipfile.ZipFile(f) as z:
        g = next(n for n in z.namelist() if re.fullmatch(r"Metadata/plate_\d+\.gcode", n))
        said = dict(re.findall(r"^; (\w+) = (.*?)\s*$", z.read(g).decode(errors="ignore"), re.M))
    def same(a, b):
        b = str(b[0]) if isinstance(b, list) else b  # a filament setting is a list
        try:
            return abs(float(a.rstrip("%")) - float(b.rstrip("%"))) < 1e-6
        except ValueError:
            return a == b
    return [k for k, v in fixed.items() if k not in said or not same(said[k], v)]


def run_arrange(cmd, *a, **k):
    if isinstance(cmd, list) and cmd[0] == pp.STUDIO_BIN and "--slice" in cmd:
        cmd = cmd[:-1] + ["--arrange", "1"] + cmd[-1:]
    return real_run(cmd, *a, **k)


def more_items(model):
    """The 3MF's build list with every part `copies` times. (The command line cannot do it: --repetitions gives no 3MF, --clone-objects takes none.)"""
    items = re.findall(rb"<item\b[^>]*/>", model)
    extra = b"".join(re.sub(rb'\s+p:UUID="[^"]*"', b"", i) for _ in range(copies - 1) for i in items)
    return model.replace(items[-1], items[-1] + extra, 1)


def more_instances(settings):
    """The same copies in the plate's own list, each with its own numbers."""
    rows = re.findall(rb"\s*<model_instance>.*?</model_instance>", settings, re.S)
    top = max([int(n) for r in rows for n in re.findall(rb'key="identify_id" value="(\d+)"', r)] + [0])
    extra = b""
    for c in range(1, copies):
        for r in rows:
            top += 1
            r = re.sub(rb'(key="instance_id" value=")\d+', lambda m: m[1] + b"%d" % c, r)
            extra += re.sub(rb'(key="identify_id" value=")\d+', lambda m: m[1] + b"%d" % top, r)
    return settings.replace(rows[-1], rows[-1] + extra, 1) if rows else settings


def reslice_fixed(src, changes, nozzle, dest):
    """A 3MF can carry settings per part, and those beat the print's own: take them out of the working copy."""
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / Path(src).name
        with zipfile.ZipFile(src) as zi, zipfile.ZipFile(copy, "w") as zo:
            for i in zi.infolist():
                d = zi.read(i)
                if i.filename == "Metadata/model_settings.config":
                    for key in fixed:
                        d = re.sub(rb'\s*<metadata key="%s" value="[^"]*"/>' % key.encode(), b"", d)
                    d = more_instances(d) if copies > 1 else d
                elif i.filename == "3D/3dmodel.model" and copies > 1:
                    d = more_items(d)
                zo.writestr(i, d, compress_type=i.compress_type)
        subprocess.run = run_arrange if copies > 1 else real_run
        try:
            ok, msg = reslice(copy, changes, nozzle, dest)
        finally:
            subprocess.run = real_run
    if not ok:
        return ok, msg
    bad = missed(dest)
    if copies > 1 and (plates(dest) != 1 or parts(dest) != parts(src) * copies):  # what does not fit goes to a second plate
        bad.append("copies")
    if bad:
        Path(dest).unlink()  # a file that is not what was asked may never be printed
        Path(str(dest).replace(".gcode.3mf", ".verbruik.json")).unlink(missing_ok=True)  # nor leave an older print's numbers behind
        return False, "APP-KEUZE NIET GELUKT: " + ",".join(bad)
    print("APP-KEUZES GECONTROLEERD")
    return True, ""


pp.plan_settings, pp.apply_and_reslice = plan_fixed, reslice_fixed
pp.main()
