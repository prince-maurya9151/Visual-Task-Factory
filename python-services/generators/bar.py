import random

import matplotlib.pyplot as plt

from .utils import TITLES, build_task, fig_to_png, letters, pick_colors

COUNT = {"easy": 4, "medium": 7, "hard": 12}


def generate(difficulty, seed):
    rnd = random.Random(seed)
    n = COUNT[difficulty]
    labels = letters(n)
    values = rnd.sample(range(10, 100), n)  # unique values
    qtype = rnd.choice(["max", "min", "count_above"])
    threshold = rnd.choice([30, 40, 50, 60, 70]) if qtype == "count_above" else None

    fig, ax = plt.subplots(figsize=(7, 4.5))
    ax.bar(labels, values, color=pick_colors(rnd, n, difficulty))
    ax.set_ylim(0, 100)
    ax.set_title(rnd.choice(TITLES))
    if rnd.random() < 0.5:
        ax.grid(axis="y", alpha=0.3)
    if threshold:
        ax.axhline(threshold, color="red", linestyle="--")
    return build_task("bar", difficulty, seed, qtype, labels, values, threshold, fig_to_png(fig))
