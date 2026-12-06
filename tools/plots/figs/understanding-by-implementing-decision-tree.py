import numpy as np
from charts import *
from registry import figure

np.random.seed(0)
X = np.random.randn(100, 2)  # features
y = ((X[:, 0] > 0) * (X[:, 1] < 0))  # labels (0 and 1)

XL, YL = (-2.85, 2.65), (-2.4, 2.6)
COL = {0: C.c2, 1: C.hi}


def base(h=400):
    fig, ax = fig_ax(640, h)
    ax.set_xlim(*XL); ax.set_ylim(*YL)
    ax.set_xlabel("x_1"); ax.set_ylabel("x_2")
    ax.grid(True)
    return fig, ax


def points(ax):
    scatter(ax, [(name, (X[y == k, 0], X[y == k, 1]), COL[k]) for k, name in ((0, "class 0"), (1, "class 1"))])


def hline(ax, x0=XL[0], x1=XL[1], y0=0):
    lines(ax, [(None, ([x0, x1], [y0, y0]), C.ink)], dashed=True, zorder=4)
    ax.text(x1 - 0.05, y0 + 0.08, "split", ha="right", va="bottom", color=C.ink, fontsize=14, fontweight="bold", zorder=5)


def vline(ax, y0=YL[0], y1=0, x=0):
    lines(ax, [(None, ([x, x], [y0, y1]), C.ink)], dashed=True, zorder=4)
    ax.text(x + 0.08, y0 + 0.08, "split", ha="left", va="bottom", color=C.ink, fontsize=14, fontweight="bold", zorder=5)


def tag(ax, x, yy, s, col):
    ax.text(x, yy, s, ha="center", va="center", color=col, fontsize=24, fontweight="bold", alpha=0.55, zorder=2)


@figure("img/1-jv3oFsCRZY63XCUbzXxpUg.webp", alt="Scatter plot of a two-dimensional binary dataset: about 75 percent of the points are purple and spread over the plane, the yellow ones sit in the lower right.")
def data():
    fig, ax = base()
    points(ax)
    return fig


@figure("img/1-CHKnULMUddiW9cIkCVQM1A.webp", alt="The same scatter with a horizontal split at x_2 = 0. The upper part is labelled clean because it contains only purple points; the lower part is labelled messy because it contains both colours.")
def first_split():
    fig, ax = base()
    points(ax); hline(ax)
    tag(ax, -0.2, 1.3, "clean", C.primary)
    tag(ax, -0.2, -1.2, "messy", C.c1)
    return fig


@figure("img/1-fq1RS1d8mdg6NPXRKycu2Q.webp", alt="The scatter after a second, vertical split in the lower half at x_1 = 0. All three resulting regions are labelled clean, since each contains a single colour.")
def second_split():
    fig, ax = base()
    points(ax); hline(ax); vline(ax)
    tag(ax, -0.2, 1.3, "clean", C.primary)
    tag(ax, -1.45, -1.3, "clean", C.primary)
    tag(ax, 1.35, -1.3, "clean", C.primary)
    return fig


@figure("img/1-w-yUoIK7YSJA2Dtsb-51gQ.webp", alt="The scatter with shaded regions after both splits: purple for the top and the lower left, yellow for the lower right, matching the colour of the points inside.")
def regions():
    fig, ax = base()
    band(ax, XL, [0, 0], [YL[1]] * 2, color=C.c2, alpha=0.14)
    band(ax, [XL[0], 0], [YL[0]] * 2, [0, 0], color=C.c2, alpha=0.14)
    band(ax, [0, XL[1]], [YL[0]] * 2, [0, 0], color=C.hi, alpha=0.22)
    points(ax); hline(ax); vline(ax)
    ax.texts[0].remove(); ax.texts[0].remove()
    return fig


@figure("img/1-j8jAE88WNhYBzVURe4njFg.webp", alt="The binary dataset with a dashed horizontal line at x_2 = 0 as the first split, separating the clean upper part from the mixed lower part.")
def split_only():
    fig, ax = base()
    points(ax); hline(ax)
    ax.texts[0].remove()
    return fig
