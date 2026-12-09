#!/usr/bin/env python3
"""Opt-in browser fixture checks; these are never native Paseo screenshots.

Start npm run preview:settings first. Baselines and outputs belong in private scratch.
Requires the agent-browser CLI; no live plugin or host configuration is touched.
"""
import argparse
import json
from pathlib import Path
import subprocess
import uuid

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:4178")
parser.add_argument("--baselines", type=Path, required=True)
parser.add_argument("--artifacts", type=Path, required=True)
parser.add_argument("--update", action="store_true", help="Capture reviewed fixture baselines")
args = parser.parse_args()
args.baselines.mkdir(parents=True, exist_ok=True)
args.artifacts.mkdir(parents=True, exist_ok=True)
session = "curator-visual-" + uuid.uuid4().hex


def require(condition, message="visual regression check failed"):
    if not condition:
        raise AssertionError(message)


def browser(*arguments):
    result = subprocess.run(["agent-browser", "--session", session, "--json", *arguments], check=True, text=True, capture_output=True)
    reply = json.loads(result.stdout)
    require(reply["success"], reply.get("error"))
    return reply["data"]


def evaluate(script):
    return browser("eval", script)["result"]


def ready():
    browser("wait", "--fn", r'!document.querySelector("button[aria-label=\"Refresh providers\"]").disabled')


results = []
try:
    browser("open", args.url)
    for width, height in [(1280, 900), (375, 812)]:
        browser("set", "viewport", str(width), str(height))
        ready()
        require(evaluate(r'Array.from(document.querySelector("select[aria-label=\"Review provider\"]").options, o => o.textContent)') == ["None", "Claude"])
        browser("select", 'select[aria-label="Review provider"]', "claude")
        browser("wait", 'select[aria-label="Review model"]')
        browser("select", 'select[aria-label="Review model"]', "fixture/pinned")
        require(evaluate(r'document.body.textContent.includes("only submit its structured review")'))
        require(evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
        browser("mouse", "move", "0", "0"); browser("eval", "document.activeElement.blur()")
        baseline = args.baselines / f"settings-{width}.png"
        if args.update:
            browser("screenshot", str(baseline))
        require(baseline.exists(), f"Missing baseline: {baseline}")
        for action in ["refresh", "reload"]:
            if action == "refresh":
                browser("click", 'button[aria-label="Refresh providers"]')
            else:
                browser("reload")
            ready()
            browser("wait", 'select[aria-label="Review model"]')
            require(evaluate(r'document.querySelector("select[aria-label=\"Review model\"]").value') == "fixture/pinned")
            browser("mouse", "move", "0", "0"); browser("eval", "document.activeElement.blur()")
            diff = browser("diff", "screenshot", "--baseline", str(baseline), "--output", str(args.artifacts / f"settings-{width}-{action}-diff.png"), "--threshold", "0.1")
            require(diff["match"] and diff["differentPixels"] == 0, diff)
            results.append({"width": width, "action": action, "differentPixels": diff["differentPixels"], "colorDistanceThreshold": 0.1})
    browser("select", 'select[aria-label="Review provider"]', "")
    require(evaluate(r'document.querySelector("select[aria-label=\"Review model\"]") === null'))
    require(evaluate(r'JSON.parse(localStorage.getItem("curator-ui-fixture"))') == {})
finally:
    browser("close")
(args.artifacts / "visual-results.json").write_text(json.dumps(results, indent=2))
print(json.dumps({"fixtureOnly": True, "checks": results, "noneRevocation": True}))
