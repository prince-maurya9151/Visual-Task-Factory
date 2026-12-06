import base64
import hashlib
import json
import time
from collections import Counter

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, HTTPException  # noqa: E402
from pydantic import BaseModel  # noqa: E402

from evaluator import ask_gemini  # noqa: E402
from generators import GENERATORS  # noqa: E402
from validators import validate  # noqa: E402

app = FastAPI(title="Visual Task Factory - Python services")
DIFFS = ["easy", "medium", "hard"]


class GenerateReq(BaseModel):
    count: int = 30


class EvalReq(BaseModel):
    image_b64: str
    question: str
    qtype: str


def fingerprint(t):
    p = t["params"]
    raw = json.dumps([t["type"], t["qtype"], p["values"], p["threshold"]])
    return hashlib.sha1(raw.encode()).hexdigest()


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/generate")
def generate(req: GenerateReq):
    types_ = list(GENERATORS)
    base = int(time.time())
    tasks, seen = [], set()
    rejected, duplicates, reasons = 0, 0, Counter()
    attempts = 0

    while len(tasks) < req.count and attempts < req.count * 4:
        ctype = types_[attempts % 3]
        diff = DIFFS[(attempts // 3) % 3]
        seed = f"{base}-{attempts}"
        attempts += 1

        task = GENERATORS[ctype](diff, seed)
        again = GENERATORS[ctype](diff, seed)  # repeatability check
        ok, reason = validate(task, again)
        if not ok:
            rejected += 1
            reasons[reason] += 1
            continue

        fp = fingerprint(task)
        if fp in seen:
            duplicates += 1
            continue
        seen.add(fp)

        task["fingerprint"] = fp
        task["image_b64"] = base64.b64encode(task.pop("png")).decode()
        task["verified"] = True
        tasks.append(task)

    return {
        "tasks": tasks,
        "stats": {
            "requested": req.count,
            "generated": len(tasks),
            "rejected": rejected,
            "duplicates": duplicates,
            "rejectReasons": dict(reasons),
        },
    }


@app.post("/evaluate")
def evaluate(req: EvalReq):
    try:
        out = ask_gemini(base64.b64decode(req.image_b64), req.question, req.qtype)
        return out
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
