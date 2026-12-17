#!/usr/bin/env python3
"""Claude Code PreToolUse hook: never delete a CAD/print file outside a work copy folder (AGENTS.md lock "originals").

Originals (Downloads, iCloud, Fusion exports) exist once. Work happens on a copy in ~/projecten/bambu-tests/ or ./work/.
Refuses `rm` / `trash` of .3mf .stl .step .stp .f3d .obj .gcode outside those folders. Anything unexpected fails OPEN.
"""
import json
import re
import sys

EXT = r"\.(3mf|stl|step|stp|f3d|obj|gcode)\b"
DELETE = re.compile(r"(^|[;&|]\s*|\s)(rm|trash|unlink)\s")
SAFE = re.compile(r"(bambu-tests/|(^|[\s/'\"])work/|/tmp/|scratchpad)")


def judge(cmd: str):
    for part in re.split(r"[;&|\n]+", cmd):
        if DELETE.search(" " + part) and re.search(EXT, part, re.I) and not SAFE.search(part):
            return ("Blocked by scripts/guard-cad.py: never delete an original CAD/print file. Work on a copy in "
                    "~/projecten/bambu-tests/ or ./work/ and delete only there.")
    return None


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return
    if payload.get("tool_name") != "Bash":
        return
    why = judge((payload.get("tool_input") or {}).get("command") or "")
    if why:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": why}}))


if __name__ == "__main__":
    main()
