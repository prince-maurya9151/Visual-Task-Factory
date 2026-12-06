import os
from dotenv import load_dotenv
from google import genai

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

CANDIDATES = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.7-flash",
    "gemini-3.8-flash",
]

for name in CANDIDATES:
    try:
        r = client.models.generate_content(model=name, contents="Reply with the single word: ok")
        print("WORKS  ", name, "->", (r.text or "").strip()[:20])
    except Exception as e:
        print("FAILS  ", name, "->", str(e)[:90])