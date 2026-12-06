import numpy as np
import matplotlib.pyplot as plt
from scipy.stats import beta
from style import *
from registry import figure

PRIORS = [(10, 10, "Coin is\nabout fair"), (1, 10, "Biased\ntowards 0"), (0.5, 0.5, "Biased towards\n0 or 1"), (1, 1, "No idea\nat all")]
theta = np.linspace(0.0005, 0.9995, 1000)
ones, n = 57, 100


def grid(curves, titles, ylims, ticks):
    fig, axs = plt.subplots(1, 4, figsize=(640 / 72, 240 / 72))
    for ax, y, t, yl, tk in zip(axs, curves, titles, ylims, ticks):
        ax.plot(theta, y, color=C.primary)
        ax.set_title(t, fontsize=12.5, loc="left", pad=8, linespacing=1.2)
        ax.set_xlim(0, 1); ax.set_ylim(*yl); ax.set_yticks(tk); ax.set_xticks([0, 0.5, 1]); ax.set_xticklabels(["0", "0.5", "1"])
        ax.set_xlabel("θ")
    fig.subplots_adjust(wspace=0.5)
    return fig


@figure("img/1-z5Y7acKqJi0dH61mTHRbLQ.webp",
        alt="Four prior distributions for the coin bias theta: a bump around 0.5 for 'about fair', a curve falling from 10 at zero for 'biased towards 0', a U shape for 'biased towards 0 or 1', and a flat line for 'no idea at all'.", origin="code")
def priors():
    curves = [beta.pdf(theta, a, b) for a, b, _ in PRIORS]
    return grid(curves, [t for *_, t in PRIORS], [(0, 3.8), (0, 10.5), (0, 3.1), (0, 1.5)], [[0, 1, 2, 3], [0, 5, 10], [0, 1, 2, 3], [0, 0.5, 1, 1.5]])


@figure("img/1-vA6nmQGc0OO5xfbalQz95Q.webp",
        alt="Posterior density of the coin bias theta after 100 tosses with 57 ones and a Beta(2, 2) prior: a bell curve with its peak near 0.57 at a density of about 8.", origin="code")
def posterior100():
    fig, ax = fig_ax(640, 300)
    y = beta.pdf(theta, 2 + ones, 2 + n - ones)
    ax.fill_between(theta, y, color=C.soft, lw=0)
    ax.plot(theta, y, color=C.primary)
    j = int(np.argmax(y)); m = theta[j]   # the marker sits exactly on the highest point of the plotted curve
    ax.plot([m], [y[j]], "o", ms=8, color=C.hi, mec=C.bg, mew=2, zorder=5)
    ax.annotate("mode ≈ %.2f" % m, (m, y[j]), (14, -4), textcoords="offset points", color=C.ink, fontsize=13, va="center")
    ax.set_xlim(0, 1); ax.set_ylim(0, 9.5)
    ax.set_xlabel("θ"); ax.set_ylabel("posterior density")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-sfhZ86JUAmovPkmauCDMzQ.webp",
        alt="Animation of the posterior of the coin bias theta as the tosses come in: after 100, 200, 300, 400 and 500 tosses the curve gets narrower and higher, ending with a peak near 18 around 0.55.", origin="code",
        note="The tosses after the first 100 are regenerated (275 ones of 500 in total, theta=0.55 as in the article).",
        labels=["100 tosses", "200 tosses", "300 tosses", "400 tosses", "500 tosses"])
def posterior_100_500():
    figs = []
    for tosses, k in [(100, ones), (200, 113), (300, 168), (400, 222), (500, 275)]:
        fig, ax = fig_ax(640, 300)
        y = beta.pdf(theta, 2 + k, 2 + tosses - k)
        ax.fill_between(theta, y, color=C.soft, lw=0)
        ax.plot(theta, y, color=C.primary)
        ax.set_xlim(0.3, 0.8); ax.set_ylim(0, 19.5)
        ax.set_xlabel("θ"); ax.set_ylabel("posterior density")
        ax.grid(axis="x", visible=False)
        figs.append(fig)
    return figs


@figure("img/1-t-fdU3r2FBoD__gxsTOiRA.webp",
        alt="The four posteriors that result from the four priors after 100 tosses. All are narrow bell curves peaking between 0.5 and 0.6 with a density of about 8, so the prior hardly matters.", origin="code")
def posteriors():
    curves = [beta.pdf(theta, a + ones, b + n - ones) for a, b, _ in PRIORS]
    return grid(curves, [t for *_, t in PRIORS], [(0, 9.5)] * 4, [[0, 2, 4, 6, 8]] * 4)
