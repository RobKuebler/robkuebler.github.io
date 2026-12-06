import numpy as np
import matplotlib.pyplot as plt
from scipy import stats
from style import *
from registry import figure

np.random.seed(0)
blue_conversions = np.random.binomial(1, 0.01, size=4800)
red_conversions = np.random.binomial(1, 0.012, size=5200)


@figure("img/1-tl02VI9d8yvIA7o-grtcMw.webp", alt="Two overlapping bell curves: a tall narrow one labelled A and a low wide one labelled B, shifted slightly to the right. The outcomes of two experiments: which one is higher, and how sure are you?", origin="approx")
def two_experiments():
    t = np.linspace(-5.5, 6.5, 500)
    A = stats.norm.pdf(t, 0, 0.9); B = stats.norm.pdf(t, 0.5, 1.7)
    fig, ax = fig_ax(640, 300)
    ax.fill_between(t, A, color=C.c4, alpha=0.3, lw=0); ax.plot(t, A, color=C.c4)
    ax.fill_between(t, B, color=C.c1, alpha=0.3, lw=0); ax.plot(t, B, color=C.c1)
    ax.text(0, A.max() + 0.03, "A", color=C.c4, ha="center", fontsize=17, fontweight="bold")
    ax.text(0.5, B.max() + 0.03, "B", color=C.c1, ha="center", fontsize=17, fontweight="bold")
    ax.set_xlim(-5.5, 6.5); ax.set_ylim(0, 0.5)
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    ax.spines["left"].set_visible(False)
    return fig


@figure("img/1-S1gncwDig04Hjzw9aLJpRQ.webp", alt="Three Beta probability density curves: a=2, b=8 peaks near 0.12, a=3, b=3 is symmetric around 0.5, a=4, b=1 rises toward 1.", origin="code")
def beta_zoo():
    t = np.linspace(0, 1, 400)
    fig, ax = fig_ax(640, 360)
    for (a, b), col in zip([(2, 8), (3, 3), (4, 1)], [C.primary, C.c4, C.c1]):
        ax.plot(t, stats.beta.pdf(t, a, b), color=col, label=f"a = {a}, b = {b}")
    ax.legend(loc="upper center")
    ax.set_xlim(0, 1); ax.set_ylim(0, 4.2)
    ax.set_xlabel("conversion rate"); ax.set_ylabel("density")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-qJRMxho3ndEWydHl5_XAvA.webp", alt="Beta(1, 99) prior density for conversion rates, sharply peaked near zero and flat beyond about 0.05.", origin="code")
def prior():
    t = np.linspace(0, 1, 1000)
    fig, ax = fig_ax(640, 320)
    ax.plot(t, stats.beta.pdf(t, 1, 99), color=C.primary)
    ax.text(0.08, 90, "Beta(1, 99)", color=C.primary, fontsize=14, fontweight="bold", va="center")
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
        lo_, hi_ = post.ppf([0.0005, 0.9995]); g = np.linspace(lo_, hi_, 400); d = post.pdf(g)
        # 94% HDI: shortest interval holding 94% mass
        ps = np.linspace(0, 0.06, 2001); w = post.ppf(ps + 0.94) - post.ppf(ps); i = np.argmin(w)
        lo, hi = post.ppf(ps[i]), post.ppf(ps[i] + 0.94)
        ax.plot(g, d, color=C.primary); ax.fill_between(g, d, color=C.soft, alpha=0.8)
        ax.plot([lo, hi], [0.12 * d.max()] * 2, color=C.ink, lw=5, solid_capstyle="butt")
        ax.text(post.mean(), d.max() * 1.04, f"mean = {post.mean():.2g}", ha="center", color=C.ink, fontsize=13)
        ax.text(lo, 0.19 * d.max(), f"{lo:.2g}", ha="right", va="bottom", color=C.muted, fontsize=12.5)
        ax.text(hi, 0.19 * d.max(), f"{hi:.2g}", ha="left", va="bottom", color=C.muted, fontsize=12.5)
        ax.text((lo + hi) / 2, d.max() * 0.5, "94% HDI", ha="center", color=C.ink, fontsize=13)
        ax.set_title(name, fontsize=14.5)
        ax.set_yticks([]); ax.set_ylim(0, d.max() * 1.2)
        ax.grid(False); ax.spines["left"].set_visible(False)
    return fig
