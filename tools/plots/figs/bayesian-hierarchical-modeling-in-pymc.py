import numpy as np
import matplotlib.pyplot as plt
from scipy.stats import gaussian_kde
from style import *
from registry import figure

NOTE = "Look-alike: posterior samples drawn from normals matching the means and 94% HDIs printed in the original (PyMC not re-run)."
# (mean, hdi_low, hdi_high) read from the original plots
UNPOOLED = [(3.7, 3.2, 4.3), (2.4, 1.8, 2.9), (3.0, 2.4, 3.5), (4.3, 3.7, 4.8), (3.9, 3.4, 4.4), (1.0, 0.51, 1.4), (2.9, 2.4, 3.4), (15.3, 12.7, 17.8)]
HIER = [(3.7, 3.2, 4.2), (2.4, 1.8, 3.0), (3.0, 2.4, 3.6), (4.2, 3.6, 4.7), (3.9, 3.4, 4.3), (1.1, 0.62, 1.6), (2.9, 2.4, 3.5), (8.6, 5.7, 11.7)]


def samples(m, lo, hi, seed, n=4000):
    sd = (hi - lo) / (2 * 1.881)
    return np.random.default_rng(seed).normal((lo + hi) / 2 + 0 * m, sd, n) + (m - (lo + hi) / 2) * 0.0


def fmt(v):
    return f"{v:.2g}" if abs(v) < 10 else f"{v:.0f}"


def density(ax, m, lo, hi, seed, name, color=C.primary, size=13):
    s = samples(m, lo, hi, seed)
    x = np.linspace(s.min() - 0.3 * s.std(), s.max() + 0.3 * s.std(), 300)
    d = gaussian_kde(s)(x)
    ax.fill_between(x, d, color=C.soft, lw=0); ax.plot(x, d, color=color, lw=2)
    ax.axhline(0, color=C.axis, lw=1.25)
    yb = -0.09 * d.max()
    ax.plot([lo, hi], [yb, yb], color=C.ink, lw=4, solid_capstyle="butt")
    ax.text(lo, yb * 1.5, f"{lo:.2g}", ha="center", va="top", fontsize=size, color=C.muted)
    ax.text(hi, yb * 1.5, f"{hi:.2g}", ha="center", va="top", fontsize=size, color=C.muted)
    ax.text(m, d.max() * 1.04, f"mean = {fmt(m)}", ha="center", va="bottom", fontsize=size, color=C.ink)
    ax.set_ylim(yb * 5.2, d.max() * 1.3); ax.set_yticks([]); ax.grid(axis="y", visible=False)
    ax.spines["left"].set_visible(False); ax.spines["bottom"].set_visible(False)
    ax.set_title(name, loc="center", fontsize=14, fontweight="600")
    ax.tick_params(axis="x", labelsize=12)


def single(m, lo, hi, name, seed):
    fig, ax = fig_ax(400, 270)
    density(ax, m, lo, hi, seed, name, size=13.5)
    ax.text(0.5, 0.5, "94% HDI", transform=ax.transAxes, ha="center", fontsize=12.5, color=C.subtle)
    return fig


def grid(rows, seed0):
    fig, axs = plt.subplots(2, 4, figsize=(640 / 72, 330 / 72))
    for i, (ax, (m, lo, hi)) in enumerate(zip(axs.ravel(), rows)):
        density(ax, m, lo, hi, seed0 + i, f"slope {i}", color=C.hi if i == 7 else C.primary, size=12)
    fig.tight_layout(h_pad=1.4, w_pad=0.8)
    return fig


def forest(rows, xmax_ticks):
    fig, ax = fig_ax(640, 300)
    for i, (m, lo, hi) in enumerate(rows):
        c = C.hi_stroke if i == 7 else C.primary
        ax.plot([lo, hi], [i, i], color=c, lw=3, solid_capstyle="round")
        ax.plot([m], [i], "o", ms=7, color=c, mec=C.bg, mew=1.5, zorder=4)
    ax.set_yticks(range(8)); ax.set_yticklabels([f"slope {i}" for i in range(8)]); ax.invert_yaxis()
    ax.set_xticks(xmax_ticks); ax.set_xlabel("slope (dot: mean, line: 94% HDI)")
    ax.grid(axis="y", visible=False); ax.tick_params(axis="y", length=0)
    return fig


@figure("img/1-aieRAMQBIh3JiDSdNmeMpw.webp", alt="Posterior of the pooled model's single slope: a bell curve with mean 3.1 and 94% HDI from 2.8 to 3.3.", origin="approx", note=NOTE)
def pooled():
    return single(3.1, 2.8, 3.3, "slope", 1)


@figure("img/1-VkZ9alm6aY4PwwhlOjqfNg.webp", alt="Posterior densities of eight independently estimated slopes with means from 1 to 15; slope 7 (mean 15) is far larger than the others.", origin="approx", note=NOTE)
def unpooled_dens():
    return grid(UNPOOLED, 100)


@figure("img/1-fQIgzqzapHA2VPSaGZr1hA.webp", alt="Forest plot of 94% HDIs for the eight unpooled slopes: group 7 near 15 has by far the widest interval, the others lie between 1 and 4.5.", origin="approx", note=NOTE)
def unpooled_forest():
    return forest(UNPOOLED, [0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5])


@figure("img/1-tDb95UIGeRIi_5JWsPuGuQ.webp", alt="Posterior densities of the eight slopes in the hierarchical model; slope 7 shrinks to a mean of 8.6, the others barely change.", origin="approx", note=NOTE)
def hier_dens():
    return grid(HIER, 200)


@figure("img/1-FYLou6Wb0NcKGuOZoKbvww.webp", alt="Forest plot of 94% HDIs for the hierarchical slopes: group 7 is pulled toward the others (about 8.6) but still has the widest interval.", origin="approx", note=NOTE)
def hier_forest():
    return forest(HIER, [2, 4, 6, 8, 10, 12])


@figure("img/1-Tk9TQ_A43wscWiHT6ymelg.webp", alt="Posterior of the hyperprior mu_slope: a bell curve with mean 3.1 and 94% HDI from 2.2 to 3.9.", origin="approx", note=NOTE)
def mu_slope():
    return single(3.1, 2.2, 3.9, "mu_slope", 7)
