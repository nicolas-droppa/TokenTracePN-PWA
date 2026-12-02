"""
Runs one function from labs/<lab>.py in a separate process.

Reads {"lab", "function", "net"} as JSON from stdin and writes one JSON line to stdout:
    {"ok": true,  "result": ..., "stdout": "..."}
    {"ok": false, "error": {"kind", "message", "line"}, "stdout": "..."}

The student's print() output is captured separately, so it can never break the JSON answer.
"""
import contextlib
import importlib
import io
import json
import os
import sys
import traceback
from pathlib import Path

KIT_DIR = Path(__file__).resolve().parent.parent
# The runner can point to another folder (tests use a temporary one)
LABS_DIR = Path(os.environ.get("TTPN_LABS_DIR", KIT_DIR / "labs")).resolve()
MAX_STDOUT_CHARS = 20_000


def error(kind, message, line=None):
    return {"kind": kind, "message": message, "line": line}


def line_in_lab(tb, lab):
    """Last line of the traceback that is in the student's file."""
    target = (LABS_DIR / f"{lab}.py").resolve()
    line = None
    for frame in traceback.extract_tb(tb):
        if Path(frame.filename).resolve() == target:
            line = frame.lineno
    return line


def run(request):
    lab = request["lab"]
    function_name = request["function"]

    # lab files can import each other: from firing_rule import fire
    sys.path.insert(0, str(LABS_DIR))
    sys.path.insert(0, str(KIT_DIR))
    from ttpn.net import Net

    captured = io.StringIO()
    try:
        with contextlib.redirect_stdout(captured):
            module = importlib.import_module(lab)
    except SyntaxError as exc:
        return {"ok": False, "error": error("syntax", exc.msg, exc.lineno), "stdout": captured.getvalue()}
    except Exception as exc:  # error while importing (code at the top level of the file)
        return {
            "ok": False,
            "error": error("runtime", f"{type(exc).__name__}: {exc}", line_in_lab(exc.__traceback__, lab)),
            "stdout": captured.getvalue(),
        }

    function = getattr(module, function_name, None)
    if not callable(function):
        return {"ok": False, "error": error("missingFunction", function_name), "stdout": captured.getvalue()}

    net = Net.from_json(request["net"])
    try:
        with contextlib.redirect_stdout(captured):
            result = function(net)
    except Exception as exc:
        return {
            "ok": False,
            "error": error("runtime", f"{type(exc).__name__}: {exc}", line_in_lab(exc.__traceback__, lab)),
            "stdout": captured.getvalue(),
        }

    try:
        json.dumps(result)  # tuples become lists, which the app expects
    except (TypeError, ValueError) as exc:
        return {"ok": False, "error": error("notSerializable", str(exc)), "stdout": captured.getvalue()}

    return {"ok": True, "result": result, "stdout": captured.getvalue()}


def main():
    request = json.load(sys.stdin)
    answer = run(request)
    answer["stdout"] = answer["stdout"][:MAX_STDOUT_CHARS]
    sys.stdout.write(json.dumps(answer))


if __name__ == "__main__":
    main()
