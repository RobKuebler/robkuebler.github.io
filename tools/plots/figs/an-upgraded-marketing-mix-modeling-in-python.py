import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy.signal import convolve2d
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.utils.validation import check_is_fitted, check_array, validate_data
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LinearRegression
from style import *
from registry import figure


class ExponentialSaturation(BaseEstimator, TransformerMixin):
    def __init__(self, a=1.):
        self.a = a

    def fit(self, X, y=None):
        X = check_array(X)
        validate_data(self, X, reset=True)
        return self

    def transform(self, X):
        check_is_fitted(self)
        X = check_array(X)
        validate_data(self, X, reset=False)
        return 1 - np.exp(-self.a * X)


class ExponentialCarryover(BaseEstimator, TransformerMixin):
    def __init__(self, strength=0.5, length=1):
        self.strength = strength
        self.length = length

    def fit(self, X, y=None):
        X = check_array(X)
        validate_data(self, X, reset=True)
        self.sliding_window_ = (self.strength ** np.arange(self.length + 1)).reshape(-1, 1)
        return self

    def transform(self, X: np.ndarray):
        check_is_fitted(self)
        X = check_array(X)
        validate_data(self, X, reset=False)
        convolution = convolve2d(X, self.sliding_window_)
        if self.length > 0:
            convolution = convolution[: -self.length]
        return convolution


# the article's tuned hyperparameters (printed in the text)
P = {
    "TV": dict(strength=0.5248878517291329, length=4, a=1.4649722346562529e-05),
    "Radio": dict(strength=0.45523455448406197, length=0, a=0.0001974038926379962),
    "Banners": dict(strength=0.3340342963936898, length=0, a=0.007256873558015173),
}
CH = {"TV": C.primary, "Radio": C.c4, "Banners": C.c2}

data = pd.read_csv(os.path.join(os.path.dirname(__file__), "..", "data", "mmm.csv"), parse_dates=["Date"], index_col="Date")
X = data.drop(columns=["Sales"])
y = data["Sales"]


def pipe(ch):
    return (f"{ch.lower()}_pipe", Pipeline([("carryover", ExponentialCarryover(P[ch]["strength"], P[ch]["length"])),
                                            ("saturation", ExponentialSaturation(P[ch]["a"]))]), [ch])


adstock = ColumnTransformer([pipe("TV"), pipe("Radio"), pipe("Banners")], remainder="passthrough")
model = Pipeline([("adstock", adstock), ("regression", LinearRegression())]).fit(X, y)


def stack_fig(contrib, title):
    order = ["Base", "Banners", "Radio", "TV"]
    cols = {"Base": C.soft2, "Banners": C.c2, "Radio": C.c4, "TV": C.primary}
    fig, ax = fig_ax(640, 400)
    ax.stackplot(contrib.index, [contrib[k] for k in order], colors=[cols[k] for k in order], labels=order, lw=0.6, edgecolor=C.bg)
    ax.set_ylim(0, 18500); ax.set_xlim(contrib.index[0], contrib.index[-1])
    ax.set_ylabel("Sales"); ax.grid(axis="x", visible=False)
    ax.yaxis.set_major_formatter(plt.FuncFormatter(lambda v, _: f"{v:,.0f}".replace(",", " ")))
    ax.set_title(title, pad=34)
    h, l = ax.get_legend_handles_labels()
    ax.legend(h[::-1], l[::-1], ncol=4, loc="lower left", bbox_to_anchor=(-0.01, 1.0), columnspacing=1.6, handlelength=1.2, borderaxespad=0.2)
    return fig


