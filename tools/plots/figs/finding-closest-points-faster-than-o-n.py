import numpy as np
from style import *
from registry import figure


@figure("img/1-kKk__1A-a-8Iso3fzpwMZg.webp",
        alt="Two curves for the number of points from 0 to 500,000: n squared and n times log n to the fifth. They cross at about 330,000 points; before that n log^5 n is higher, afterwards n squared is.")
def crossover():
    n = np.linspace(1, 500_000, 600)
    a, b = n**2, n * np.log(n) ** 5
    x = np.argmin(np.abs(a - b)[50:]) + 50
    fig, ax = fig_ax(640, 400)
    ax.plot(n, a / 1e11, color=C.primary)
    ax.plot(n, b / 1e11, color=C.c4)
    ax.axvline(n[x], color=C.axis, lw=1.25, ls=(0, (4, 4)))
    ax.plot([n[x]], [a[x] / 1e11], "o", ms=8, color=C.hi, mec=C.bg, mew=2, zorder=5)
    ax.annotate(f"≈ {round(n[x], -4):,.0f} points".replace(",", " "), (n[x], a[x] / 1e11), (-14, 24), textcoords="offset points", ha="right", color=C.ink, fontsize=13)
    ax.text(n[-1] + 1.2e4, a[-1] / 1e11, "n²", color=C.primary, va="center", fontsize=15, fontweight="bold")
    ax.text(n[-1] + 1.2e4, b[-1] / 1e11, "n · log^5 n", color=C.c4, va="center", fontsize=15, fontweight="bold")
    ax.set_xlim(0, 6.3e5); ax.set_ylim(0, 2.7)
    ax.set_xticks(np.arange(0, 500_001, 100_000)); ax.set_xticklabels(["0"] + [f"{k}k" for k in range(100, 501, 100)])
    ax.set_yticks(np.arange(0, 2.6, 0.5)); ax.set_yticklabels(["0"] + [f"{v:.1f}e11".replace("e11", "") for v in np.arange(0.5, 2.6, 0.5)])
    ax.set_xlabel("number of points n"); ax.set_ylabel("operations (×10¹¹)")
    ax.grid(axis="x", visible=False)
    return fig
