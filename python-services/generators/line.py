import random

import matplotlib.pyplot as plt

from .utils import TITLES, build_task, fig_to_png, letters

COUNT = {"easy": 5, "medium": 8, "hard": 12}


def generate(difficulty, seed):
    rnd = random.Random(seed)
    n = COUNT[difficulty]
    labels = letters(n)
    values = rnd.sample(range(10, 100), n)
    qtype = rnd.choice(["max", "min", "count_above"])
    threshold = rnd.choice([30, 40, 50, 60, 70]) if qtype == "count_above" else None

    fig, ax = plt.subplots(figsize=(7, 4.5))
    ax.plot(labels, values, marker="o", color=rnd.choice(["tab:blue", "tab:green", "tab:purple"]))
    ax.set_ylim(0, 100)
    ax.set_title(rnd.choice(TITLES))
    if rnd.random() < 0.5:
        ax.grid(alpha=0.3)
    if threshold:
        ax.axhline(threshold, color="red", linestyle="--")
    return build_task("line", difficulty, seed, qtype, labels, values, threshold, fig_to_png(fig))
