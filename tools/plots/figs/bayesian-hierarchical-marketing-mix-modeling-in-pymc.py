import numpy as np
import pandas as pd
from pathlib import Path
from scipy.optimize import least_squares
from style import *
from registry import figure

# Real data of the article (Garve/datasets, bhmmm.csv). PyMC is not installed here, so the Bayesian models are replaced by
# (regularised) least-squares fits of the same structure: base + sum_c coef_c * saturate(carryover(x_c)). Bands are approximate.
data = pd.read_csv(Path(__file__).parent / "data" / "bhmmm.csv")
CH = ["TV", "Radio", "Banners"]


def carryover(x, strength, length=21):
    w = strength ** np.arange(length)
    out = np.zeros(len(x))
    for i in range(length):
        out[i:] += w[i] * x[: len(x) - i]
    return out


def model(p, X):
    coef, sat, car, base = p[0:3], p[3:6], p[6:9], p[9]
    return base + sum(coef[i] * (1 - np.exp(-sat[i] * carryover(X[:, i], car[i]))) for i in range(3))


def fit(country, prior=None, lam=0.0, ridge=0.0):
    d = data[data.Country == country]
    X = d[CH].values; y = d.Sales.values
    p0 = np.array([3000, 3000, 3000, 1e-4, 1e-4, 1e-4, 0.4, 0.2, 0.2, 1000.0])
    sc = np.array([1e3] * 3 + [1e-4] * 3 + [0.1] * 3 + [1e3])
    def res(p):
        r = (model(p, X) - y) / 1e3
        extra = []
        if prior is not None:
            extra.append(lam * (p[3:9] - prior[3:9]) / sc[3:9])
        extra.append(ridge * p[0:3] / 1e3)
        return np.concatenate([r] + extra)
    lo = np.array([0] * 3 + [1e-6] * 3 + [0.0] * 3 + [0]); hi = np.array([2e4] * 3 + [1e-2] * 3 + [0.99] * 3 + [1e4])
    sol = least_squares(res, p0, bounds=(lo, hi), x_scale=sc)
    return sol.x, model(sol.x, X), y


p_de, m_de, y_de = fit("Germany")
p_at, m_at, y_at = fit("Austria")
pooled = (p_de + p_at) / 2
p_ch_h, m_ch_h, y_ch = fit("Switzerland", prior=pooled, lam=10.0, ridge=0.6)
p_ch_s, m_ch_s, _ = fit("Switzerland", ridge=3.0)
sd = lambda m, y: np.std(y - m)


def pred_axes(ax, m, y, half, title=None, ylim=None):
    x = np.arange(len(y))
    ax.fill_between(x, m - half, m + half, color=C.soft2, alpha=0.6, lw=0)
    ax.plot(x, m, color=C.c4, lw=1.4)
    ax.plot(x, y, color=C.c1, lw=1.7)
    if ylim: ax.set_ylim(*ylim)
    ax.set_xlim(-1, len(y)); ax.grid(axis="x", visible=False)
    if len(y) == 20: ax.set_xticks([0, 5, 10, 15])
    if title: ax.set_title(title)
    ax.set_yticks([0, 4000, 8000, 12000]); ax.set_yticklabels(["0", "4k", "8k", "12k"])


def legend(ax):
    ax.plot([], [], color=C.c1, label="observations"); ax.plot([], [], color=C.c4, label="mean prediction")
    ax.legend(loc="upper right", fontsize=12.5, ncol=2, handlelength=1.4, columnspacing=1.2)


@figure("img/1-jJQ-7A5OoVZugw9GNIywJg.webp", alt="Model prediction for Germany: weekly sales over 200 weeks, mean prediction (blue) and narrow band follow the observations (red) closely.", origin="approx")
def germany():
    fig, ax = fig_ax(640, 300)
    pred_axes(ax, m_de, y_de, 1.0 * sd(m_de, y_de) + 300, "Prediction for Germany", (-600, 15500)); legend(ax)
    ax.set_xlabel("week")
    return fig


@figure("img/1-XSNQTum9C6IgC9Yi5a_lFA.webp", alt="Model prediction for Switzerland from a separate model: only 20 weeks of data, the mean prediction is nearly flat and the uncertainty band is very wide.", origin="approx")
def switzerland_sep():
    fig, ax = fig_ax(640, 300)
    pred_axes(ax, m_ch_s, y_ch, 2.4 * sd(m_ch_s, y_ch), "Prediction for Switzerland (separate model)", (-2500, 14500)); legend(ax)
    ax.set_xlabel("week")
    return fig


@figure("img/1-e6kRCev6xl5JM8u4Yp2sLw.webp", alt="Weekly sales for Austria: model mean prediction (blue) with uncertainty band tracks the observed series (red) closely.", origin="approx")
def austria():
    fig, ax = fig_ax(640, 300)
    pred_axes(ax, m_at, y_at, 1.0 * sd(m_at, y_at) + 300, "Prediction for Austria", (-600, 14500)); legend(ax)
    ax.set_xlabel("week")
    return fig


@figure("img/1-u9hjOcCNI0BJT5Wp0DXn5w.webp", alt="BHMMM prediction results of Germany and Austria: mean predictions follow the observations closely in both countries.", origin="approx")
def de_at():
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(2, 1, figsize=(640 / 72, 520 / 72))
    pred_axes(axes[0], m_de, y_de, 1.0 * sd(m_de, y_de) + 300, "Germany", (-600, 15500)); legend(axes[0])
    pred_axes(axes[1], m_at, y_at, 1.0 * sd(m_at, y_at) + 300, "Austria", (-600, 14500))
    axes[1].set_xlabel("week")
    fig.tight_layout(h_pad=1.5)
    return fig


@figure("img/1-cphV9pCcFEuoST1n-mdVBA.webp", alt="Hierarchical model prediction for Switzerland over 20 weeks: mean follows observations loosely, within a wide uncertainty band.", origin="approx")
def switzerland_h():
    fig, ax = fig_ax(640, 300)
    pred_axes(ax, m_ch_h, y_ch, 2.0 * sd(m_ch_h, y_ch) + 900, "Prediction for Switzerland (hierarchical)", (-2500, 14500)); legend(ax)
    ax.set_xlabel("week")
    return fig


@figure("img/1-Ht-3Cqi_uaZWp26XAm8ivQ.webp", alt="BHMMM (left) and BMMM (right) prediction results of Switzerland: the hierarchical model follows the observations more closely with a narrower band.", origin="approx")
def ch_compare():
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(1, 2, figsize=(640 / 72, 300 / 72), sharey=True)
    pred_axes(axes[0], m_ch_h, y_ch, 2.0 * sd(m_ch_h, y_ch) + 900, "Hierarchical (BHMMM)", (-2500, 14500))
    pred_axes(axes[1], m_ch_s, y_ch, 2.4 * sd(m_ch_s, y_ch), "Separate (BMMM)", (-2500, 14500))
    for a in axes: a.set_xlabel("week")
    legend(axes[0]); axes[0].get_legend().set_visible(False)
    axes[1].plot([], [], color=C.c1, label="observations"); axes[1].plot([], [], color=C.c4, label="mean prediction")
    axes[1].legend(loc="upper right", fontsize=12, handlelength=1.2)
    fig.tight_layout(w_pad=1.5)
    return fig
