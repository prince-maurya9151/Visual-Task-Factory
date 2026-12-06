
import os
import re
import time

from google import genai
from google.genai import types

MODELS = [
    m.strip()
    for m in os.getenv(
        "GEMINI_MODELS", os.getenv("GEMINI_MODEL", "gemini-2.5-flash-lite")
    ).split(",")
    if m.strip()
]

_client = None


def _get_client():
    global _client
    if _client is None:
        key = os.getenv("GEMINI_API_KEY")
        if not key:
            raise RuntimeError("GEMINI_API_KEY not set in python-services/.env")
        _client = genai.Client(api_key=key)
    return _client


def normalize(text, qtype):
    """Gemini ke lambe jawab se sirf letter ya number nikalta hai."""
    text = (text or "").strip().upper()
    if qtype == "count_above":
        m = re.search(r"\d+", text)
        return m.group(0) if m else text
    if len(text) == 1:
        return text
    found = re.findall(r"\b([A-Z])\b", text)
    return found[-1] if found else text[:1]


def _is_daily_quota(msg):
    return "PerDay" in msg or "per day" in msg.lower()


def _is_rate_limit(msg):
    return "429" in msg or "RESOURCE_EXHAUSTED" in msg


def _is_model_missing(msg):
    return "404" in msg or "NOT_FOUND" in msg


def ask_gemini(png_bytes, question, qtype, per_minute_retries=3):
    client = _get_client()
    last_error = None

    for model in MODELS:
        for attempt in range(per_minute_retries):
            try:
                res = client.models.generate_content(
                    model=model,
                    contents=[
                        types.Part.from_bytes(data=png_bytes, mime_type="image/png"),
                        question,
                    ],
                    config=types.GenerateContentConfig(temperature=0),
                )
                raw = res.text or ""
                return {"model": model, "raw": raw, "answer": normalize(raw, qtype)}

            except Exception as e:
                last_error = e
                msg = str(e)

                if _is_model_missing(msg):
                    break 

                if _is_rate_limit(msg):
                    if _is_daily_quota(msg):
                        break 
                    time.sleep(10 * (attempt + 1))  #
                    continue

                raise  

    raise RuntimeError(f"All Gemini models failed. Last error: {last_error}")