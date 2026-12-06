import numpy as np
import matplotlib.pyplot as plt
from scipy.stats import gaussian_kde
from charts import *
from registry import figure

NOTE = "Look-alike: posterior samples drawn from normals matching the means and 94% HDIs printed in the original (PyMC not re-run)."
# (mean, hdi_low, hdi_high) read from the original plots
UNPOOLED = [(3.7, 3.2, 4.3), (2.4, 1.8, 2.9), (3.0, 2.4, 3.5), (4.3, 3.7, 4.8), (3.9, 3.4, 4.4), (1.0, 0.51, 1.4), (2.9, 2.4, 3.4), (15.3, 12.7, 17.8)]
HIER = [(3.7, 3.2, 4.2), (2.4, 1.8, 3.0), (3.0, 2.4, 3.6), (4.2, 3.6, 4.7), (3.9, 3.4, 4.3), (1.1, 0.62, 1.6), (2.9, 2.4, 3.5), (8.6, 5.7, 11.7)]


def samples(m, lo, hi, seed, n=4000):
    sd = (hi - lo) / (2 * 1.881)
    x = np.random.default_rng(seed).normal(0, sd, n)
    return x - x.mean() + m   # sample mean = the mean printed in the original


def fmt(v):
    return f"{v:.2g}" if abs(v) < 10 else f"{v:.0f}"


def single(m, lo, hi, name, seed):
    fig, ax = fig_ax(400, 270)
    density(ax, samples(m, lo, hi, seed), title=name, fs=13.5, fmt=fmt)
    return fig


def grid(rows, seed0):
    fig, axs = plt.subplots(2, 4, figsize=(640 / 72, 330 / 72))
    for i, (ax, (m, lo, hi)) in enumerate(zip(axs.ravel(), rows)):
        density(ax, samples(m, lo, hi, seed0 + i), title=f"slope {i}", color=C.hi if i == 7 else C.primary, fs=12, fmt=fmt)
    fig.tight_layout(h_pad=1.4, w_pad=0.8)
    return fig


def forest_fig(rows, xmax_ticks):
    fig, ax = fig_ax(640, 300)
    forest(ax, [f"slope {i}" for i in range(8)], [r[0] for r in rows], [r[1] for r in rows], [r[2] for r in rows])
    m, lo, hi = rows[7]
    ax.plot([lo, hi], [7, 7], color=C.hi_stroke, lw=1.75)  # raw: forest() has no per-row highlight colour
    ax.plot([m], [7], "o", ms=7, color=C.bg, mec=C.hi_stroke, mew=1.75, zorder=6)  # raw: same highlight overlay
    ax.set_xticks(xmax_ticks); ax.set_xlabel("slope (dot: mean, line: 94% HDI)")
    return fig


@figure("img/1-aieRAMQBIh3JiDSdNmeMpw.webp", alt="Posterior of the pooled model's single slope: a bell curve with mean 3.1 and 94% HDI from 2.8 to 3.3.", origin="approx", note=NOTE)
def pooled():
    return single(3.1, 2.8, 3.3, "slope", 1)


@figure("img/1-VkZ9alm6aY4PwwhlOjqfNg.webp", alt="Posterior densities of eight independently estimated slopes with means from 1 to 15; slope 7 (mean 15) is far larger than the others.", origin="approx", note=NOTE)
def unpooled_dens():
    return grid(UNPOOLED, 100)


@figure("img/1-fQIgzqzapHA2VPSaGZr1hA.webp", alt="Forest plot of 94% HDIs for the eight unpooled slopes: group 7 near 15 has by far the widest interval, the others lie between 1 and 4.5.", origin="approx", note=NOTE)
def unpooled_forest():
    return forest_fig(UNPOOLED, [0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5])


@figure("img/1-tDb95UIGeRIi_5JWsPuGuQ.webp", alt="Posterior densities of the eight slopes in the hierarchical model; slope 7 shrinks to a mean of 8.6, the others barely change.", origin="approx", note=NOTE)
def hier_dens():
    return grid(HIER, 200)


@figure("img/1-FYLou6Wb0NcKGuOZoKbvww.webp", alt="Forest plot of 94% HDIs for the hierarchical slopes: group 7 is pulled toward the others (about 8.6) but still has the widest interval.", origin="approx", note=NOTE)
def hier_forest():
    return forest_fig(HIER, [2, 4, 6, 8, 10, 12])


@figure("img/1-Tk9TQ_A43wscWiHT6ymelg.webp", alt="Posterior of the hyperprior mu_slope: a bell curve with mean 3.1 and 94% HDI from 2.2 to 3.9.", origin="approx", note=NOTE)
def mu_slope():
    return single(3.1, 2.2, 3.9, "mu_slope", 7)
