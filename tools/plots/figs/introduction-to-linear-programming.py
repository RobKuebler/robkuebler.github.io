import numpy as np
from style import *
from registry import figure

S = np.linspace(0, 5, 200)
vit = (300 - 58.8 * S) / 4.6      # 4.6 A + 58.8 S >= 300
cal = (2000 - 33 * S) / 52        # 52 A + 33 S >= 2000
TOP = 80


def base(show_cal=False, w=640, h=400):
    fig, ax = fig_ax(w, h)
    ax.set_xlim(0, 5); ax.set_ylim(0, TOP)
    ax.set_xlabel("S (strawberries, 100 g)"); ax.set_ylabel("A (apples, 100 g)", rotation=90)
    ax.grid(visible=True)
    ax.plot(S, vit, color=C.c1, lw=3)
    if show_cal:
        ax.plot(S, cal, color=C.c4, lw=3)
        ax.fill_between(S, vit, TOP, color=C.c1, alpha=0.10, lw=0)
        ax.fill_between(S, cal, TOP, color=C.c4, alpha=0.10, lw=0)
        ax.fill_between(S, np.maximum(vit, cal), TOP, color=C.primary, alpha=0.30, lw=0)
        ax.text(3.2, 72, "feasible region", color=C.primary, fontweight="bold", fontsize=14, ha="center")
        ax.text(0.08, 6, "Vitamin C", color=C.c1, fontweight="bold", fontsize=14)
        ax.text(0.08, 14, "Calories", color=C.c4, fontweight="bold", fontsize=14)
    return fig, ax


def cross(ax, x, y, color=C.ink):
    ax.plot([x], [y], marker="X", ms=15, color=color, mec=C.bg, mew=1.5, zorder=6, ls="none")


@figure("img/1-gAyAInA1A8G52FJdcj4s1w.webp", origin="code",
        alt="Strawberries S on the x axis, apples A on the y axis. A falling line marks 4.6 A + 58.8 S = 300; everything above it has enough vitamin C, below it does not.")
def vitc():
    fig, ax = base()
    ax.fill_between(S, vit, TOP, color=C.primary, alpha=0.18, lw=0)
    cross(ax, 2.15, 71); ax.annotate("enough vitamin C", (2.15, 71), (14, 0), textcoords="offset points", va="center", color=C.ink, fontsize=13)
    cross(ax, 1.15, 24.5); ax.annotate("not enough vitamin C", (1.15, 24.5), (14, 0), textcoords="offset points", va="center", color=C.ink, fontsize=13)
    ax.text(0.08, 6, "Vitamin C", color=C.c1, fontweight="bold", fontsize=14)
    return fig


@figure("img/1-Z_GfMsm7Mr03k8J2Obumdw.webp", origin="code",
        alt="The vitamin C line and the calories line (52 A + 33 S = 2000) in the S-A plane. The region above both lines is shaded: it satisfies both constraints.")
def both():
    fig, ax = base(True)
    return fig


@figure("img/1-Qb3UDyXa35Zxt8U68G-WFQ.webp", origin="code",
        alt="Feasible region above both lines with a cross at S=3, A=60 labelled as some solution candidate.")
def candidate():
    fig, ax = base(True)
    cross(ax, 3, 60); ax.annotate("some solution candidate", (3, 60), (14, 0), textcoords="offset points", va="center", color=C.ink, fontsize=13)
    return fig


@figure("img/1-hDbGbo6mwXFWcVFfamlqgA.webp", origin="code",
        alt="Same feasible region with a second cross at the corner where both lines meet, around S=2.2 and A=37, labelled as a better solution.")
def corner():
    fig, ax = base(True)
    cross(ax, 3, 60); ax.annotate("some solution candidate", (3, 60), (14, 0), textcoords="offset points", va="center", color=C.ink, fontsize=13)
    sx = (2000 / 52 - 300 / 4.6) / (33 / 52 - 58.8 / 4.6)
    ax_ = (2000 - 33 * sx) / 52
    ax.plot([sx], [ax_], marker="X", ms=17, color=C.hi, mec=C.ink, mew=1.5, zorder=7, ls="none")
    ax.annotate("a better solution?", (sx, ax_), (0, -34), textcoords="offset points", ha="center", va="top", color=C.ink, fontsize=13,
                arrowprops=dict(arrowstyle="-", color=C.axis, lw=1.25))
    return fig
