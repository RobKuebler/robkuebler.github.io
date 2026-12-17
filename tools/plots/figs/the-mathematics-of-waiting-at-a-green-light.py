import contextlib, io, pathlib
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Circle
from scipy import stats
import charts as ch
from charts import WEIGHT, DASH
from style import *
from registry import figure

# run the article's own code (tools/articles/the-mathematics-of-waiting-at-a-green-light/article.py) and use its variables
SRC = pathlib.Path(__file__).resolve().parents[2] / "articles" / "the-mathematics-of-waiting-at-a-green-light" / "article.py"
A = {"__name__": "__article__"}
with contextlib.redirect_stdout(io.StringIO()):
    exec(SRC.read_text(), A)


def _car(ax, x, y, color, w=1.0, h=0.42):
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h, boxstyle="round,pad=0,rounding_size=0.12", fc=color, ec="none", zorder=3))


def _light(ax, x, y):
    ax.add_patch(FancyBboxPatch((x - 0.17, y - 0.42), 0.34, 0.84, boxstyle="round,pad=0,rounding_size=0.08", fc=C.ink, ec="none", zorder=3))
    for k, col in enumerate([C.muted, C.muted, C.primary]):
        ax.add_patch(Circle((x, y + 0.26 - 0.26 * k), 0.09, fc=col if k < 2 else C.go, ec="none", zorder=4))
    ax.plot([x, x], [y - 0.42, y - 0.95], color=C.ink, lw=2.5, zorder=2)  # raw: pole


@figure("img/queue.webp",
        alt="Two queues of five cars in front of a traffic light. In the top queue, every driver watches the light, drawn as arrows from the light to each car. In the bottom queue, only the first driver watches the light, and every other driver watches the car in front, drawn as arrows from each car to the next one.")
def queue():
    fig, ax = fig_ax(640, 300)
    ax.set_xlim(-0.2, 9.4); ax.set_ylim(-0.55, 4.6); ax.axis("off")
    xs = [6.6 - 1.4 * i for i in range(5)]
    for row, (y, title, color) in enumerate([(2.6, "Everybody watches the light", C.primary), (0.35, "Everybody follows the car in front", C.c1)]):
        ax.plot([-0.1, 8.1], [y - 0.32, y - 0.32], color=C.axis, lw=1.25, zorder=1)  # raw: road
        ax.plot([7.45, 7.45], [y - 0.32, y + 0.32], color=C.ink, lw=2, zorder=1)  # raw: stop line
        _light(ax, 8.15, y + 0.55)
        ax.text(-0.1, y + (1.75 if row == 0 else 1.15), title, fontsize=14, color=C.ink, fontweight="600", va="center")
        for i, x in enumerate(xs):
            _car(ax, x, y, color)
            ax.text(x, y, str(i + 1), ha="center", va="center", fontsize=12.5, color=C.bg, zorder=4, fontweight="600")
            if row == 0 or i == 0:
                ax.add_patch(FancyArrowPatch((7.98, y + 0.62), (x + 0.1, y + 0.25), connectionstyle=f"arc3,rad={0.12 + 0.01 * i}",
                                             arrowstyle="-|>,head_length=5,head_width=3", color=C.muted, lw=1.25, zorder=2))
            elif i > 0:
                ax.add_patch(FancyArrowPatch((xs[i - 1] - 0.15, y + 0.25), (x + 0.15, y + 0.25), connectionstyle="arc3,rad=0.6",
                                             arrowstyle="-|>,head_length=5,head_width=3", color=C.muted, lw=1.25, zorder=2))
    return fig


@figure("img/reaction-times.webp",
        alt="The density of the fitted shifted lognormal reaction time. It is zero below the shift of 0.27 seconds, peaks just under one second, and has a long right tail beyond 3 seconds. The median, at about 1.25 seconds, is marked left of the mean at 1.48 seconds.")
def reaction_times():
    c, mu, sigma = A["c"], A["mu"], A["sigma"]
    t = np.linspace(0, 5, 600)
    d = stats.lognorm.pdf(t - c, sigma, scale=np.exp(mu))
    fig, ax = fig_ax(640, 300)
    ax.fill_between(t, d, color=C.soft, lw=0); ax.plot(t, d, color=C.primary, lw=WEIGHT["normal"])
    med, mean = c + np.exp(mu), A["mean"]
    for v, lab, dy in [(med, "median", 0.06), (mean, "mean", 0.0)]:
        h = stats.lognorm.pdf(v - c, sigma, scale=np.exp(mu))
        ax.plot([v, v], [0, h], color=C.ink, lw=WEIGHT["thin"], ls=DASH)
        ax.text(v + 0.08, h + dy, lab, fontsize=13, color=C.ink, va="bottom")
    ax.set_xlabel("Reaction time (seconds)"); ax.set_xlim(0, 5); ax.set_ylim(0, None)
    ch._clean_y(ax)
    return fig


@figure("img/car-10.webp",
        alt="Histograms of the start time of car 10 over 100,000 simulated queues. If everybody watches the light, the start times cluster between 2 and 5 seconds around a mean of 3.2 seconds. If everybody follows the car in front, they form a wide bell around 14.8 seconds, from about 9 to 22 seconds.")
