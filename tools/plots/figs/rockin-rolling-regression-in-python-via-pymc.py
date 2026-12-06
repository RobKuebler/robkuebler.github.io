import os
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from style import *
from registry import figure

data = pd.read_csv(os.path.join(os.path.dirname(__file__), "..", "data", "rolling_data.csv"), index_col="t")
T = np.arange(len(data))
X, Y = data["x"].values, data["y"].values


def rolling(w):
    slopes, intercepts = [], []
    for i in range(len(data) - w):
        lr = LinearRegression().fit(data.loc[i:i + w, ["x"]], data.loc[i:i + w, "y"])
        intercepts.append(lr.intercept_); slopes.append(lr.coef_[0])
    return np.array(slopes), np.array(intercepts)


def tline(vals, x0, ylabel, ylim=None, w=640, h=300):
    fig, ax = fig_ax(w, h)
    ax.plot(np.arange(x0, x0 + len(vals)), vals, color=C.primary, lw=1.75)
    ax.set_xlim(0, 1000); ax.set_xlabel("time"); ax.set_ylabel(ylabel)
    ax.grid(axis="x", visible=False)
    return fig, ax


from matplotlib.colors import ListedColormap
TCMAP = ListedColormap(seq_cmap(np.linspace(0.3, 1, 256)))


def tscatter(ax):
    sc = ax.scatter(X, Y, c=T, cmap=TCMAP, s=14, lw=0, vmin=0, vmax=1000)
    ax.set_xlabel("x"); ax.set_ylabel("y")
    return sc


def cbar(fig, sc, ax):
    cb = fig.colorbar(sc, ax=ax, pad=0.02, aspect=25, ticks=[0, 250, 500, 750, 1000])
    cb.outline.set_visible(False); cb.set_label("time"); cb.ax.tick_params(length=0)


@figure("img/1-JbSNi9qq97mDs5_iINhLmA.webp", alt="Two noisy time series over 1000 time steps, x and y. Both wander upward overall, y stays above x, and they rise and fall together around 300 and 670 but move in opposite directions around 720 to 950.", origin="code")
def series():
    fig, ax = fig_ax(640, 320)
    ax.plot(T, Y, color=C.c1, lw=1.25); ax.plot(T, X, color=C.c4, lw=1.25)
    ax.text(1010, Y[-1], "y", color=C.c1, fontweight="bold", va="center", fontsize=15)
    ax.text(1010, X[-1] - 1, "x", color=C.c4, fontweight="bold", va="center", fontsize=15)
    ax.set_xlim(0, 1040); ax.set_xlabel("time"); ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-oDhDZaCn0gjipBZ8r7Ps2g.webp", alt="Scatter plot of x against y, one point per time step, shaded by time from light at the lower left (early) to dark at the upper right (late). The cloud drifts diagonally and is made of time-ordered clusters.", origin="code")
def scatter():
    fig, ax = fig_ax(640, 380)
    sc = tscatter(ax); cbar(fig, sc, ax)
    return fig


@figure("img/1-QVO0B5M4UACvvGVkpAkwgw.webp", alt="The same time-shaded scatter plot with one straight regression line (slope 0.593, intercept 18.46). It follows the overall trend but misses the individual time clusters.", origin="code")
def scatter_lr():
    lr = LinearRegression().fit(data[["x"]], data["y"])
    fig, ax = fig_ax(640, 380)
    sc = tscatter(ax); cbar(fig, sc, ax)
    xs = np.array([X.min(), X.max()])
    ax.plot(xs, lr.predict(pd.DataFrame({"x": xs})), color=C.hi_stroke, lw=2.5)
    return fig


@figure("img/1-XwnCNS1YVUVbg8C3UxBDPw.webp", alt="Rolling-regression slope over time with window length 30. It swings irregularly between about -1 and 1, changing sign many times.", origin="code")
def slope30():
    s, _ = rolling(30)
    fig, ax = tline(s, 30, "slope")
    ax.axhline(0, color=C.axis, lw=1.25)
    return fig


@figure("img/1-9XNTxEFIXjSZoxOJWSAQ3w.webp", alt="Rolling-regression intercept over time with window length 30. It trends upward from about 3 to over 40 with jagged jumps.", origin="code")
def intercept30():
    _, b = rolling(30)
    return tline(b, 30, "intercept")[0]


@figure("img/1-9fTYqmLNQiX-WVsDGVy1xw.webp", alt="Rolling-regression slope over time with window length 200. Smoother than window 30, it wanders between about -0.6 and 0.4 around zero.", origin="code")
def slope200():
    s, _ = rolling(200)
    fig, ax = tline(s, 200, "slope")
    ax.axhline(0, color=C.axis, lw=1.25)
    return fig


@figure("img/1-F1w8MagSpwdZrHxk0k2jJQ.webp", alt="Rolling-regression intercept over time with window length 200. It rises smoothly from about 3 to about 30 with a late bump.", origin="code")
def intercept200():
    _, b = rolling(200)
    return tline(b, 200, "intercept")[0]


