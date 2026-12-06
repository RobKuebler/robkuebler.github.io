import numpy as np
import matplotlib.pyplot as plt
from matplotlib.collections import PatchCollection
from matplotlib.patches import Rectangle
from matplotlib.lines import Line2D
from scipy.stats import norm
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from style import *
from registry import figure

h = lambda x: 3 * np.sin(x) + x          # the hidden function of the article
grid = np.linspace(0, 10, 400)


def sample(n, rng):
    x = rng.uniform(0, 10, n)
    return x, h(x) + rng.randn(n)


def style_xy(ax):
    ax.set_xlim(0, 10); ax.grid(axis="x", visible=False)


@figure("img/1-QW7EZqcTEPGdYsYj7333Ew.webp",
        alt="The hidden function 3 sin(x) + x on the interval 0 to 10: it rises to a first hump near x=2, dips near x=4.3, rises to a peak of 11 near x=8.2 and falls slightly towards x=10.")
def truth():
    fig, ax = fig_ax(640, 300)
    ax.plot(grid, h(grid), color=C.primary)
    style_xy(ax); ax.set_xlabel("x"); ax.set_ylabel("y without noise")
    return fig


@figure("img/1-zuq7kfN9suGc_AOwVj2FNg.webp",
        alt="Three panels, each with 10 training points scattered around the dashed true curve; the vertical dotted lines show the noise. The three samples differ visibly.",
        origin="approx", note="random draws, seed fixed; the article's seed is unknown")
def three_sets():
    rng = np.random.RandomState(3)
    fig, axs = plt.subplots(1, 3, figsize=(640 / 72, 270 / 72), sharey=True)
    for i, ax in enumerate(axs):
        x, y = sample(10, rng)
        ax.plot(grid, h(grid), color=C.subtle, ls=(0, (4, 3)), lw=1.75)
        ax.vlines(x, h(x), y, color=C.c1, lw=1.5, ls=(0, (1, 2)))
        ax.scatter(x, y, s=42, color=C.primary, zorder=4, edgecolor=C.bg, linewidth=1.25)
        style_xy(ax); ax.set_xlabel("x"); ax.set_xticks([0, 5, 10])
    axs[0].set_ylabel("y")
    axs[0].set_ylim(-2, 15)
    axs[0].legend(handles=[Line2D([], [], color=C.subtle, ls=(0, (4, 3)), lw=1.75, label="Truth"),
                           Line2D([], [], color=C.c1, ls=(0, (1, 2)), lw=1.5, label="Noise"),
                           Line2D([], [], color=C.primary, marker="o", ls="", ms=7, label="Training data")],
                  loc="upper left", fontsize=12, handlelength=1.6)
    fig.tight_layout()
    return fig


@figure("img/1-aPwClyMIAfKlA_f0hsbvMg.webp",
        alt="One training set of 10 points. The decision tree is a staircase that passes exactly through every point; the linear regression is a straight rising line that ignores the wave of the true curve.",
        origin="approx", note="random draw, seed fixed; the article's seed is unknown")
def dt_lr_one():
    rng = np.random.RandomState(3)
    for _ in range(3):
        x, y = sample(10, rng)
    dt = DecisionTreeRegressor().fit(x.reshape(-1, 1), y)
    lr = LinearRegression().fit(x.reshape(-1, 1), y)
    G = grid.reshape(-1, 1)
    fig, ax = fig_ax(640, 380)
    ax.plot(grid, h(grid), color=C.subtle, ls=(0, (4, 3)), lw=1.75)
    ax.plot(grid, dt.predict(G), color=C.primary)
    ax.plot(grid, lr.predict(G), color=C.c4)
    ax.vlines(x, h(x), y, color=C.c1, lw=1.5, ls=(0, (1, 2)))
    ax.scatter(x, y, s=42, color=C.ink, zorder=4, edgecolor=C.bg, linewidth=1.25)
    style_xy(ax); ax.set_xlabel("x"); ax.set_ylabel("y")
    ax.legend(handles=[Line2D([], [], color=C.subtle, ls=(0, (4, 3)), lw=1.75, label="Truth"),
                       Line2D([], [], color=C.primary, label="Decision tree"),
                       Line2D([], [], color=C.c4, label="Linear regression"),
                       Line2D([], [], color=C.c1, ls=(0, (1, 2)), lw=1.5, label="Noise"),
                       Line2D([], [], color=C.ink, marker="o", ls="", ms=7, label="Training data")],
              loc="upper left", fontsize=12.5)
    return fig


def band(ax, curves, color, a=0.28):
    lo, med, hi = np.percentile(curves, [5, 50, 95], axis=0)
    ax.fill_between(grid, lo, hi, color=color, alpha=a, lw=0)
    ax.plot(grid, med, color=color, lw=2)


def fits(n_rep, seed=0):
    rng = np.random.RandomState(seed)
    G = grid.reshape(-1, 1)
    dts, lrs = [], []
    for _ in range(n_rep):
        x, y = sample(10, rng)
        dts.append(DecisionTreeRegressor().fit(x.reshape(-1, 1), y).predict(G))
        lrs.append(LinearRegression().fit(x.reshape(-1, 1), y).predict(G))
    return np.array(dts), np.array(lrs)


