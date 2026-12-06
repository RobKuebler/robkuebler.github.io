import numpy as np
from sklearn.datasets import make_blobs
from sklearn.naive_bayes import GaussianNB
import charts as ch
from charts import *
from registry import figure

X, y = make_blobs(n_samples=20, centers=[(0, 0), (5, 5), (-5, 5)], random_state=0)   # code from the article
COL = [C.primary, C.c4, C.c1]                                                         # classes c_1, c_2, c_3
x_new = np.array([-2, 5])
tests = np.array([[-2, 5], [0, 0], [6, -0.3]])


def points(ax):
    scatter(ax, [(f"Class c_{j + 1}", (X[y == j, 0], X[y == j, 1]), COL[j]) for j in range(3)], kind="big")
    ax.set_xlabel("x_1"); ax.set_ylabel("x_2")


@figure("img/1-XPud-b9EhKjmp4pWTsC-7Q.webp",
        alt="Toy dataset with 20 points in three clusters: class c1 around (1, 0.5), class c2 around (5.4, 4.6) and class c3 around (-4.8, 5.2).")
def data():
    fig, ax = fig_ax(640, 360)
    points(ax)
    ax.set_ylim(-2.4, 7.6)
    return fig


@figure("img/1-t3nTGh1XsrqS7PjpC7GvSw.webp",
        alt="The toy dataset with a new point x* at (-2, 5) marked in orange; it lies next to the class c3 cluster on the left.")
def new_point():
    fig, ax = fig_ax(640, 360)
    points(ax)
    scatter(ax, [(None, ([x_new[0]], [x_new[1]]), C.hi)], kind="big")
    ax.annotate("x^{*}", x_new, (10, -16), textcoords="offset points", color=C.ink, fontsize=15, fontweight="bold")
    ax.set_ylim(-2.4, 7.6)
    return fig


@figure("img/1-yClv1vavF14wRS4noEpPsw.webp",
        alt="Decision regions of the Gaussian naive Bayes classifier with curved boundaries: class c1 below, c2 to the upper right, c3 to the upper left. Three new points are marked; the one at (6, -0.3) lies close to the border between c1 and c2.")
def regions():
    gnb = GaussianNB(var_smoothing=0).fit(X, y)    # var_smoothing=0 reproduces the article's own implementation exactly
    gx, gy = np.meshgrid(np.linspace(-7, 8.4, 500), np.linspace(-2.2, 7.6, 400))
    Z = gnb.predict(np.c_[gx.ravel(), gy.ravel()]).reshape(gx.shape)
    fig, ax = fig_ax(640, 380)
    ch.regions(ax, gx, gy, Z, [-0.5, 0.5, 1.5, 2.5], colors=COL)
    ax.contour(gx, gy, Z, levels=[0.5, 1.5], colors=C.muted, linewidths=1.0, zorder=2)  # raw: class boundary outline
    points(ax)
    scatter(ax, [("New points", (tests[:, 0], tests[:, 1]), C.hi)], kind="big", marker="D")
    ax.set_xlim(-7, 8.4); ax.set_ylim(-2.2, 7.6)
    ax.grid(False)
    return fig
