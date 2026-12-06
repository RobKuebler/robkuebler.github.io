import numpy as np
from sklearn.datasets import make_blobs
from sklearn.neighbors import KNeighborsClassifier
from matplotlib.patches import Ellipse
from style import *
from registry import figure

CLS = [C.c4, C.c1, C.c2]   # class 0, 1, 2


def _person_data():
    r = np.random.default_rng(7)
    nm, nf = 38, 52
    hm = r.normal(184, 11, nm); wm = 91 + 0.38 * (hm - 184) + r.normal(0, 4.5, nm)
    hf = r.normal(166, 6, nf); wf = 84 + 0.3 * (hf - 166) + r.normal(0, 4.2, nf)
    hf[0], wf[0] = 179.3, 91.7   # the one female neighbour in the article's picture
    return hm, wm, hf, wf


def _persons(ax, new=False):
    hm, wm, hf, wf = _person_data()
    ax.scatter(hm, wm, s=90, color=C.c4, alpha=0.85, lw=1.5, edgecolor=C.bg, label="male", zorder=3)
    ax.scatter(hf, wf, s=90, color=C.c1, alpha=0.85, lw=1.5, edgecolor=C.bg, label="female", zorder=3)
    ax.set_xlabel("height (cm)"); ax.set_ylabel("weight (kg)")
    if new:
        p = np.array([182.4, 92.6])
        pts = np.c_[np.r_[hm, hf], np.r_[wm, wf]]
        d = np.linalg.norm(pts - p, axis=1); idx = np.argsort(d)[:5]
        rad = d[idx[-1]] * 1.04
        ax.add_patch(Ellipse(p, 2 * rad, 2 * rad, fill=False, ec=C.muted, lw=1.25, ls=(0, (4, 3)), zorder=2))
        ax.scatter(*p, s=150, color=C.hi, edgecolor=C.hi_stroke, lw=1.5, zorder=5)
        ax.annotate("new person", p, (6, -44), textcoords="offset points", ha="center", color=C.ink, fontsize=13, bbox=dict(fc=C.bg, ec="none", pad=1.5), arrowprops=dict(arrowstyle="-", color=C.axis, lw=1))
    return


@figure("img/1-bJvCPr429PmtcgHbaEvajw.webp", alt="Scatter plot of height versus weight for a dummy person dataset: males (blue) tend to be taller and heavier than females (red), with overlap in the middle.", origin="approx",
        note="synthetic data, the original dummy dataset is not in the article")
def persons():
    fig, ax = fig_ax(640, 440)
    _persons(ax)
    ax.legend(loc="upper left", markerscale=0.7)
    return fig


@figure("img/1-uWdMxR9IHzZuDuJZN5Z32Q.webp", alt="The height-weight scatter with a highlighted new person and a dashed circle around its five nearest neighbours: four are male and one is female.", origin="approx",
        note="synthetic data; the k = 5 neighbourhood contains 4 male and 1 female point as in the article")
def persons_new():
    fig, ax = fig_ax(640, 440)
    _persons(ax, new=True)
    ax.legend(loc="upper left", markerscale=0.7)
    return fig


@figure("img/1-zAj6oVQwlrDikFdZL2xgTg.webp", alt="Four labelled points, classes 0 (blue) and 1 (red), and a new point at (1, 4).", origin="code")
def tiny():
    features = np.array([[1, 2], [3, 4], [1, 3], [0, 2]]); labels = np.array([0, 0, 1, 1]); new_point = np.array([1, 4])
    fig, ax = fig_ax(400, 260)
    for c in (0, 1):
        ax.scatter(*features[labels == c].T, s=110, color=CLS[c], edgecolor=C.bg, lw=1.5, label=f"class {c}", zorder=3)
    ax.scatter(*new_point, s=150, color=C.hi, edgecolor=C.hi_stroke, lw=1.5, zorder=4)
    ax.annotate("new", new_point, (12, -4), textcoords="offset points", color=C.ink, fontsize=13, va="top")
    ax.set_xlim(-0.3, 3.3); ax.set_ylim(1.7, 4.3)
    ax.legend(loc="lower right")
    return fig