@figure("img/1-Papn_gn1RaqqiBlCQYt3AQ.webp",
        alt="Two panels showing 3000 refits each on fresh training sets. Left: decision trees form a band that follows the dashed true curve (low bias) but is wide (high variance). Right: linear regression forms a narrower band that is a rising line and misses the wave (high bias, lower variance).",
        note="3000 refits as in the article; drawn as the 5-95 % band and the median instead of 3000 transparent lines to keep the SVG small")
def tubes():
    dts, lrs = fits(3000)
    fig, axs = plt.subplots(1, 2, figsize=(640 / 72, 320 / 72), sharey=True)
    for ax, cur, col, ttl in [(axs[0], dts, C.primary, "Decision trees"), (axs[1], lrs, C.c4, "Linear regression")]:
        band(ax, cur, col)
        ax.plot(grid, h(grid), color=C.ink, ls=(0, (4, 3)), lw=1.75)
        style_xy(ax); ax.set_xlabel("x"); ax.set_title(ttl); ax.set_ylim(-5, 15)
    axs[0].set_ylabel("prediction")
    axs[1].text(9.8, 12.2, "truth", color=C.ink, ha="right", fontsize=13)
    axs[0].text(0.3, -3.6, "band: 5-95 % of 3000 fits, line: median", color=C.muted, fontsize=11.5)
    fig.tight_layout()
    return fig


@figure("img/1-oqTLuGoHdu6EysXEikue-g.webp",
        alt="Two normal densities centred at 0: the standard normal with variance 1 is wide, the distribution of the average of 100 independent draws with variance 0.01 is ten times narrower and much taller.")
def normals():
    xs = np.linspace(-4.5, 4.5, 800)
    fig, ax = fig_ax(640, 330)
    for sd, col, lab in [(1, C.c4, "Variance 1"), (0.1, C.primary, "Variance 0.01")]:
        ax.plot(xs, norm.pdf(xs, 0, sd), color=col)
        m = np.abs(xs) <= 3 * sd
        ax.fill_between(xs[m], norm.pdf(xs[m], 0, sd), color=col, alpha=0.18, lw=0)
    ax.text(1.0, 0.33, "Variance 1", color=C.c4, fontweight="bold", fontsize=14)
    ax.text(0.45, 3.4, "Variance 0.01", color=C.primary, fontweight="bold", fontsize=14)
    ax.set_xlim(-4.5, 4.5); ax.set_ylim(0, 4.3)
    ax.set_xlabel("value"); ax.set_ylabel("density")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-iCVw4SwwmHk8E1UChtJBRw.webp",
        alt="Decision tree fits (wide lake-coloured band) and random forest fits (narrower green band) from 1000-style refits on 10 points each. Both bands are centred on the dashed true curve, but the random forest band is clearly thinner.",
        note="400 refits (the article used 1000, 100 trees per forest) shown as 5-95 % bands and medians")
def dt_vs_rf():
    rng = np.random.RandomState(1)
    G = grid.reshape(-1, 1)
    dts, rfs = [], []
    for _ in range(400):
        x, y = sample(10, rng)
        dts.append(DecisionTreeRegressor().fit(x.reshape(-1, 1), y).predict(G))
        rfs.append(RandomForestRegressor(n_estimators=100, n_jobs=1).fit(x.reshape(-1, 1), y).predict(G))
    fig, ax = fig_ax(640, 360)
    band(ax, np.array(dts), C.c4, 0.22)
    band(ax, np.array(rfs), C.primary, 0.4)
    ax.plot(grid, h(grid), color=C.ink, ls=(0, (4, 3)), lw=1.75)
    style_xy(ax); ax.set_ylim(-3, 15); ax.set_xlabel("x"); ax.set_ylabel("prediction")
    ax.text(0.2, 13.6, "Decision trees", color=C.c4, fontweight="bold")
    ax.text(0.2, 12.0, "Random forests", color=C.primary, fontweight="bold")
    ax.text(0.2, 10.4, "truth", color=C.ink, fontweight="bold")
    return fig


f2 = lambda x1, x2: 3 * np.sin(x1 + x2) + x1 - x2


def sample2d(n, rng):
    X = rng.uniform(0, 10, (n, 2))
    return X, f2(X[:, 0], X[:, 1]) + rng.randn(n)


VMIN, VMAX = -6, 10
SEED_DATA = 21  # new random dataset: shown in the scatter plot and used as the first panel of both mosaics


@figure("img/1-pjyD6jmAWRZInlI58xja_g.webp",
        alt="50 random points in the square from 0 to 10 in both features, coloured by their value: high values (dark green) in the bottom right, low values (pale) in the top left.",
        origin="approx", note="random draw, seed fixed; the article's seed is unknown")
