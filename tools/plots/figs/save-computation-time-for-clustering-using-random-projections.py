import numpy as np
from sklearn.datasets import make_blobs
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from charts import *
from registry import figure

# the article calls make_blobs() without a seed; fixed here so the figures are reproducible
X, _ = make_blobs(random_state=7)
km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)


def points(groups, w=640, h=420):
    fig, ax = fig_ax(w, h)
    scatter(ax, groups)
    ax.set_xlabel("feature 1"); ax.set_ylabel("feature 2")
    ax.set_xlim(X[:, 0].min() - 1, X[:, 0].max() + 1); ax.set_ylim(X[:, 1].min() - 1, X[:, 1].max() + 1)
    return fig, ax


@figure("img/1-sTAP9ZhdSaxFxky4Kx_knQ.webp", origin="code",
        note="make_blobs without a seed in the article, so the point positions differ from the original; the picture (three blobs of 100 points) is the same.",
        alt="Scatter plot of 100 two-dimensional points that form three clearly separated clusters.")
def given():
    fig, ax = points([(None, (X[:, 0], X[:, 1]), C.subtle)])
    return fig


@figure("img/1-81Ij-n7f194phMOIQtjy8w.webp", origin="code",
        note="make_blobs without a seed in the article, so the point positions differ from the original.",
        alt="The same points colored by k-means label: each of the three clusters has its own color. The silhouette score is shown in the figure.")
def clustered():
    fig, ax = points([(None, (X[km.labels_ == k, 0], X[km.labels_ == k, 1])) for k in range(3)])
    ax.text(0.02, 0.97, f"silhouette score {silhouette_score(X, km.labels_):.2f}", transform=ax.transAxes, va="top", fontsize=13.5, color=C.muted)
    return fig
