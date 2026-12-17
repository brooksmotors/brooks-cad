import json, pathlib, tempfile, zipfile, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from apply_finish import apply, CFG

d = pathlib.Path(tempfile.mkdtemp())
src = d / "part.3mf"
with zipfile.ZipFile(src, "w") as z:
    z.writestr("3D/3dmodel.model", "<model/>")
    z.writestr(CFG, json.dumps({"wall_loops": "2", "fuzzy_skin": "none"}))
before = src.read_bytes()
out = apply(src, "leather")
cfg = json.loads(zipfile.ZipFile(out).read(CFG))
assert cfg["fuzzy_skin"] == "external" and cfg["fuzzy_skin_noise_type"] == "perlin" and cfg["wall_loops"] == "2", cfg
assert zipfile.ZipFile(out).read("3D/3dmodel.model") == b"<model/>"
assert src.read_bytes() == before, "origineel is aangeraakt"
try:
    apply(src, "leather", out=src); raise AssertionError("overschrijven moet falen")
except SystemExit:
    pass
print("apply_finish: ok")
