import numpy as np
from scipy.stats import gaussian_kde, beta
from style import *
from registry import figure



SEED = 0


def hdi(samples, prob):
    s = np.sort(samples); n = len(s); k = int(np.floor(prob * n))
    w = s[k:] - s[: n - k]; i = np.argmin(w)
    return s[i], s[i + k]


@figure("img/1-8kJWYRaEhQMTHXmDjVcshw.webp", alt="Histogram of 2000 samples from a standard normal distribution: a bell shape centred at 0 that ranges from about -4 to 3.", origin="approx",
        note="fresh seeded draw from N(0,1); the original is also just random samples")
def hist():
    x = np.random.default_rng(1).standard_normal(2000)
    fig, ax = fig_ax(640, 340)
    ax.hist(x, bins=36, color=C.primary, edgecolor=C.bg, linewidth=1)
    ax.set_yticks([]); ax.grid(axis="y", visible=False)
    ax.spines["left"].set_visible(False)
    ax.set_xlabel("sample value")
    return fig


@figure("img/1-ii76YXEFSJfScXf-JxN7tw.webp", alt="Estimated density of 2000 samples from a standard normal distribution: a smooth bell curve centred at 0.", origin="approx",
        note="fresh seeded draw; original is a kernel density estimate of random samples")
def kde():
    x = np.random.default_rng(1).standard_normal(2000)
    g = np.linspace(-3.6, 3.6, 400)
    fig, ax = fig_ax(640, 340)
    d = gaussian_kde(x)(g)
    ax.fill_between(g, d, color=C.soft, lw=0)
    ax.plot(g, d, color=C.primary, lw=2.5)
    ax.set_yticks([]); ax.grid(axis="y", visible=False)
    ax.spines["left"].set_visible(False)
    ax.set_xlabel("sample value"); ax.set_ylim(0, d.max() * 1.08)
    return fig


@figure("img/1-r_4kn1Wni1hlywb971BTBQ.webp", alt="Posterior density of theta with mean 0.57 and a 99 percent highest density interval from 0.45 to 0.69.", origin="approx",
        note="no PyMC installed: 2000 samples from the exact conjugate posterior Beta(2+57, 2+43), which is what the MCMC run approximates")
def posterior():
    th = beta(59, 45).rvs(2000, random_state=SEED)
    lo, hi = hdi(th, 0.99)
    g = np.linspace(0.40, 0.74, 400)
    d = gaussian_kde(th)(g)
    fig, ax = fig_ax(640, 340)
    ax.fill_between(g, d, color=C.soft, lw=0)
    ax.plot(g, d, color=C.primary, lw=2.5)
    ax.plot([lo, hi], [0, 0], color=C.hi, lw=7, solid_capstyle="butt", zorder=4, clip_on=False)
    ax.axvline(th.mean(), ymax=0.9, color=C.axis, lw=1.25, ls=(0, (4, 4)))
    ax.text(th.mean(), d.max() * 1.08, f"mean = {th.mean():.2f}", ha="center", va="bottom", color=C.ink, fontsize=14)
    for v in (lo, hi):
        ax.text(v, d.max() * 0.13, f"{v:.2f}", ha="center", va="bottom", color=C.ink, fontsize=13.5)
    ax.text((lo + hi) / 2, d.max() * 0.13, "99% HPD interval", ha="center", va="bottom", color=C.muted, fontsize=13.5)
    ax.set_ylim(0, d.max() * 1.2); ax.set_xlim(0.40, 0.74)
    ax.set_yticks([]); ax.grid(axis="y", visible=False); ax.spines["left"].set_visible(False)
    ax.set_xlabel("θ, the probability of receiving 1")
    return fig