X, y = make_blobs(n_samples=20, centers=[(0, 0), (5, 5), (-5, 5)], random_state=0)
X = np.vstack([X, np.array([[2, 4], [-1, 4], [1, 6]])])
y = np.append(y, [2, 1, 0])


def _blobs(ax):
    for c in range(3):
        ax.scatter(*X[y == c].T, s=95, color=CLS[c], edgecolor=C.bg, lw=1.5, label=f"class {c}", zorder=3)
    ax.set_xlabel("x_1"); ax.set_ylabel("x_2")


@figure("img/1-lbvl5kPxg59tt-bipZw7JA.webp", alt="Scatter of three classes in 2D: class 0 at the bottom centre, class 1 on the right, class 2 on the upper left, with a few points straying into other groups.", origin="code")
def blobs():
    fig, ax = fig_ax(640, 380)
    _blobs(ax)
    ax.legend(loc="upper right", ncol=3, bbox_to_anchor=(1, 1.12))
    return fig


@figure("img/1-e64mhHkPghpYbHRusmg_2g.webp", alt="Decision regions of a 3-nearest-neighbour classifier: class 2 on the left, class 0 in the centre and class 1 on the right, with the three query points marked in black.", origin="code")
def regions():
    knn = KNeighborsClassifier(n_neighbors=3).fit(X, y)
    xx, yy = np.meshgrid(np.linspace(-6.9, 8.3, 300), np.linspace(-2, 7.5, 200))
    z = knn.predict(np.c_[xx.ravel(), yy.ravel()]).reshape(xx.shape)
    fig, ax = fig_ax(640, 380)
    ax.contourf(xx, yy, z, levels=[-.5, .5, 1.5, 2.5], colors=CLS, alpha=0.22, zorder=1)
    ax.contour(xx, yy, z, levels=[.5, 1.5], colors=C.muted, linewidths=0.9, zorder=2)
    _blobs(ax)
    q = np.array([[0, 1], [0, 5], [3, 4]])
    ax.scatter(*q.T, s=110, color=C.ink, edgecolor=C.bg, lw=1.5, zorder=4)
    ax.grid(False)
    ax.set_xlim(-6.9, 8.3); ax.set_ylim(-2, 7.5)
    return fig


@figure("img/1-sKyE3cQ21ZKhWGfUfcfsEg.webp", alt="A tight cluster of about twenty points near the origin and a single far-away point at (50, 50).", origin="approx",
        note="cluster data regenerated with make_blobs, the single outlier is at (50, 50)")
def outlier():
    Xo, _ = make_blobs(n_samples=20, centers=[(1, 0)], cluster_std=1.1, random_state=0)
    Xo = np.vstack([Xo, [[50, 50]]])
    fig, ax = fig_ax(640, 340)
    ax.scatter(*Xo.T, s=80, color=C.c4, edgecolor=C.bg, lw=1.5, zorder=3)
    ax.set_xlabel("x_1"); ax.set_ylabel("x_2")
    ax.set_xlim(-5, 53); ax.set_ylim(-5, 53)
    return fig


_KS = list(range(1, len(X) + 1, 2))


@figure("img/1-Tw3T49teSd5NnbStDpeq9g.webp",
        alt="Animation of the decision regions of a k-nearest-neighbour classifier for k = 1 up to the dataset size: with k = 1 the regions hug every point, as k grows they smooth out, and at the end the majority class covers everything.",
        origin="code", labels=[f"k = {k}" for k in _KS])
def anim_k():
    xx, yy = np.meshgrid(np.linspace(-6.9, 8.3, 160), np.linspace(-2, 7.5, 105))
    figs = []
    for k in _KS:
        knn = KNeighborsClassifier(n_neighbors=k).fit(X, y)
        z = knn.predict(np.c_[xx.ravel(), yy.ravel()]).reshape(xx.shape)
        fig, ax = fig_ax(640, 380)
        ax.contourf(xx, yy, z, levels=[-.5, .5, 1.5, 2.5], colors=CLS, alpha=0.22, zorder=1)
        _blobs(ax)
        ax.grid(False)
        ax.set_xlim(-6.9, 8.3); ax.set_ylim(-2, 7.5)
        ax.set_title(f"k = {k}", loc="left", pad=8)
        ax.legend(loc="upper right", ncol=3, bbox_to_anchor=(1, 1.13))
        figs.append(fig)
    return figs
