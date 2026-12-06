import numpy as np
from charts import *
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
    lines(ax, [("Train", (xt, TRAIN), C.ink)])
    lines(ax, [("Naive", (xf, NAIVE), C.c3), ("Trend", (xf, TREND), C.c4), ("ETS", (xf, ETS), C.c1)], marker=True)
    lines(ax, [("Ensemble (p = 100)", (xf, ens), C.hi)], weight="bold", marker=True, zorder=1, alpha=0.9)
    ref(ax, x=23.5, color=C.axis)
    ax.set_xlim(-0.5, 36); ax.set_ylim(320, 660)
    ticks = [0, 4, 8, 12, 16, 20, 24, 28, 32, 35]
    mon = ["Jan", "May", "Sep"]
    ax.set_xticks([0, 12, 24, 35]); ax.set_xticklabels(["Jan 1959", "Jan 1960", "Jan 1961", "Dec 1961"])
    ax.set_ylabel("airline passengers (thousands)"); ax.grid(axis="x", visible=False)
    return fig