def car_10():
    fig, ax = fig_ax(640, 320)
    bins = np.arange(0, 26, 0.4)
    for T, col, lab, x in [(A["T_watch"][:, 9], C.primary, "everybody watches the light", 4.2), (A["T_follow"][:, 9], C.c1, "everybody follows", 17.0)]:
        ax.hist(T, bins=bins, color=col, alpha=0.85, edgecolor=C.bg, linewidth=0.6, density=True, zorder=3)
        ax.text(x, 0.34 if col == C.primary else 0.17, f"{lab}\nmean {T.mean():.1f} s", fontsize=13, color=col, va="bottom")
    ax.set_xlabel("Start time of car 10 (seconds)"); ax.set_xlim(0, 25)
    ax.grid(axis="x", visible=False); ch._clean_y(ax)
    return fig


@figure("img/mean-vs-n.webp",
        alt="Average start time against the position in the queue, from car 1 to car 30, with bands from the 10% to the 90% quantile. If everybody follows, the start time grows in a straight line to about 44 seconds for car 30, and the band widens. If everybody watches the light, the curve flattens out and car 30 starts after about 4 seconds on average.")
def mean_vs_n():
    n = np.arange(1, A["n_cars"] + 1)
    fig, ax = fig_ax(640, 380)
    for T, col, lab, xy in [(A["T_follow"], C.c1, "everybody follows", (13, 31)), (A["T_watch"], C.primary, "everybody watches the light", (15, 8.5))]:
        lo, hi = np.quantile(T, [0.1, 0.9], axis=0)
        ch.band(ax, n, lo, hi, color=col, alpha=0.2)
        ax.plot(n, T.mean(axis=0), color=col, lw=WEIGHT["normal"])
        ax.text(*xy, lab, color=col, fontsize=13, ha="right" if col == C.c1 else "left", va="center")
    ax.set_xlabel("Position in the queue"); ax.set_ylabel("Start time (seconds)")
    ax.set_xlim(1, 30); ax.set_ylim(0, None)
    return fig


@figure("img/gumbel.webp",
        alt="Histograms of the normalized maximum of n standard normal variables for n = 10 and n = 1000, each compared with the Gumbel density. For n = 1000 the histogram is close to the Gumbel curve, for n = 10 it is a bit off, with a lower peak and less mass in the right tail.")
def gumbel():
    rng = np.random.default_rng(1)
    fig, axes = plt.subplots(1, 2, figsize=(640 / 72, 260 / 72), sharey=True)
    g = np.linspace(-3, 6, 300)
    for ax, n in zip(axes, [10, 1000]):
        Z = np.concatenate([rng.standard_normal((10_000, n)).max(axis=1) for _ in range(5)])
        a = np.sqrt(2 * np.log(n)); b = a - (np.log(np.log(n)) + np.log(4 * np.pi)) / (2 * a)
        ax.hist(a * (Z - b), bins=np.arange(-3, 6, 0.25), density=True, color=C.c4, edgecolor=C.bg, linewidth=0.6, zorder=3)
        ax.plot(g, stats.gumbel_r.pdf(g), color=C.primary, lw=WEIGHT["normal"], zorder=4)
        ax.set_title(f"n = {n}", fontsize=14); ax.grid(axis="x", visible=False); ch._clean_y(ax)
    axes[0].text(1.4, 0.3, "Gumbel", color=C.primary, fontsize=13)
    return fig


def _dark(rgba):  # white text on cells darker than this (relative luminance)
    r, g, b = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in rgba[:3]]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.2


@figure("img/heatmap.webp",
        alt="Heatmap of the average start time by position in the queue, from car 1 to car 15, and share p of light watchers, from 0 to 1 in steps of 0.1, with the value in every cell. The start time grows from left to right, fastest for p = 0, where car 15 needs 22.2 seconds. For p = 1, car 15 starts after 3.5 seconds. Car 10 needs 14.8 seconds for p = 0, 8.6 for p = 0.5, 5.2 for p = 0.8, 4.1 for p = 0.9 and 3.2 for p = 1.")
def heatmap():
    n, ps = 15, np.round(np.arange(0, 1.0001, 0.1), 1)
    Z = np.array([A["ET"][p][:n] for p in ps])
    fig, ax = fig_ax(640, 420)
    mesh = ax.pcolormesh(np.arange(0.5, n + 1), np.arange(-0.05, 1.1, 0.1), Z, cmap=seq_cmap, edgecolors=C.bg, linewidth=1)  # raw: ch.heat has no cell coordinates
    ax.grid(False)
    for p, row in zip(ps, Z):
        for i, v in enumerate(row):
            ax.text(i + 1, p, f"{v:.1f}", ha="center", va="center", fontsize=11, color=C.bg if _dark(mesh.cmap(mesh.norm(v))) else C.ink)
    ax.set_xlabel("Position in the queue"); ax.set_ylabel("Share p of light watchers")
    ax.set_xticks(range(1, n + 1)); ax.set_yticks(ps); ax.set_yticklabels([f"{round(p * 100)}%" for p in ps])
    ax.tick_params(length=0)
    for sp in ax.spines.values(): sp.set_visible(False)
    return fig
