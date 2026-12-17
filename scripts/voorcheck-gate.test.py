#!/usr/bin/env python3
"""Tests for scripts/voorcheck-gate.py (the gate that refuses an unchecked picture for Brooks). Run in CI."""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
GATE = os.path.join(HERE, "voorcheck-gate.py")
tmp = tempfile.mkdtemp()
env = dict(os.environ, VOORCHECK_LEDGER=os.path.join(tmp, "ledger.json"))
pic = os.path.join(tmp, "v1.png")
open(pic, "wb").write(b"picture one")
fails = 0


def run(mode, data):
    p = subprocess.run([sys.executable, GATE, mode], input=json.dumps(data), capture_output=True, text=True, env=env)
    return p.stdout.strip()


def denied(out):
    return '"deny"' in out


def check(name, ok):
    global fails
    print(("ok   " if ok else "FAIL ") + name)
    fails += 0 if ok else 1


def show(text, refs=(pic,), kind="file"):
    return run("show", {"tool_input": {"text": text, "attached_outputs": [{"kind": kind, "ref": r} for r in refs]}})


def checker(report, prompt="Run apple-design and brooks-style-judge on this picture", sub="general-purpose"):
    run("record", {"tool_input": {"prompt": prompt, "subagent_type": sub}, "tool_response": {"content": [{"type": "text", "text": report}]}})


LINE = "Voorcheck: 9/10 · frisse agent · rijen rechtgezet"
check("plain text message passes", not denied(run("show", {"tool_input": {"text": "Klaar, PR is live."}})))
check("non-picture attachment passes", not denied(show("hier", refs=[os.path.join(tmp, "plan.md")])))
check("picture without Voorcheck line is refused", denied(show("Kijk eens")))
check("picture with line but no checker run is refused", denied(show(LINE)))
checker(f"VOORCHECK {pic} 9/10", sub="fork")
check("a fork does not count as fresh", denied(show(LINE)))
checker(f"VOORCHECK {pic} 9/10", prompt="look at it")
check("a checker that did not run the skills does not count", denied(show(LINE)))
checker(f"VOORCHECK {pic} 7/10")
check("a 7 from the checker is refused", denied(show(LINE)))
checker(f"Fixed rows.\nVOORCHECK {pic} 9/10")
check("fresh 9 + line passes", not denied(show(LINE)))
check("line saying 8 is refused", denied(show(LINE.replace("9/10", "8/10"))))
check("picture linked in the text needs the check too", denied(run("show", {"tool_input": {"text": "zie /mnt/project-files/x/new.png"}})))
open(pic, "wb").write(b"picture one, changed after the check")
check("a picture changed after its check is refused", denied(show(LINE)))
check("an Artifact frame needs a check", denied(show(LINE, refs=["https://claude.ai/x"], kind="frame")))
# A checker in the background (2026-12): its report arrives as a message; SubagentStop reads its own transcript.
pic2 = os.path.join(tmp, "v2.png")
open(pic2, "wb").write(b"picture two")


def bg_checker(own, prompt="Run apple-design and brooks-style-judge on v2", agent_type="general-purpose"):
    t = os.path.join(tmp, "agent.jsonl")
    with open(t, "w") as f:
        f.write(json.dumps({"type": "user", "message": {"role": "user", "content": prompt}}) + "\n")
        f.write(json.dumps({"type": "assistant", "message": {"role": "assistant", "content": [
            {"type": "tool_use", "name": "SubagentHandback", "input": {"message": own}}]}}) + "\n")
    run("record-stop", {"agent_type": agent_type, "agent_transcript_path": t})


bg_checker("looked, fine", prompt=f"Run apple-design and brooks-style-judge. VOORCHECK {pic2} 9/10")
check("a VOORCHECK line in the builder's prompt never counts", denied(show(LINE, refs=[pic2])))
bg_checker(f"VOORCHECK {pic2} 9/10", agent_type="fork")
check("a background fork does not count", denied(show(LINE, refs=[pic2])))
bg_checker(f"VOORCHECK {pic2} 9/10", prompt="look at v2")
check("a background checker without the skills does not count", denied(show(LINE, refs=[pic2])))
bg_checker(f"VOORCHECK {pic2} 8/10")
check("a background 8 is refused", denied(show(LINE, refs=[pic2])))
bg_checker(f"Fixed.\nVOORCHECK {pic2} 9/10")
check("a fresh background checker's 9 passes", not denied(show(LINE, refs=[pic2])))
check("hand-writing the ledger is refused", denied(run("protect", {"tool_input": {"command": "echo {} > /tmp/voorcheck-ledger.json"}})))
check("garbage input fails open", subprocess.run([sys.executable, GATE, "show"], input="nope", capture_output=True, text=True).stdout == "")
sys.exit(1 if fails else 0)
