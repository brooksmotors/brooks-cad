#!/usr/bin/env python3
"""python3 scripts/merge-gate.test.py : the commands merge-gate.py must refuse or pass."""
import importlib.util
import os
import sys

spec = importlib.util.spec_from_file_location("gate", os.path.join(os.path.dirname(os.path.abspath(__file__)), "merge-gate.py"))
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

CASES = [
    (True, "gh pr merge 1809 --squash"),
    (True, "gh api -X PUT repos/o/r/pulls/1809/merge -f merge_method=squash"),
    (True, "cd x && gh api repos/o/r/pulls/12/ccr/auto_merge -X PUT"),
    (False, "node scripts/safe-merge.mjs 1809"),
    (False, "node scripts/safe-merge.mjs 1809 --update"),
    (False, "git commit -m 'explain gh pr merge in the docs'"),
    (False, "gh api repos/o/r/pulls/1809 --jq .state"),
    (False, "gh pr view 1809"),
]
bad = [c for c in CASES if bool(gate.judge(c[1])) != c[0]]
for want, cmd in bad:
    print(f"FAIL (want refuse={want}): {cmd}")
if bad:
    sys.exit(1)
print("merge-gate: all good")
