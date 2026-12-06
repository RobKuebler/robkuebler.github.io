import numpy as np
from style import *
from registry import figure

TRAIN = [360, 342, 406, 396, 420, 472, 548, 559, 463, 407, 362, 405, 417, 391, 419, 461, 472, 535, 622, 606, 508, 461, 390, 432]
# forecasts of the original plot (sktime NaiveForecaster / ETS / trend), read off the image
ETS = [441, 418, 476, 470, 478, 545, 616, 612, 517, 452, 389, 432]
TREND = np.linspace(473, 502, 12)
NAIVE = np.full(12, 432.0)


def gen_mean(preds, p):
    return np.mean(np.power(preds, p), axis=0) ** (1 / p)


@figure("img/1-N-rKhftN-sSwM2acu0-huQ.webp", origin="approx",
        alt="Airline passengers: two years of training data (1959-1960) and 1961 forecasts of a naive model (flat), an ETS model, a trend model and the generalized ensemble with p=100, which follows the highest forecast at almost every month.",
        note="Ensemble recomputed with the article's generalized mean (p=100); the three base forecasts are digitised from the original (sktime not re-run).")
def forecast():
    ens = gen_mean(np.array([NAIVE, ETS, TREND]), 100)
    xt = np.arange(24); xf = np.arange(24, 36)
    fig, ax = fig_ax(640, 340)
    ax.plot(xt, TRAIN, color=C.ink, lw=2)
    for y, c, lab, dy in [(NAIVE, C.c3, "Naive", 0), (TREND, C.c4, "Trend", 0), (ETS, C.c1, "ETS", 0)]:
        ax.plot(xf, y, color=c, lw=2, marker="o", ms=4)
    ax.plot(xf, ens, color=C.hi, lw=3.5, marker="o", ms=5, zorder=1, alpha=0.9)
    ax.axvline(23.5, color=C.axis, lw=1.25, ls=(0, (4, 4)))
    ax.text(10, 345, "Train", color=C.ink, fontweight="bold", ha="center", fontsize=14)
    ax.text(36.4, NAIVE[-1] - 18, "Naive", color=C.c3, fontweight="bold", va="center", fontsize=13.5)
    ax.text(36.4, TREND[-1] + 8, "Trend", color=C.c4, fontweight="bold", va="center", fontsize=13.5)
    ax.text(30.4, 640, "ETS", color=C.c1, fontweight="bold", va="center", ha="right", fontsize=13.5)
    ax.text(32.6, 588, "Ensemble (p = 100)", color=C.hi_stroke, fontweight="bold", va="center", ha="left", fontsize=13.5)
    ax.set_xlim(-0.5, 41); ax.set_ylim(320, 660)
    ticks = [0, 4, 8, 12, 16, 20, 24, 28, 32, 35]
    mon = ["Jan", "May", "Sep"]
    ax.set_xticks([0, 12, 24, 35]); ax.set_xticklabels(["Jan 1959", "Jan 1960", "Jan 1961", "Dec 1961"])
    ax.set_ylabel("airline passengers (thousands)"); ax.grid(axis="x", visible=False)
    return fig