@figure("img/1-p11SAYLTk5cAI3lGfStvEQ.webp", alt="A Gaussian random walk a over t from 0 to 20, wandering upward from 0 to about 12.", origin="code")
def walk():
    np.random.seed(0)
    a = [0]
    for t in range(20):
        a.append(np.random.normal(a[-1], 1))
    fig, ax = fig_ax(640, 300)
    ax.plot(a, color=C.primary)
    ax.set_xlabel("t"); ax.set_ylabel("a"); ax.set_xticks([0, 5, 10, 15, 20]); ax.grid(axis="x", visible=False)
    return fig


# --- Bayesian model: real PyMC run of the article code (pymc 5.10.4, 2 chains x 500 draws, 1000 tune),
# see figs/data/run_rolling.py (venv tools/plots/.venv-pymc). Posterior summaries are stored in rolling_post.npz.
Z = np.load(os.path.join(os.path.dirname(__file__), "data", "rolling_post.npz"))
RNOTE = "Real PyMC run of the article's model (pymc 5.10.4, 2 chains x 500 draws; chains mixed only moderately, as is typical for this model)."


TRUE_A = np.sin(T / 20) / 3
TRUE_B = np.sqrt(T)


def band(kind, truth):
    k = 0 if kind == "slope" else 1
    mu, s = (Z["slope_mean"], Z["slope_std"]) if k == 0 else (Z["int_mean"], Z["int_std"])
    fig, ax = fig_ax(640, 320)
    ax.fill_between(T, mu - 2 * s, mu + 2 * s, color=C.primary, alpha=0.18, lw=0)
    ax.plot(T, mu, color=C.primary, lw=1.5)
    if truth:
        ax.plot(T, TRUE_A if k == 0 else TRUE_B, color=C.ink, lw=1.5, ls=(0, (4, 3)))
    ax.set_xlim(0, 1000); ax.set_xlabel("time"); ax.set_ylabel(kind); ax.grid(axis="x", visible=False)
    return fig, ax


@figure("img/1-ErvXa3uxFzyQ4tVerwWz8A.webp", alt="Posterior predictive check: many posterior-sample density curves in green hug the observed density of y (black) closely, from about -2 to 38, with peaks near 5, 11, 22 and 28.", origin="code", note=RNOTE)
def ppc():
    from scipy.stats import gaussian_kde
    grid = np.linspace(-4, 40, 300)
    fig, ax = fig_ax(640, 320)
    for ys in Z["ypp"]:
        ax.plot(grid, gaussian_kde(ys)(grid), color=C.primary, alpha=0.18, lw=1.25)
    ax.plot(grid, gaussian_kde(Y)(grid), color=C.ink, lw=3)
    ax.set_xlabel("y"); ax.set_yticks([]); ax.grid(axis="y", visible=False); ax.set_xlim(-4, 40)
    ax.text(0.02, 0.93, "observed", color=C.ink, transform=ax.transAxes, fontweight="bold", fontsize=14)
    ax.text(0.02, 0.84, "posterior predictive samples", color=C.primary, transform=ax.transAxes, fontweight="bold", fontsize=14)
    return fig


@figure("img/1-cC_u31301BzBYRYEkRHPew.webp", alt="Estimated slope over time from the Bayesian rolling model: a smooth wavy line oscillating between about -0.3 and 0.3 with a shaded plus-minus 2 sigma band.", origin="code", note=RNOTE)
def post_slope():
    fig, ax = band("slope", False)
    ax.text(0.99, 0.04, "mean ± 2σ band", ha="right", transform=ax.transAxes, color=C.primary, fontsize=13)
    return fig


@figure("img/1-EALaiRm3dapnvZAFWeVy0A.webp", alt="Estimated slope with uncertainty band and the dashed true slope sin(t/20)/3; the estimate follows the true oscillation.", origin="code", note=RNOTE)
def post_slope_truth():
    fig, ax = band("slope", True)
    ax.text(0.99, 0.04, "dashed: true slope", ha="right", transform=ax.transAxes, color=C.ink, fontsize=13)
    return fig


@figure("img/1-7qSWkTW5NvPMBhzsFefZvg.webp", alt="Estimated intercept over time with uncertainty band and dashed true curve sqrt(t), rising from 0 to about 32.", origin="code", note=RNOTE)
def post_intercept():
    fig, ax = band("intercept", True)
    ax.text(0.99, 0.04, "dashed: true intercept", ha="right", transform=ax.transAxes, color=C.ink, fontsize=13)
    return fig


@figure("img/1-Hi4u7BEkqTtwo586Ac6Yfw.webp", alt="Time-shaded scatter of y against x with a line that traces the true model y = sin(t/20)/3 * x + sqrt(t) through the cloud as time goes on, wiggling with the data.", origin="code")
def true_line():
    fig, ax = fig_ax(640, 380)
    sc = tscatter(ax); cbar(fig, sc, ax)
    ax.plot(X, TRUE_A * X + TRUE_B, color=C.hi_stroke, lw=1.5)
    return fig
