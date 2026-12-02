"""Starts the worker in a new process with a time limit, so an endless loop cannot hang the server."""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

KIT_DIR = Path(__file__).resolve().parent.parent
LABS_DIR = KIT_DIR / "labs"
TIMEOUT_SECONDS = 5

# A lab file name: the lab id with underscores (incidence-matrix -> incidence_matrix)
LAB_ID = re.compile(r"^[a-z][a-z0-9_]{0,40}$")
FUNCTION_NAME = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


class BadRequest(ValueError):
    """The request names something the server must not run."""


def run_lab(lab, function, net, labs_dir=LABS_DIR, timeout=TIMEOUT_SECONDS):
    """
    Runs labs/<lab>.py -> <function>(net).
    Only files in the labs folder can run, never code sent in the request.
    """
    if not LAB_ID.match(lab or "") or lab in sys.stdlib_module_names or lab == "ttpn":
        # a lab named like a standard module (os, json...) would shadow it
        raise BadRequest(f"Invalid lab name '{lab}'")
    if not FUNCTION_NAME.match(function or ""):
        raise BadRequest(f"Invalid function name '{function}'")
    if not (labs_dir / f"{lab}.py").is_file():
        return {"ok": False, "error": {"kind": "missingFile", "message": f"labs/{lab}.py", "line": None}, "stdout": ""}

    payload = json.dumps({"lab": lab, "function": function, "net": net})
    try:
        completed = subprocess.run(
            [sys.executable, "-m", "ttpn.worker"],
            input=payload,
            capture_output=True,
            text=True,
            cwd=KIT_DIR,
            env={**os.environ, "TTPN_LABS_DIR": str(labs_dir)},
            timeout=timeout,
        )
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": {"kind": "timeout", "message": f"{timeout} s", "line": None}, "stdout": ""}

    try:
        return json.loads(completed.stdout)
    except json.JSONDecodeError:
        # The worker itself crashed (e.g. the solution called sys.exit or killed the process)
        message = completed.stderr.strip().splitlines()[-1] if completed.stderr.strip() else "The run ended unexpectedly"
        return {"ok": False, "error": {"kind": "crash", "message": message, "line": None}, "stdout": ""}
