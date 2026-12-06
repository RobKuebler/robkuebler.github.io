import numpy as np
from sklearn.linear_model import LogisticRegression
from charts import *
from registry import figure

rng = np.random.default_rng(0)
PTS = np.vstack([rng.normal([-2, 0], 1.1, (500, 2)), rng.normal([2, 0], 1.1, (500, 2))])
LAB = np.array([[0.5, 1], [2, 2], [-2, -2], [-0.5, -1]])   # two red (class 1), two blue (class 0)
LAB_Y = np.array([1, 1, 0, 0])
XL, YL = (-4.8, 5.3), (-3.3, 3.3)


def base(title):
    fig, ax = fig_ax(640, 380)
    ax.set_xlim(*XL); ax.set_ylim(*YL)
    ax.set_title(title)
    ax.grid(False)
    return fig, ax


def draw(ax, boundary=None, line=None):
    gx, gy = np.meshgrid(np.linspace(*XL, 200), np.linspace(*YL, 200))
    if boundary is not None:
        z = boundary(gx, gy)
        regions(ax, gx, gy, z, [-1, 0.5, 2], colors=[C.c4, C.c1])
        if line is None:
            ax.contour(gx, gy, z, levels=[0.5], colors=[C.ink], linewidths=2.5)  # raw: decision-boundary contour line (no component)
        else:
            lines(ax, [(None, line, C.ink)], weight="bold", solid_capstyle="butt")
    scatter(ax, [(None, (PTS[:, 0], PTS[:, 1]), C.subtle)], kind="dense", alpha=0.35)
    scatter(ax, [(None, (LAB[LAB_Y == k, 0], LAB[LAB_Y == k, 1]), c) for k, c in ((0, C.c4), (1, C.c1))], kind="big")


@figure("img/1-N_-e0F1E34AWduZLKw7a3g.webp", alt="Scatter plot of a two-class dataset: two overlapping gray blobs, left centered at x = -2 and right at x = 2, with only four labeled points, two blue on the left and two red nearer the right.", origin="approx", note="Synthetic two-blob data; the four labeled points are at the positions shown in the original.")
def partially_labeled():
    fig, ax = base("Some dataset with two classes, partially labeled")
    draw(ax)
    return fig


@figure("img/1-fAnjIpy_mssgdZnJ84D72A.webp", alt="The same data with a vertical decision boundary at x = 0: everything left is shaded blue, everything right is shaded red, separating the two blobs.", origin="approx")
def good_boundary():
    fig, ax = base("Reasonable decision boundary")
    draw(ax, lambda x, y: (x > 0).astype(float))
    return fig


@figure("img/1-3XmEbQO2mCrD_ZayWHEgug.webp", alt="The same data with the decision boundary of a logistic regression trained on only the four labeled points: a diagonal line sloping down to the right that cuts through the left blob's lower half and puts many left-blob points on the red side.", origin="code", note="LogisticRegression fitted on the four labeled points.")
def bad_boundary():
    lr = LogisticRegression().fit(LAB, LAB_Y)
    fig, ax = base("Bad decision boundary: fitted on four points only")
    w, b = lr.coef_[0], lr.intercept_[0]      # straight boundary w.x + b = 0 (logistic regression is linear)
    xs = np.array(XL)
    ys = -(w[0] * xs + b) / w[1]
    draw(ax, lambda x, y: (w[0] * x + w[1] * y + b > 0).astype(float), line=(xs, ys))
    return fig
