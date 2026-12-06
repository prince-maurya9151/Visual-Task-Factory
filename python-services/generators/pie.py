import random

import matplotlib.pyplot as plt

from .utils import build_task, fig_to_png, letters, pick_colors

COUNT = {"easy": 4, "medium": 6, "hard": 9}


def generate(difficulty, seed):
    rnd = random.Random(seed)
    n = COUNT[difficulty]
    labels = letters(n)
    values = rnd.sample(range(5, 60), n)
    qtype = rnd.choice(["max", "min"])

    fig, ax = plt.subplots(figsize=(6, 5))
    ax.pie(
        values,
        labels=labels,
        colors=pick_colors(rnd, n, difficulty),
        startangle=rnd.randint(0, 359),
        textprops={"fontsize": 14},
        wedgeprops={"edgecolor": "white"},
    )
    return build_task("pie", difficulty, seed, qtype, labels, values, None, fig_to_png(fig))
