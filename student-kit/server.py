"""TokenTracePN lab server: runs your labs/<lab>.py functions for the web app."""
from flask import Flask, jsonify, request
from flask_cors import CORS

from ttpn.runner import BadRequest, run_lab

API_VERSION = 1

APP_ORIGINS = [
    "https://nicolas-droppa.github.io",  # the deployed app (GitHub Pages), without the repo path
    "http://localhost:5173",             # npm run dev
]

app = Flask(__name__)

# allow_private_network: Chrome and Firefox ask before a public site talks to localhost,
# the server has to agree in its answer
CORS(app, origins=APP_ORIGINS, methods=["GET", "POST"], allow_private_network=True)


@app.get("/health")
def health():
    return jsonify(ok=True, version=API_VERSION)


@app.post("/labs/<lab>/run")
def run(lab):
    """Body: {"function": "incidence_matrix", "net": {...}} -> {"ok", "result" | "error", "stdout"}"""
    body = request.get_json(silent=True) or {}
    try:
        return jsonify(run_lab(lab, body.get("function"), body.get("net") or {}))
    except BadRequest as exc:
        return jsonify(ok=False, error={"kind": "badRequest", "message": str(exc), "line": None}), 400


if __name__ == "__main__":
    # 127.0.0.1 only: nobody else on the network can reach it
    app.run(host="127.0.0.1", port=5000)
