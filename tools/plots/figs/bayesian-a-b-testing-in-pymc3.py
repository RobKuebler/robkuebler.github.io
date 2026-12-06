import numpy as np
import matplotlib.pyplot as plt
from scipy import stats
from charts import *
from registry import figure

np.random.seed(0)
blue_conversions = np.random.binomial(1, 0.01, size=4800)
red_conversions = np.random.binomial(1, 0.012, size=5200)


@figure("img/1-tl02VI9d8yvIA7o-grtcMw.webp", alt="Two overlapping bell curves: a tall narrow one labelled A and a low wide one labelled B, shifted slightly to the right. The outcomes of two experiments: which one is higher, and how sure are you?", origin="approx")
def two_experiments():
    t = np.linspace(-5.5, 6.5, 500)
    A = stats.norm.pdf(t, 0, 0.9); B = stats.norm.pdf(t, 0.5, 1.7)
    fig, ax = fig_ax(640, 300)
    for name, dens, col in (("A", A, C.c4), ("B", B, C.c1)):
        band(ax, t, np.zeros_like(t), dens, color=col, alpha=0.3)
        lines(ax, [(name, (t, dens), col)])
    ax.set_xlim(-5.5, 6.5); ax.set_ylim(0, 0.5)
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    ax.spines["left"].set_visible(False)
    return fig


@figure("img/1-S1gncwDig04Hjzw9aLJpRQ.webp", alt="Three Beta probability density curves: a=2, b=8 peaks near 0.12, a=3, b=3 is symmetric around 0.5, a=4, b=1 rises toward 1.", origin="code")
def beta_zoo():
    t = np.linspace(0, 1, 400)
    fig, ax = fig_ax(640, 360)
    lines(ax, {f"a = {a}, b = {b}": (t, stats.beta.pdf(t, a, b)) for a, b in [(2, 8), (3, 3), (4, 1)]})
    ax.set_xlim(0, 1); ax.set_ylim(0, 4.2)
    ax.set_xlabel("conversion rate"); ax.set_ylabel("density")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-qJRMxho3ndEWydHl5_XAvA.webp", alt="Beta(1, 99) prior density for conversion rates, sharply peaked near zero and flat beyond about 0.05.", origin="code")
def prior():
    t = np.linspace(0, 1, 1000)
    fig, ax = fig_ax(640, 320)
    lines(ax, (t, stats.beta.pdf(t, 1, 99)))
    ax.set_xlim(0, 1); ax.set_ylim(0, 105)
    ax.set_xlabel("conversion rate"); ax.set_ylabel("density")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-DsbfrQCasY4J2xbji6r5lg.webp", alt="Posterior densities of blue and red conversion rates: means 0.0086 and 0.011, with 94% HDIs of 0.0062 to 0.011 and 0.0085 to 0.014.", origin="code")
def posterior():
    # Beta(1, 99) prior + Bernoulli data is conjugate: the posterior is Beta(1 + k, 99 + n - k) exactly (what PyMC samples).
    fig, axes = plt.subplots(1, 2, figsize=(640 / 72, 240 / 72))
    for ax, data, name in zip(axes, (blue_conversions, red_conversions), ("blue rate", "red rate")):
        k, n = data.sum(), len(data)
        post = stats.beta(1 + k, 99 + n - k)
        samples = post.ppf((np.arange(20000) + 0.5) / 20000)   # deterministic posterior quantiles instead of random draws
        density(ax, samples, title=name)
        ax.xaxis.set_major_locator(plt.MaxNLocator(4))
        lo, hi = hdi(samples)
        ax.text((lo + hi) / 2, ax.get_ylim()[1] * 0.3, "94% HDI", ha="center", color=C.ink, fontsize=12.5)
    return fig
