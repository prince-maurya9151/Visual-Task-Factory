from generators.utils import derive_answer

MIN_GAP = 3  

def validate(task, regenerated):
    """Returns (ok, reason). `regenerated` = same seed generated a second time."""
    p = task["params"]
    labels, values, qtype, th = p["labels"], p["values"], task["qtype"], p["threshold"]

   
    if not task["png"].startswith(b"\x89PNG") or len(task["png"]) < 2000:
        return False, "bad_image"

    
    if len(labels) != len(values) or len(set(labels)) != len(labels):
        return False, "bad_structure"

    
    s = sorted(values)
    if qtype == "max" and s[-1] - s[-2] < MIN_GAP:
        return False, "ambiguous_max"
    if qtype == "min" and s[1] - s[0] < MIN_GAP:
        return False, "ambiguous_min"
    if qtype == "count_above" and any(abs(v - th) < MIN_GAP for v in values):
        return False, "value_near_threshold"

   
    if derive_answer(labels, values, qtype, th) != task["groundTruth"]:
        return False, "answer_mismatch"

    if regenerated["imageSha"] != task["imageSha"] or regenerated["groundTruth"] != task["groundTruth"]:
        return False, "not_repeatable"

    return True, "ok"
