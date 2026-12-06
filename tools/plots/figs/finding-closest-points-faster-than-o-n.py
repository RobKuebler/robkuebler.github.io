import numpy as np
from charts import *
from registry import figure


@figure("img/1-kKk__1A-a-8Iso3fzpwMZg.webp",
        alt="Two curves for the number of points from 0 to 500,000: n squared and n times log n to the fifth. They cross at about 330,000 points; before that n log^5 n is higher, afterwards n squared is.")
def crossover():
    n = np.linspace(1, 500_000, 600)
    a, b = n**2, n * np.log(n) ** 5
    x = np.argmin(np.abs(a - b)[50:]) + 50
    fig, ax = fig_ax(640, 400)
    lines(ax, [("n²", (n, a / 1e11), C.primary), ("n · log^5 n", (n, b / 1e11), C.c4)])
    ref(ax, x=n[x])
    scatter(ax, [(None, ([n[x]], [a[x] / 1e11]), C.hi)], kind="big")
    ax.annotate(f"≈ {round(n[x], -4):,.0f} points".replace(",", " "), (n[x], a[x] / 1e11), (-14, 24), textcoords="offset points", ha="right", color=C.ink, fontsize=13)
    ax.set_xlim(0, 5.2e5); ax.set_ylim(0, 2.7)
    ax.set_xticks(np.arange(0, 500_001, 100_000)); ax.set_xticklabels(["0"] + [f"{k}k" for k in range(100, 501, 100)])
    ax.set_yticks(np.arange(0, 2.6, 0.5)); ax.set_yticklabels(["0"] + [f"{v:.1f}e11".replace("e11", "") for v in np.arange(0.5, 2.6, 0.5)])
    ax.set_xlabel("number of points n"); ax.set_ylabel("operations (×10¹¹)")
    ax.grid(axis="x", visible=False)
    return fig
