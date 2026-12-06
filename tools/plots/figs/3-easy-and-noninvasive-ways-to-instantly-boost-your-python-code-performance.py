import timeit
import numpy as np
from style import *
from registry import figure


@figure("img/1-pOhZUcsimbh7x67xZvSDwA.webp", alt="Time to search an element in a list versus a set as the collection grows from 1,000 to 100,000 elements: the list time grows linearly (noisy), the set time stays flat near zero.", origin="code",
        note="timings re-measured on this machine (absolute values differ from the original)")
def list_vs_set():
    rng = np.random.default_rng(0)
    sizes = np.arange(1000, 100_001, 1000)
    t_list, t_set = [], []
    for n in sizes:
        l = list(range(n)); s = set(l)
        targets = rng.integers(0, 2 * n, 20).tolist()      # half of them are not contained -> full scan
        t_list.append(min(timeit.repeat(lambda: [x in l for x in targets], number=1, repeat=5)) / 20 * 1e3)
        t_set.append(min(timeit.repeat(lambda: [x in s for x in targets], number=1, repeat=5)) / 20 * 1e3)
    fig, ax = fig_ax(640, 380)
    ax.plot(sizes, t_list, color=C.c1)
    ax.plot(sizes, t_set, color=C.primary, lw=4.5, zorder=5, solid_capstyle="butt")
    ax.text(sizes[-1] + 1500, np.mean(t_list[-4:]), "list", color=C.c1, fontweight="bold", va="center")
    ax.text(sizes[-1] + 1500, max(t_list) * 0.07, "set", color=C.primary, fontweight="bold", va="center")
    ax.set_xlabel("number of elements"); ax.set_ylabel("search time (ms)")
    ax.set_xlim(0, 118_000); ax.set_ylim(0, None)
    ax.set_xticks([0, 25_000, 50_000, 75_000, 100_000]); ax.set_xticklabels(["0", "25k", "50k", "75k", "100k"])
    ax.grid(axis="x", visible=False)
    return fig
