#!/usr/bin/env python3
"""Voorcheck gate: no picture reaches Brooks before a FRESH agent checked it (Brooks 2026-12-10).

Brooks, after a messy unchecked picture was shown to him in the wiring thread: "dat mag nooit meer zo gebeuren
... waarom is er niet in de basis van het bouwen al een poort? ... zorg dat dit onthouden wordt". Until then the
only lock (CI "De 10") sat at the merge; showing a picture had none. This hook is that gate, at SHOWING time.

Wired in .claude/settings.json (committed, so every session, thread and worktree gets it). One script, three modes:

  record  (PostToolUse, Agent|Task)  when a checker agent finishes, every line of its report of the form
                                      VOORCHECK <path or url> <N>/10
          is written to the ledger with the file's sha256. Only a FRESH agent counts: not a fork (it carries the
          builder's conversation) and its prompt must name apple-design and brooks-style-judge.
  show    (PreToolUse, post_message|edit_message)  a message that attaches or links a picture (png, jpg, webp,
          gif, svg, html mockup, pdf, video, an Artifact frame) is refused unless
            1. its text carries "Voorcheck: N/10 · frisse agent · <wat gefixt>" with N >= 9, and
            2. every picture is in the ledger with a score >= 9 for exactly these bytes (a picture changed after
               the check needs a new check).
  record-stop (SubagentStop)  the same, for a checker that runs in the background (the default since 2026-12): its
          report reaches the builder as a message, not as the Agent tool's result, so PostToolUse sees only
          "async_launched". This mode reads the checker's OWN transcript (agent_transcript_path): its first prompt must
          name both skills, its agent_type must not be a fork, and only lines the checker itself wrote (its
          SubagentHandback report and its own text) count, never the prompt the builder gave it.
  protect (PreToolUse, Bash|Write|Edit)  nobody writes the ledger by hand.

Anything unexpected FAILS OPEN (exit 0, no output): a bug here must never block the work. There is no switch to
turn the gate off: Brooks asked for a lock, not a reminder.
"""
import hashlib
import json
import os
import re
import sys
import tempfile
import time

MIN_SCORE = 9
LEDGER_NAME = "voorcheck-ledger.json"
PICTURE = re.compile(r"\.(png|jpe?g|webp|gif|svg|heic|avif|html?|pdf|mp4|mov|webm)$", re.I)
LINKED = re.compile(r"(/mnt/project-files/[^\s)\]\"'<>]+)")
REPORT_LINE = re.compile(r"VOORCHECK\s+(\S+)\s+(\d{1,2})\s*/\s*10", re.I)
MESSAGE_LINE = re.compile(r"Voorcheck:\s*(\d{1,2})\s*/\s*10\s*[·\-|,]\s*frisse agent\s*[·\-|,]\s*\S", re.I)
CHECKER_MUST_NAME = ("apple-design", "brooks-style-judge")


def ledger_path():
    return os.environ.get("VOORCHECK_LEDGER") or os.path.join(tempfile.gettempdir(), LEDGER_NAME)


def load_ledger():
    try:
        with open(ledger_path()) as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def fingerprint(ref):
    """sha256 of a file's bytes; an url (Artifact frame) is its own fingerprint."""
    if re.match(r"https?://", ref):
        return "url:" + ref
    try:
        h = hashlib.sha256()
        with open(ref, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        return "sha256:" + h.hexdigest()
    except Exception:
        return None


def deny(reason):
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": "deny",
                    "permissionDecisionReason": reason,
                }
            }
        )
    )


def pictures_in(tool_input):
    refs = []
    for out in tool_input.get("attached_outputs") or []:
        ref = (out or {}).get("ref", "")
        kind = (out or {}).get("kind", "")
        if kind == "frame" or (kind == "file" and PICTURE.search(ref)):
            refs.append(ref)
    for ref in LINKED.findall(tool_input.get("text") or ""):
        ref = ref.rstrip(".,;:")
        if PICTURE.search(ref):
            refs.append(ref)
    seen = []
    for r in refs:
        if r not in seen:
            seen.append(r)
    return seen


