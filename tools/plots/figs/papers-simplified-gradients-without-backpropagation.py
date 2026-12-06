import numpy as np
from charts import *
from registry import figure


@figure("img/1-_4qGsKxPDg1zvGUtHkq8Ww.webp",
        alt="Scatter plot of forward gradients g_v for f(θ) = θ₁² + θ₂² at θ = (2, 1), from random directions v. The cloud is wide and skewed to the right, with long outliers up to about 100, and the true gradient (4, 2) sits in its dense left part.",
        origin="code", note="Same code and seed as the article (1,000,000 vectors); 3,000 of them are drawn to keep the SVG small.")
def forward_gradients():
    f = lambda theta: theta[:, 0] ** 2 + theta[:, 1] ** 2
    theta = np.array([[2, 1]])
    h = 0.00001
    np.random.seed(0)
    v = np.random.randn(1_000_000, 2)
    g = ((f(theta + h * v) - f(theta)) / h).reshape(-1, 1) * v
    sub = g[np.random.default_rng(1).choice(len(g), 3000, replace=False)]
    fig, ax = fig_ax(640, 400)
    scatter(ax, [(None, (sub[:, 0], sub[:, 1]), C.c4)], kind="dense")
    scatter(ax, [(None, ([4], [2]), C.hi)], kind="big")
    ax.annotate("true gradient (4, 2)", (4, 2), (34, 46), textcoords="offset points", color=C.ink, fontsize=13,
                arrowprops=dict(arrowstyle="-", color=C.subtle, lw=1.25, shrinkA=2, shrinkB=6))
    ax.set_xlim(-8, 100); ax.set_ylim(-26, 80)
    ax.set_xlabel("g_v, first component"); ax.set_ylabel("g_v, second component")
    return fig