@figure("img/1-5I09TDswHmIJ76DlbaozAg.webp", alt="A saturation curve 1 - exp(-0.7 x): it rises steeply from 0 and flattens toward the upper limit of 1; beyond a spending of about 8 more money hardly helps.", origin="code")
def saturation_proto():
    x = np.linspace(0, 10, 200)
    fig, ax = fig_ax(640, 380)
    ax.plot(x, 1 - np.exp(-0.7 * x), color=C.primary, lw=3)
    ax.set_xlabel("Original spendings"); ax.set_ylabel("Saturated spendings")
    ax.set_xlim(-0.2, 10.2); ax.set_ylim(-0.03, 1.05)
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-DDLH8iaJ7mYHqXAhfAotyw.webp", alt="Three saturation curves for spendings up to 15,000: TV is almost linear and far from saturated, radio bends gently toward 1, and banners jump to 1 almost immediately and are oversaturated.", origin="code")
def saturation_effects():
    fig, axs = plt.subplots(1, 3, figsize=(640 / 72, 250 / 72), sharey=True)
    x = np.linspace(0, 15000, 300)
    for ax, ch in zip(axs, P):
        ax.plot(x, 1 - np.exp(-P[ch]["a"] * x), color=CH[ch], lw=2.75)
        ax.set_title(ch, loc="left")
        ax.set_xticks([0, 5000, 10000, 15000]); ax.set_xticklabels(["0", "5k", "10k", "15k"])
        ax.set_ylim(-0.03, 1.05); ax.set_xlim(-300, 15300)
        ax.grid(axis="x", visible=False)
    axs[0].set_ylabel("Saturated spending")
    axs[1].set_xlabel("Spending")
    fig.tight_layout(w_pad=1.2)
    return fig


@figure("img/1-7iIWN2Tb2BG3FJqmW6iKmw.webp", alt="Carryover by week lag. TV decays from 100 percent to about 52, 27, 14 and 7 percent over four weeks; radio and banners have no carryover and only act in the week of the spending.", origin="code")
def carryover_effects():
    fig, axs = plt.subplots(1, 3, figsize=(640 / 72, 250 / 72), sharey=True)
    lags = np.arange(6)
    for ax, ch in zip(axs, P):
        w = P[ch]["strength"] ** np.arange(P[ch]["length"] + 1)
        eff = np.zeros(6); eff[: len(w)] = w
        ax.bar(lags, eff, color=CH[ch], width=0.7)
        ax.set_title(ch, loc="left")
        ax.set_xticks(lags); ax.set_ylim(0, 1.08)
        ax.grid(axis="x", visible=False)
        ax.set_yticks([0, .2, .4, .6, .8, 1]); ax.set_yticklabels([f"{v}%" for v in (0, 20, 40, 60, 80, 100)])
    axs[0].set_ylabel("Effect"); axs[1].set_xlabel("Lag (weeks)")
    fig.tight_layout(w_pad=1.2)
    return fig


@figure("img/1-P8GhRUvumytu1op-hQ2rng.webp", alt="Stacked area chart of weekly sales, 2018 to 2021, split into a large, fairly constant baseline of about 5,500 plus contributions from banners, radio and TV that drive the peaks.", origin="code")
def contributions_new():
    ad = pd.DataFrame(model.named_steps["adstock"].transform(X), columns=X.columns, index=X.index)
    w = pd.Series(model.named_steps["regression"].coef_, index=X.columns)
    base = model.named_steps["regression"].intercept_
    print("coef", w.values, "intercept", base)
    u = ad.mul(w).assign(Base=base)
    adj = u.div(u.sum(axis=1), axis=0).mul(y, axis=0)
    return stack_fig(adj, "Predicted sales and breakdown")


@figure("img/0-jqL9gs9e3sVHZJtw.webp", alt="The same stacked area chart for the old model with raw spendings: the baseline is much wigglier and higher, around 7,500.", origin="code",
        note="old model of the previous article: plain linear regression on the raw spendings")
def contributions_old():
    lr = LinearRegression().fit(X, y)
    w = pd.Series(lr.coef_, index=X.columns)
    u = X.mul(w).assign(Base=lr.intercept_)
    adj = u.div(u.sum(axis=1), axis=0).mul(y, axis=0)
    return stack_fig(adj, "Predicted sales and breakdown, old model")