def scatter2d():
    X, y = sample2d(50, np.random.RandomState(SEED_DATA))
    fig, ax = fig_ax(640, 420)
    sc = ax.scatter(X[:, 0], X[:, 1], c=y, cmap=seq_cmap, vmin=VMIN, vmax=VMAX, s=70, edgecolor=C.muted, linewidth=0.75, zorder=3)
    ax.set_xlim(0, 10); ax.set_ylim(0, 10); ax.set_xlabel("x_1"); ax.set_ylabel("x_2")
    cb = fig.colorbar(sc, ax=ax, pad=0.02, fraction=0.04)
    cb.outline.set_visible(False); cb.set_label("y"); cb.ax.tick_params(length=0)
    return fig


def leaves(tree, lo=(0, 0), hi=(10, 10)):
    t = tree.tree_
    out = []
    def rec(n, a, b):
        if t.children_left[n] == -1:
            out.append((a, b, t.value[n][0][0])); return
        f, th = t.feature[n], t.threshold[n]
        b1 = list(b); b1[f] = th
        a2 = list(a); a2[f] = th
        rec(t.children_left[n], a, tuple(b1)); rec(t.children_right[n], tuple(a2), b)
    rec(0, tuple(lo), tuple(hi))
    return out


def merged_rects(L, ex):
    """Greedy merge of equal-level cells (horizontal runs, then identical runs in consecutive rows) -> few rectangles."""
    n = L.shape[0]; rows = []
    for i in range(n):
        runs, s = [], 0
        for j in range(1, n + 1):
            if j == n or L[i, j] != L[i, s]:
                runs.append((s, j, L[i, s])); s = j
        rows.append(runs)
    open_, out = {}, []
    for i in range(n + 1):
        cur = {r: i for r in rows[i]} if i < n else {}
        new = {}
        for r, i0 in open_.items():
            if r in cur: new[r] = i0; del cur[r]
            else: out.append((r, i0, i))
        new.update(cur); open_ = new
    rects = [Rectangle((ex[a], ex[i0]), ex[b] - ex[a], ex[i1] - ex[i0]) for (a, b, lv), i0, i1 in out]
    cols = [seq_cmap(lv / 39) for (a, b, lv), i0, i1 in out]
    return rects, cols


def mosaic(kind, seed):
    rng = np.random.RandomState(seed)
    fig, axs = plt.subplots(3, 3, figsize=(8.4, 8.4))
    n = 28  # finer than the 13-level contour: blocky forest, smooth colour scale
    ex = np.linspace(0, 10, n + 1); g = (ex[:-1] + ex[1:]) / 2
    gx, gy = np.meshgrid(g, g)
    P = np.c_[gx.ravel(), gy.ravel()]
    for k, ax in enumerate(axs.ravel()):
        X, y = sample2d(50, np.random.RandomState(SEED_DATA)) if k == 0 else sample2d(50, rng)
        if kind == "dt":
            dt = DecisionTreeRegressor().fit(X, y)
            rects = [Rectangle((a[0], a[1]), b[0] - a[0], b[1] - a[1]) for a, b, v in leaves(dt)]
            cols = [seq_cmap((v - VMIN) / (VMAX - VMIN)) for a, b, v in leaves(dt)]
            ax.add_collection(PatchCollection(rects, facecolors=cols, edgecolors=cols, linewidths=0.6))
        else:
            rf = RandomForestRegressor(n_estimators=100, max_features=1, random_state=0).fit(X, y)
            Z = rf.predict(P).reshape(gx.shape)
            L = np.clip(np.round((Z - VMIN) / (VMAX - VMIN) * 39), 0, 39).astype(int)  # 40 colour levels
            rects, cols = merged_rects(L, ex)
            ax.add_collection(PatchCollection(rects, facecolors=cols, edgecolors=cols, linewidths=0.4, antialiaseds=False))
        ax.set_xlim(0, 10); ax.set_ylim(0, 10); ax.set_aspect("equal")
        ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
        for s in ax.spines.values(): s.set_visible(True); s.set_color(C.axis); s.set_linewidth(1)
    fig.subplots_adjust(wspace=0.04, hspace=0.04, left=0, right=1, top=1, bottom=0)
    return fig


@figure("img/1-sO5wuQn9pHZWE_EGJsDYmQ.webp",
        alt="Nine decision tree predictions on the unit square, each trained on a different random sample of 50 points. All show high values (dark) bottom right and low values (pale) top left, but the blocky rectangle layouts differ strongly from tree to tree.",
        origin="code", note="real DecisionTreeRegressor fits; first panel = the dataset of the scatter plot; exact tree leaves drawn as rectangles (no bitmap); random draws, seed fixed")
def mosaic_dt():
    return mosaic("dt", 11)


@figure("img/1-kXD-qM07FkYPCF6AkasZSg.webp",
        alt="Nine random forest predictions on the unit square, each trained on a different random sample of 50 points. All show high values (dark) bottom right and low values (pale) top left, and the nine pictures look much more alike and smoother than the decision trees.",
        origin="code", note="real RandomForestRegressor fits (100 trees); first panel = the dataset of the scatter plot; contour fill of the forest prediction on a 100x100 grid; random draws, seed fixed")
def mosaic_rf():
    return mosaic("rf", 11)
