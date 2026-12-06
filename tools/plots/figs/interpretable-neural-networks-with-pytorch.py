import numpy as np
from scipy.ndimage import gaussian_filter1d
from style import *
from registry import figure

X = np.linspace(-5, 5, 100)


def curve_fig(y, title, ylim, yticks):
    fig, ax = fig_ax(640, 340)
    ax.plot(X, y, color=C.primary)
    ax.axvspan(-3, 3, color=C.soft, alpha=0.7, lw=0, zorder=0)
    ax.text(0, ylim[1] - (ylim[1] - ylim[0]) * 0.03, "range of the training data", ha="center", va="top", fontsize=12.5, color=C.subtle)
    ax.set_xlim(-5.2, 5.2); ax.set_ylim(*ylim); ax.set_yticks(yticks)
    ax.set_title(title); ax.set_xlabel("Feature value"); ax.set_ylabel("Score (impact on ŷ)")
    ax.grid(axis="x", visible=False)
    return fig


def extrapolate(f, slope_left, slope_right):
    """true shape on [-3, 3] (where the network saw data), straight lines outside - what ReLU networks do"""
    y = np.where(np.abs(X) <= 3, f(X), np.nan)
    lo, hi = f(-3.0), f(3.0)
    y = np.where(X < -3, lo + slope_left * (X + 3), y)
    y = np.where(X > 3, hi + slope_right * (X - 3), y)
    return gaussian_filter1d(y, 0.6, mode="nearest")


@figure("img/1-hs8cW_plBWB52DWe5V8bBg.webp", origin="approx",
        note="Learned score function of the block network (PyTorch not installed here): redrawn from the known shape, 3x - 1.5 with ReLU-style linear tails.",
        alt="Score of feature 1 against its value: a nearly straight rising line from about -17 at -5 to 12 at 5, i.e. a linear effect.")
def feature1():
    y = extrapolate(lambda x: 2.9 * x - 1.8 + 0.25 * np.sin(2.2 * x) * np.exp(-x ** 2 / 3), 2.9, 2.9)
    return curve_fig(y, "Feature 1", (-20, 17), [-15, -10, -5, 0, 5, 10])


@figure("img/1-GcWuUiG4bzVrJio3YRwsuw.webp", origin="approx",
        note="Learned score function of the block network, redrawn: 2x² with a flat bottom and linear tails.",
        alt="Score of feature 2 against its value: a U-shaped curve with its minimum of about -2 near 0 and scores of about 33 at both -5 and 5, i.e. a quadratic effect.")
def feature2():
    y = extrapolate(lambda x: 1.9 * x ** 2 - 1.8, -8.8, 8.8)
    return curve_fig(y, "Feature 2", (-5, 40), [0, 10, 20, 30])


@figure("img/1-BKFtqgAHXXppxwA3xBo-_g.webp", origin="approx",
        note="Learned score function of the block network, redrawn: x³ with linear tails.",
        alt="Score of feature 3 against its value: an S-shaped curve, flat around 0 and rising steeply beyond about plus or minus 2, from about -52 at -5 to 61 at 5, i.e. a cubic effect.")
def feature3():
    y = extrapolate(lambda x: 0.95 * x ** 3 + 3.3 * (1 - np.exp(-x ** 2)) * 0 + 3.0 + 0.0 * x, 13.5, 17.5)
    return curve_fig(y, "Feature 3", (-62, 72), [-40, -20, 0, 20, 40, 60])
