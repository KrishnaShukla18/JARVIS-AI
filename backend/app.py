"""
J.A.R.V.I.S FastAPI Backend for Safe Windows Desktop Control.

Run locally with:
    python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000 --reload
"""

from __future__ import annotations

import logging
import platform
import webbrowser
from typing import Any, Dict, Optional
from urllib.parse import quote_plus

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from backend.launcher import APP_ALLOWLIST, launch_app, list_allowlisted_apps

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("jarvis.api")

app = FastAPI(
    title="J.A.R.V.I.S Desktop Control API",
    version="1.0.0",
    description="Safe, allowlist-based Windows app launcher with browser fallback.",
)

# Restrict CORS strictly to local frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:8000",
        "http://localhost:8000",
        "null",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


class CommandRequest(BaseModel):
    intent: str = Field(..., min_length=1, max_length=64)
    command: str = Field(default="", max_length=240)
    args: Dict[str, Any] = Field(default_factory=dict)
    lang: str = Field(default="en-IN", max_length=16)


def _normalize_app_key(intent: str, args: Dict[str, Any]) -> Optional[str]:
    """Map an allowlisted intent/arg strictly onto an APP_ALLOWLIST key."""
    candidate = str(args.get("app", "")).strip().lower()
    if candidate in APP_ALLOWLIST:
        return candidate

    if intent.startswith("open_"):
        from_intent = intent[len("open_") :].strip().lower()
        if from_intent in APP_ALLOWLIST:
            return from_intent

    return None


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    return {
        "ok": True,
        "service": "J.A.R.V.I.S Desktop Control API",
        "platform": platform.system(),
        "allowlisted_apps": list(APP_ALLOWLIST.keys()),
    }


@app.get("/api/apps")
def get_apps() -> Dict[str, Any]:
    return {
        "ok": True,
        "platform": platform.system(),
        "apps": list_allowlisted_apps(),
    }


@app.post("/api/command")
def handle_command(payload: CommandRequest) -> JSONResponse:
    logger.info(
        "Command received: intent=%s args=%s lang=%s",
        payload.intent,
        payload.args,
        payload.lang,
    )

    lang = "hi-IN" if payload.lang == "hi-IN" else "en-IN"
    is_hindi = lang == "hi-IN"

    # Safe allowlisted web search handler (opens NEW tab in default browser, immune to popup blockers!)
    if payload.intent in ("search_google", "search_youtube", "universal_search"):
        query = str(payload.args.get("query", "")).strip()
        if not query or len(query) > 240:
            msg = (
                "खोजने के लिए कृपया एक मान्य प्रश्न दें, सर।"
                if is_hindi
                else "Please provide a valid search query, Sir."
            )
            return JSONResponse(
                status_code=400,
                content={"ok": False, "launch_mode": "failed", "message": msg},
            )

        encoded = quote_plus(query)
        if payload.intent == "search_youtube":
            search_url = f"https://www.youtube.com/results?search_query={encoded}"
            target_name = "YouTube"
        else:
            search_url = f"https://www.google.com/search?q={encoded}"
            target_name = "Google"

        try:
            opened = webbrowser.open(search_url, new=2, autoraise=True)
        except Exception as exc:
            logger.exception("Failed opening %s search URL", target_name)
            return JSONResponse(
                status_code=500,
                content={
                    "ok": False,
                    "launch_mode": "failed",
                    "url": search_url,
                    "message": (
                        f"{target_name} सर्च टैब नहीं खोला जा सका ({exc}), सर।"
                        if is_hindi
                        else f"Failed to open {target_name} search tab ({exc}), Sir."
                    ),
                },
            )

        if not opened:
            return JSONResponse(
                status_code=500,
                content={
                    "ok": False,
                    "launch_mode": "failed",
                    "url": search_url,
                    "message": (
                        f"डिफ़ॉल्ट ब्राउज़र ने {target_name} सर्च टैब नहीं खोला, सर। कृपया नीचे दिए बटन से खोलें।"
                        if is_hindi
                        else f"The default browser could not open the {target_name} search tab, Sir. Please click the button below."
                    ),
                },
            )

        msg = (
            f'आपके लिए {target_name} पर "{query}" खोज रहा हूँ, सर।'
            if is_hindi
            else f'Searching {target_name} for "{query}" in a new tab, Sir.'
        )
        return JSONResponse(
            status_code=200,
            content={
                "ok": True,
                "launch_mode": "browser_tab",
                "url": search_url,
                "query": query,
                "message": msg,
            },
        )

    app_key = _normalize_app_key(payload.intent, payload.args)

    if app_key is None:
        msg = (
            f'क्षमा करें सर, "{payload.intent}" कमांड बैकएंड में अनुमत या समर्थित नहीं है।'
            if lang == "hi-IN"
            else f'Sorry Sir, intent "{payload.intent}" is not supported or allowed by the desktop backend.'
        )
        return JSONResponse(
            status_code=400,
            content={
                "ok": False,
                "launch_mode": "unsupported",
                "message": msg,
            },
        )

    result = launch_app(app_key, lang=lang)
    status_code = 200 if result["ok"] else (404 if result.get("launch_mode") == "unsupported" else 500)
    return JSONResponse(status_code=status_code, content=result)