def mode_show(data):
    tool_input = data.get("tool_input") or {}
    refs = pictures_in(tool_input)
    if not refs:
        return
    text = tool_input.get("text") or ""
    line = MESSAGE_LINE.search(text)
    how = (
        " How: let a FRESH agent (Agent tool, a general-purpose agent, never a fork, never yourself) run the skills "
        "apple-design (emil-apple-design + brooks-apple) and brooks-style-judge (style-audit + taste list, bots where "
        "visible), compare with the approved picture, fix what it finds with you until it gives 9 or more, and end "
        "its report with one line per picture: VOORCHECK <path> <N>/10. Then show it with the line "
        "'Voorcheck: N/10 · frisse agent · <wat gefixt>' in the message. Below 9 is not shown."
    )
    if not line:
        deny("Picture for Brooks without a Voorcheck line (Brooks 2026-12-10: 'mag nooit meer zo gebeuren')." + how)
        return
    if int(line.group(1)) < MIN_SCORE:
        deny(f"Voorcheck {line.group(1)}/10 is below {MIN_SCORE}: fix first, then check again with a fresh agent." + how)
        return
    ledger = load_ledger()
    missing = []
    for ref in refs:
        fp = fingerprint(ref)
        entry = ledger.get(fp) if fp else None
        if not entry or int(entry.get("score", 0)) < MIN_SCORE:
            missing.append(ref)
    if missing:
        deny(
            "No fresh-agent Voorcheck of 9+ for these exact pictures (a picture changed after its check needs a new "
            "check): " + ", ".join(missing) + "." + how
        )


def mode_record(data):
    tool_input = data.get("tool_input") or {}
    if (tool_input.get("subagent_type") or "").lower() == "fork":
        return  # a fork carries the builder's conversation: not fresh
    prompt = (tool_input.get("prompt") or "").lower()
    if not all(n in prompt for n in CHECKER_MUST_NAME):
        return
    report = data.get("tool_response")
    report = report if isinstance(report, str) else json.dumps(report, ensure_ascii=False)
    report = report.replace("\\n", "\n")
    write_ledger(REPORT_LINE.findall(report))


def write_ledger(hits):
    if not hits:
        return
    ledger = load_ledger()
    for ref, score in hits:
        ref = ref.strip("`'\".,;:")
        fp = fingerprint(ref)
        if fp:
            ledger[fp] = {"ref": ref, "score": int(score), "at": int(time.time())}
    tmp = ledger_path() + ".tmp"
    with open(tmp, "w") as f:
        json.dump(ledger, f)
    os.replace(tmp, ledger_path())


def checker_transcript(path):
    """(first prompt, text the checker itself wrote) from a subagent transcript."""
    prompt, own = None, []
    with open(path) as f:
        for line in f:
            try:
                entry = json.loads(line)
            except ValueError:
                continue
            msg = entry.get("message") or {}
            content = msg.get("content")
            if msg.get("role") == "user" and prompt is None:
                prompt = content if isinstance(content, str) else " ".join(
                    c.get("text", "") for c in content or [] if isinstance(c, dict) and c.get("type") == "text")
            elif msg.get("role") == "assistant" and isinstance(content, list):
                for c in content:
                    if c.get("type") == "text":
                        own.append(c.get("text") or "")
                    elif c.get("type") == "tool_use" and c.get("name") == "SubagentHandback":
                        own.append(str((c.get("input") or {}).get("message") or ""))
    return prompt or "", "\n".join(own)


def mode_record_stop(data):
    if (data.get("agent_type") or "").lower() in ("fork", "self", ""):
        return  # a fork or a copy carries the builder's conversation: not fresh
    path = data.get("agent_transcript_path") or ""
    if not os.path.isfile(path):
        return
    prompt, own = checker_transcript(path)
    if not all(n in prompt.lower() for n in CHECKER_MUST_NAME):
        return
    write_ledger(REPORT_LINE.findall(own))


def mode_protect(data):
    tool_input = data.get("tool_input") or {}
    blob = " ".join(str(tool_input.get(k, "")) for k in ("command", "file_path"))
    if LEDGER_NAME in blob or "VOORCHECK_LEDGER" in blob:
        deny("The Voorcheck ledger is written only by the gate itself, from a fresh agent's report. Run a fresh checker.")


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    try:
        data = json.load(sys.stdin)
    except Exception:
        return
    try:
        {"show": mode_show, "record": mode_record, "record-stop": mode_record_stop, "protect": mode_protect}.get(mode, lambda d: None)(data)
    except Exception:
        return  # fail open


if __name__ == "__main__":
    main()
