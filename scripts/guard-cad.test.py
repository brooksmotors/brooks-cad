#!/usr/bin/env python3
"""python3 scripts/guard-cad.test.py : the commands guard-cad.py must refuse or pass."""
import importlib.util
import os
import sys

spec = importlib.util.spec_from_file_location("gate", os.path.join(os.path.dirname(os.path.abspath(__file__)), "guard-cad.py"))
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

CASES = [
    (True, 'rm ~/Downloads/"innocenti heater block 3d print.3mf"'),
    (True, "cd ~/Downloads && rm -f part.STL"),
    (True, "trash ~/Desktop/bracket.step"),
    (False, "rm ~/projecten/bambu-tests/copy.3mf"),
    (False, "rm -rf work/heater.3mf"),
    (False, "cp ~/Downloads/a.3mf ~/projecten/bambu-tests/a.3mf"),
    (False, "rm notes.txt"),
    (False, "git commit -m 'rm old part.stl from docs'"),
]
bad = [c for c in CASES if bool(gate.judge(c[1])) != c[0]]
for want, cmd in bad:
    print(f"FAIL (want refuse={want}): {cmd}")
if bad:
    sys.exit(1)
print("guard-cad: all good")
