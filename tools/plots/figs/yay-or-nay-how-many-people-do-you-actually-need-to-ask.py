import math
import numpy as np
from style import *
from registry import figure


@figure("img/1-gGGymoE2yZjQR0-5hwswjQ.webp",
        alt="Histogram of 10,000 simulated polls of 500 people with a true approval rate of 60 percent. The sample means are centred on 60 percent and spread from about 52.5 to 67.5 percent.")
def histogram():
    rng = np.random.default_rng(0)
    means = rng.binomial(500, 0.6, 10_000) / 500 * 100
    fig, ax = fig_ax(640, 380)
    ax.hist(means, bins=20, color=C.primary, edgecolor=C.bg, linewidth=1.25, zorder=3)
    ax.axvline(60, color=C.hi, lw=2, zorder=4)
    ax.set_ylim(0, ax.get_ylim()[1] * 1.12)
    ax.annotate("true rate 60%", (60, ax.get_ylim()[1] * 0.97), (8, 0), textcoords="offset points", color=C.ink, fontsize=13, va="top")
    ax.set_xticks(np.arange(52.5, 67.6, 2.5)); ax.set_xticklabels([f"{v:g}%" for v in np.arange(52.5, 67.6, 2.5)])
    ax.set_xlabel("Sample mean (%)"); ax.set_ylabel("Frequency")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-VwgZzEFwq4fjFlTnuBg5zg.webp",
        alt="Table of minimum sample sizes from Hoeffding's inequality. Margin of error from 1 to 5 percent in rows, confidence parameter delta from 1 to 20 percent in columns. The largest value is 26,492 (1 percent, 1 percent), the smallest 461; the case 1 percent and 5 percent gives 18,445.")
def hoeffding():
    eps = [0.01, 0.02, 0.03, 0.04, 0.05]; dl = [0.01, 0.05, 0.10, 0.15, 0.20]
    n = np.array([[math.ceil(math.log(2 / d) / (2 * e ** 2)) for d in dl] for e in eps])
    fig, ax = fig_ax(640, 360)
    ax.pcolormesh(np.log(n), cmap=seq_cmap, edgecolors=C.bg, linewidth=3, vmin=np.log(n).min() - 0.6, vmax=np.log(n).max() + 0.2)
    for i in range(5):
        for j in range(5):
            dark = np.log(n[i, j]) > np.log(n).min() + 0.55 * (np.log(n).max() - np.log(n).min())
            ax.text(j + 0.5, i + 0.5, f"{n[i, j]:,}".replace(",", " "), ha="center", va="center", fontsize=14,
                    color=C.bg if dark else C.ink, fontweight="700" if (i, j) == (0, 1) else "400")
    ax.add_patch(__import__("matplotlib").patches.Rectangle((1, 0), 1, 1, fill=False, ec=C.hi, lw=3, zorder=5))
    ax.set_xticks(np.arange(5) + 0.5); ax.set_xticklabels([f"{int(d * 100)}%" for d in dl])
    ax.set_yticks(np.arange(5) + 0.5); ax.set_yticklabels([f"{int(e * 100)}%" for e in eps])
    ax.invert_yaxis(); ax.xaxis.tick_top(); ax.xaxis.set_label_position("top")
    ax.set_xlabel("δ (probability of being wrong)", labelpad=8); ax.set_ylabel("ε (margin of error)")
    ax.grid(False)
    for s in ax.spines.values(): s.set_visible(False)
    ax.tick_params(length=0)
    return fig
