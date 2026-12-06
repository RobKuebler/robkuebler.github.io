import numpy as np
from sklearn.datasets import make_blobs
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from style import *
from registry import figure

# the article calls make_blobs() without a seed; fixed here so the figures are reproducible
X, _ = make_blobs(random_state=7)
km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)


def scatter(colors, w=640, h=420):
    fig, ax = fig_ax(w, h)
    ax.scatter(X[:, 0], X[:, 1], s=34, c=colors, alpha=0.9, linewidths=0, zorder=3)
    ax.set_xlabel("feature 1"); ax.set_ylabel("feature 2")
    ax.set_xlim(X[:, 0].min() - 1, X[:, 0].max() + 1); ax.set_ylim(X[:, 1].min() - 1, X[:, 1].max() + 1)
    return fig, ax


@figure("img/1-sTAP9ZhdSaxFxky4Kx_knQ.webp", origin="code",
        note="make_blobs without a seed in the article, so the point positions differ from the original; the picture (three blobs of 100 points) is the same.",
        alt="Scatter plot of 100 two-dimensional points that form three clearly separated clusters.")
def given():
    fig, ax = scatter(C.subtle)
    return fig


@figure("img/1-81Ij-n7f194phMOIQtjy8w.webp", origin="code",
        note="make_blobs without a seed in the article, so the point positions differ from the original.",
        alt="The same points colored by k-means label: each of the three clusters has its own color. The silhouette score is shown in the figure.")
def clustered():
    pal = np.array([C.primary, C.c1, C.c4])
    fig, ax = scatter(pal[km.labels_])
    ax.text(0.02, 0.97, f"silhouette score {silhouette_score(X, km.labels_):.2f}", transform=ax.transAxes, va="top", fontsize=13.5, color=C.muted)
    return fig
