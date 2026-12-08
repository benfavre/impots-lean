#!/usr/bin/env python3
"""
Local HTTP server for the ImpotsLean Interactive Explorer & Live PLF Bill Linter.
Serves web/index.html and exposes JSON API endpoints backed by build/*.json and lint_plf.py.

Usage:
  python3 scripts/serve_explorer.py --port 8765
"""

import argparse
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path("/home/pc1/dev/impots-lean")
BUILD_DIR = BASE_DIR / "build"
WEB_DIR = BASE_DIR / "web"
sys.path.insert(0, str(BASE_DIR / "scripts"))

from lint_plf import lint_draft_text, lint_repeals  # noqa: E402


class State:
    def __init__(self):
        self.meta = json.loads((BUILD_DIR / "corpus_meta.json").read_text(encoding="utf-8"))
        self.summary = json.loads((BUILD_DIR / "refs_summary.json").read_text(encoding="utf-8"))
        self.traced = json.loads((BUILD_DIR / "traced_defects.json").read_text(encoding="utf-8"))
        self.deep = json.loads((BUILD_DIR / "deep_audit.json").read_text(encoding="utf-8"))
        bofip_path = BUILD_DIR / "bofip_audit.json"
        self.bofip = json.loads(bofip_path.read_text(encoding="utf-8")) if bofip_path.exists() else {}
        bofip_full_path = BUILD_DIR / "bofip_full_audit.json"
        self.bofip_full = json.loads(bofip_full_path.read_text(encoding="utf-8")) if bofip_full_path.exists() else {}
        live_plf_path = BUILD_DIR / "live_plf_audit.json"
        self.live_plf = json.loads(live_plf_path.read_text(encoding="utf-8")) if live_plf_path.exists() else {}
        fuzz_path = BUILD_DIR / "fuzz_report.json"
        self.fuzz = json.loads(fuzz_path.read_text(encoding="utf-8")) if fuzz_path.exists() else {}
        self.refs = self.summary["resolved"] + self.summary["unresolved_active"]

        # Build unified payload for fast frontend rendering
        self.dashboard_payload = {
            "stats": self.summary["stats"],
            "traced_counts": self.traced["counts"],
            "deep_counts": self.deep["counts"],
            "top_hubs": self.deep["top_hub_articles"],
            "unicode_typos": self.traced["unicode_typos"],
            "dangling_repealed": [
                d for d in self.traced["verified_dangling"]
            ],
            "dead_subdivisions": self.deep["dead_subdivision_refs"],
            "wrong_prefixes": self.deep["wrong_prefixes"],
            "missing_hyphens": self.deep["missing_hyphens"],
            "target_abroge": self.traced["target_abroge"],
            "top_cliffs": self.traced["top_cliff_targets"],
            "bofip": self.bofip,
            "bofip_full_summary": {
                "corpus_summary": self.bofip_full.get("corpus_summary", {}),
                "headline_counts": self.bofip_full.get("headline_counts", {}),
                "repealed_by_code": self.bofip_full.get("repealed_by_code", {}),
                "top_25_repealed_cgi": self.bofip_full.get("top_50_repealed_cgi_articles", [])[:25],
                "turkish_dotted_i_typos": self.bofip_full.get("turkish_dotted_i_typos", []),
            },
            "live_plf": {
                "source": self.live_plf.get("source", {}),
                "amendments_scanned": self.live_plf.get("amendments_scanned", 0),
                "tax_code_amendments_analyzed": self.live_plf.get("tax_code_amendments_analyzed", 0),
                "counts": self.live_plf.get("counts", {}),
                "top_findings": self.live_plf.get("top_findings", [])[:30],
            },
            "fuzz_summary": {
                "meta": self.fuzz.get("meta", {}),
                "summary": self.fuzz.get("summary", {}),
                "by_model": self.fuzz.get("by_model", {}),
            },
        }


def make_handler(state: State):
    class Handler(BaseHTTPRequestHandler):
        def _send_json(self, obj, code=200):
            data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def _send_html(self, html_bytes: bytes, code=200):
            self.send_response(code)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html_bytes)))
            self.end_headers()
            self.wfile.write(html_bytes)

        def do_GET(self):
            parsed = urlparse(self.path)
            if parsed.path in ("/", "/index.html"):
                self._send_html((WEB_DIR / "index.html").read_bytes())
            elif parsed.path == "/api/data":
                self._send_json(state.dashboard_payload)
            elif parsed.path == "/api/health":
                self._send_json({"ok": True, "articles": len(state.meta), "refs": len(state.refs)})
            else:
                self._send_json({"error": "not found"}, 404)

        def do_POST(self):
            parsed = urlparse(self.path)
            if parsed.path == "/api/lint":
                length = int(self.headers.get("Content-Length", 0))
                raw = self.rfile.read(length).decode("utf-8", errors="replace")
                try:
                    body = json.loads(raw) if raw else {}
                except json.JSONDecodeError:
                    self._send_json({"error": "invalid JSON"}, 400)
                    return
                repeals = [x.strip() for x in body.get("repeals", []) if x.strip()]
                draft_text = body.get("draft_text", "") or ""
                findings = []
                if repeals:
                    findings.extend(lint_repeals(state.meta, state.refs, repeals))
                if draft_text.strip():
                    findings.extend(lint_draft_text(state.meta, draft_text))
                self._send_json({
                    "findings": findings,
                    "error_count": sum(1 for f in findings if f["severity"] == "ERROR"),
                    "warning_count": sum(1 for f in findings if f["severity"] == "WARNING"),
                })
            else:
                self._send_json({"error": "not found"}, 404)

        def log_message(self, fmt, *args):
            pass  # quiet logs

    return Handler


def main():
    parser = argparse.ArgumentParser(description="Serve ImpotsLean Interactive Explorer")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    state = State()
    server = ThreadingHTTPServer((args.host, args.port), make_handler(state))
    print(f"ImpotsLean Explorer running at http://{args.host}:{args.port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
