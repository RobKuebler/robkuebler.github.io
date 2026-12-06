import numpy as np
from random import random, seed
from style import *
from registry import figure


class ReservoirSampler:
    def __init__(self):
        self.result = None
        self.n = 0

    def update(self, element):
        self.n += 1
        if random() < 1 / self.n:  # Satisfied with prob. 1/n.
            self.result = element


@figure("img/1-DL4sIpfsuXlbIMrdX_l0CA.webp",
        alt="Bar chart of sampled element frequency for 20 elements, each close to 0.05, i.e. a uniform sample.",
        origin="code")
def reservoir():
    seed(0)
    results = []
    for _ in range(1000000):
        r = ReservoirSampler()
        for s in range(20):
            r.update(s)
        results.append(r.result)
    freq = np.bincount(results, minlength=20) / len(results)
    fig, ax = fig_ax(640, 340)
    ax.bar(range(20), freq, color=C.primary, width=0.65)
    ax.axhline(0.05, color=C.axis, lw=1.25, ls=(0, (4, 4)))
    ax.text(19.6, 0.0515, "expected 0.05", ha="right", va="bottom", color=C.muted, fontsize=13)
    ax.set_xticks(range(20))
    ax.set_ylim(0, 0.06); ax.set_xlim(-0.7, 19.7)
    ax.set_yticks([0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06])
    ax.set_xlabel("element"); ax.set_ylabel("sampling frequency")
    ax.grid(axis="x", visible=False)
    return fig
