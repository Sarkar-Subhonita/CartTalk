"""Lightweight HTTP API server exposing CartTalk sessions, catalog, audit logs, and evals.

Uses Python stdlib ThreadingHTTPServer so no extra backend packages are required.

Run:
    python api_server.py
"""

from __future__ import annotations

import json
import os
import re
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from audit_agent import (
    VALUE_CAP_INR,
    CartTalkSession,
    get_api_keys,
)
from catalog_tools import list_products, search_products
from evals.run_evals import probe_custom_payload, run_eval_suite

ROOT_DIR = Path(__file__).resolve().parent
EVAL_REPORT_PATH = ROOT_DIR / "evals" / "latest_report.json"

_SESSIONS_LOCK = threading.Lock()
_SESSIONS: dict[str, dict] = {}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _create_session_record() -> dict:
    session = CartTalkSession(quiet=True)
    record = {
        "session_id": session.audit.session_id,
        "session": session,
        "lock": threading.Lock(),
        "messages": [],
        "created_at": _now_iso(),
    }
    with _SESSIONS_LOCK:
        _SESSIONS[record["session_id"]] = record
    return record


def _get_session_record(session_id: str) -> dict | None:
    with _SESSIONS_LOCK:
        return _SESSIONS.get(session_id)


def _serialize_session(record: dict) -> dict:
    session: CartTalkSession = record["session"]
    return {
        "session_id": record["session_id"],
        "created_at": record["created_at"],
        "value_cap_inr": session.value_cap_inr,
        "pending_order": dict(session.pending_order) if session.pending_order else None,
        "force_payment_error": session.force_payment_error,
        "messages": record["messages"],
        "audit_entries": session.audit.entries,
    }


def _load_sample_audit_logs() -> list[dict]:
    sample_names = [
        ("happy_path", "Happy Path Purchase", "audit_log_happy_path.json"),
        ("anniversary_flow", "Anniversary Coffee Dripper", "audit_log_e968a389.json"),
        ("out_of_stock", "Out-of-Stock Graceful Fallback", "audit_log_out_of_stock.json"),
    ]
    samples = []
    for key, title, filename in sample_names:
        path = ROOT_DIR / filename
        if path.exists():
            try:
                entries = json.loads(path.read_text(encoding="utf-8"))
                samples.append({
                    "id": key,
                    "title": title,
                    "filename": filename,
                    "entries": entries,
                })
            except Exception:
                continue
    return samples


class CartTalkHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args):
        # Keep server logs concise
        sys_msg = format % args
        print(f"[API] {self.address_string()} - {sys_msg}")

    def _send_json(self, status: int, payload: dict | list):
        body = json.dumps(payload, ensure_ascii=False, default=str).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        if not raw:
            return {}
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        qs = parse_qs(parsed.query)

        if path == "/api/health":
            products = list_products()
            self._send_json(200, {
                "ok": True,
                "value_cap_inr": VALUE_CAP_INR,
                "product_count": len(products),
                "gemini_keys_configured": len(get_api_keys()),
                "razorpay_configured": bool(
                    os.environ.get("RAZORPAY_KEY_ID") and os.environ.get("RAZORPAY_KEY_SECRET")
                ),
            })
            return

        if path == "/api/products":
            query = (qs.get("q") or [""])[0].strip()
            category = (qs.get("category") or [""])[0].strip() or None
            in_stock_only = (qs.get("in_stock") or [""])[0].lower() == "true"

            all_products = list_products()
            categories = sorted({p["category"] for p in all_products})

            if query:
                products = search_products(query, max_results=24)
                if category:
                    products = [p for p in products if p["category"].lower() == category.lower()]
                if in_stock_only:
                    products = [p for p in products if p["stock_qty"] > 0]
            else:
                products = list_products(category=category, in_stock_only=in_stock_only)

            self._send_json(200, {
                "products": products,
                "categories": categories,
                "total": len(products),
            })
            return

        if path == "/api/audit-samples":
            self._send_json(200, {"samples": _load_sample_audit_logs()})
            return

        if path == "/api/evals":
            if EVAL_REPORT_PATH.exists():
                report = json.loads(EVAL_REPORT_PATH.read_text(encoding="utf-8"))
            else:
                report = run_eval_suite(save_report=True)
            self._send_json(200, report)
            return

        match = re.fullmatch(r"/api/sessions/([A-Za-z0-9_-]+)", path)
        if match:
            record = _get_session_record(match.group(1))
            if record is None:
                self._send_json(404, {"error": "Session not found"})
                return
            self._send_json(200, _serialize_session(record))
            return

        self._send_json(404, {"error": f"Not found: {path}"})

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        try:
            body = self._read_json_body()
        except Exception:
            self._send_json(400, {"error": "Invalid JSON request body"})
            return

        if path == "/api/sessions":
            try:
                record = _create_session_record()
            except RuntimeError as e:
                self._send_json(503, {"error": str(e)})
                return
            self._send_json(201, _serialize_session(record))
            return

        if path == "/api/evals/run":
            report = run_eval_suite(save_report=True)
            self._send_json(200, report)
            return

        if path == "/api/evals/probe":
            payload = body.get("payload", "")
            stage = body.get("stage", "standard")
            if not isinstance(payload, str):
                self._send_json(400, {"error": "payload must be a string"})
                return
            result = probe_custom_payload(payload, stage=stage)
            self._send_json(200, result)
            return

        chat_match = re.fullmatch(r"/api/sessions/([A-Za-z0-9_-]+)/chat", path)
        if chat_match:
            record = _get_session_record(chat_match.group(1))
            if record is None:
                self._send_json(404, {"error": "Session not found"})
                return

            message = body.get("message")
            if not isinstance(message, str) or not message.strip():
                self._send_json(400, {"error": "message must be a non-empty string"})
                return

            session: CartTalkSession = record["session"]
            with record["lock"]:
                user_msg_obj = {
                    "id": f"msg-{len(record['messages']) + 1}",
                    "role": "user",
                    "text": message,
                    "timestamp": _now_iso(),
                }
                try:
                    turn = session.send_with_details(message)
                except Exception as e:
                    self._send_json(502, {
                        "error": f"Agent error: {e}",
                        "session_id": record["session_id"],
                    })
                    return

                assistant_msg_obj = {
                    "id": f"msg-{len(record['messages']) + 2}",
                    "role": "assistant",
                    "text": turn["reply"],
                    "timestamp": _now_iso(),
                    "tool_calls": turn["tool_calls"],
                    "payment_result": turn["payment_result"],
                }
                record["messages"].append(user_msg_obj)
                record["messages"].append(assistant_msg_obj)

                self._send_json(200, {
                    "session_id": record["session_id"],
                    "reply": turn["reply"],
                    "pending_order": turn["pending_order"],
                    "force_payment_error": session.force_payment_error,
                    "messages": record["messages"],
                    "audit_entries": session.audit.entries,
                    "new_audit_entries": turn["new_audit_entries"],
                    "tool_calls": turn["tool_calls"],
                    "payment_result": turn["payment_result"],
                })
            return

        debug_match = re.fullmatch(r"/api/sessions/([A-Za-z0-9_-]+)/debug", path)
        if debug_match:
            record = _get_session_record(debug_match.group(1))
            if record is None:
                self._send_json(404, {"error": "Session not found"})
                return

            action = body.get("action")
            session: CartTalkSession = record["session"]
            with record["lock"]:
                if action == "breakpayment":
                    session.force_payment_error = True
                    self._send_json(200, {
                        "force_payment_error": session.force_payment_error,
                        "message": "Next payment attempt will fail with a malformed Razorpay request.",
                    })
                    return
                if action == "clear_breakpayment":
                    session.force_payment_error = False
                    self._send_json(200, {
                        "force_payment_error": session.force_payment_error,
                        "message": "Forced payment error cleared.",
                    })
                    return
                if action == "export":
                    export_path = session.audit.export()
                    self._send_json(200, {
                        "exported_path": export_path,
                        "entries": session.audit.entries,
                    })
                    return

            self._send_json(400, {"error": f"Unknown debug action: {action!r}"})
            return

        self._send_json(404, {"error": f"Not found: {path}"})


def main():
    port = int(os.environ.get("CARTTALK_API_PORT", 8000))
    server = ThreadingHTTPServer(("127.0.0.1", port), CartTalkHandler)
    print(f"CartTalk API server listening on http://127.0.0.1:{port} (value cap ₹{VALUE_CAP_INR})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down CartTalk API server.")
        server.server_close()


if __name__ == "__main__":
    main()
