"""Shared helpers for all chart generators."""
import hashlib
import io

import matplotlib

matplotlib.use("Agg")  # no GUI needed
import matplotlib.pyplot as plt

TITLES = ["Sales report", "Survey results", "Monthly stats", "Lab measurements", "Traffic data"]
NOUN = {"bar": "bar", "pie": "slice", "line": "point"}


def letters(n):
    return [chr(65 + i) for i in range(n)]


def pick_colors(rnd, n, difficulty):
    """hard mode = similar shades of one colour (harder to tell apart)."""
    if difficulty == "hard":
        cmap = plt.get_cmap(rnd.choice(["Blues", "Greens", "Purples", "Oranges"]))
        return [cmap(0.45 + 0.25 * rnd.random()) for _ in range(n)]
    palette = list(plt.get_cmap("tab20").colors)
    rnd.shuffle(palette)
    return palette[:n]


def fig_to_png(fig):
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=100, metadata={"Software": None})
    plt.close(fig)
    return buf.getvalue()


def make_question(chart_type, qtype, threshold):
    noun = NOUN[chart_type]
    if qtype == "max":
        return f"Which {noun} has the highest value? Answer with only the label letter."
    if qtype == "min":
        return f"Which {noun} has the lowest value? Answer with only the label letter."
    return f"How many {noun}s have a value greater than {threshold} (red dashed line)? Answer with only a number."


def derive_answer(labels, values, qtype, threshold=None):
    """Computes the ground truth from raw data (NOT from the image)."""
    if qtype == "max":
        return labels[values.index(max(values))]
    if qtype == "min":
        return labels[values.index(min(values))]
    return str(sum(1 for v in values if v > threshold))


def build_task(chart_type, difficulty, seed, qtype, labels, values, threshold, png):
    return {
        "type": chart_type,
        "difficulty": difficulty,
        "qtype": qtype,
        "params": {"seed": seed, "labels": labels, "values": values, "threshold": threshold},
        "question": make_question(chart_type, qtype, threshold),
        "groundTruth": derive_answer(labels, values, qtype, threshold),
        "png": png,
        "imageSha": hashlib.sha1(png).hexdigest(),
    }
