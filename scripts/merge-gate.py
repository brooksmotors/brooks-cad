#!/usr/bin/env python3
"""Claude Code PreToolUse hook: a session merges a PR only through scripts/safe-merge.mjs (Brooks 2026-12-16).

GitHub Free has no branch protection, so nothing on GitHub stops a merge made while the branch is behind main or
the checks have not run (#1736: opened and merged 5 seconds later, 114 files of live work gone). Wired in
.claude/settings.json (committed, every session). Refuses a hand `gh pr merge` and a `gh api -X PUT .../pulls/N/merge`;
`node scripts/safe-merge.mjs N` passes (it checks main and CI itself). Anything unexpected fails OPEN.
"""
import json
import re
import sys

MERGE = [
    r"\bgh\s+pr\s+merge\b",
    r"\bgh\s+api\b[^|;&\n]*\bpulls/\d+/merge\b",
    r"\bgh\s+api\b[^|;&\n]*\bpulls/\d+/ccr/auto_merge\b",
]
OK = r"scripts/safe-merge\.mjs"
QUOTED = re.compile(r"""('[^']*'|"[^"]*")""")


def judge(cmd: str):
    if re.search(OK, cmd):
        return None
    unquoted = QUOTED.sub(" ", cmd)
    for p in MERGE:
        if re.search(p, unquoted):
            return ("Blocked by scripts/merge-gate.py: merge from a brooks-motors-app clone with "
                    "`node scripts/safe-merge.mjs <PR> --repo brooksmotors/brooks-cad` (it checks main is in and every check is green). "
                    "Never merge right after opening: wait until `check` ran green on the head.")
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
