import warnings
import numpy as np
import pandas as pd
import matplotlib.dates as mdates
from style import *
from registry import figure

warnings.filterwarnings("ignore")

# --- the real MaMiMo code from the article (mamimo 0.4 needs two private sklearn helpers that sklearn >= 1.6 dropped) ---
from sklearn.base import BaseEstimator
from sklearn.utils.validation import validate_data as _vd
if not hasattr(BaseEstimator, "_check_n_features"):
    BaseEstimator._check_n_features = lambda self, X, reset: (setattr(self, "n_features_in_", np.shape(X)[1]) if reset else None)
if not hasattr(BaseEstimator, "_validate_data"):
    BaseEstimator._validate_data = lambda self, *a, **k: _vd(self, *a, **k)

import mamimo.time_utils as _tu
import mamimo.datasets._load_fake_mmm as _lf
_orig_adi = _tu.add_date_indicators
# pandas 3 no longer lets DatetimeIndex.isin() parse date strings, which silently deleted the January 2020 spike
_fixed_adi = lambda df, **kw: _orig_adi(df, **{k: pd.to_datetime(v) for k, v in kw.items()})
_tu.add_date_indicators = _fixed_adi
_lf.add_date_indicators = _fixed_adi
from mamimo.datasets import load_fake_mmm
from mamimo.carryover import ExponentialCarryover
from mamimo.saturation import ExponentialSaturation
from mamimo.linear_model import LinearRegression
from mamimo.time_utils import add_time_features, PowerTrend
add_date_indicators = _fixed_adi
from mamimo.analysis import breakdown
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.model_selection import RandomizedSearchCV, TimeSeriesSplit
from scipy.stats import uniform, randint

data = load_fake_mmm()
X = data.drop(columns=['Sales'])
y = data['Sales']


def channel_pipes():
    return [(f'{n}_pipe', Pipeline([('carryover', ExponentialCarryover()), ('saturation', ExponentialSaturation())]), [c])
            for n, c in [('tv', 'TV'), ('radio', 'Radio'), ('banners', 'Banners')]]


def _compute():
    global model
    model = Pipeline([('adstock', ColumnTransformer(channel_pipes())), ('regression', LinearRegression(positive=True))])
    model.fit(X, y)
    pred1 = model.predict(X)


    def space(prefix):
        d = {}
        for ch in ['tv', 'radio', 'banners']:
            d[f'{prefix}__{ch}_pipe__carryover__window'] = randint(1, 10)
            d[f'{prefix}__{ch}_pipe__carryover__strength'] = uniform(0, 1)
            d[f'{prefix}__{ch}_pipe__saturation__exponent'] = uniform(0, 1)
        return d


    tuned_model = RandomizedSearchCV(model, param_distributions=space('adstock'), cv=TimeSeriesSplit(), random_state=0, n_iter=100)
    tuned_model.fit(X, y)
    pred2 = tuned_model.predict(X)

    X2 = (X.pipe(add_time_features, month=True).pipe(add_date_indicators, special_date=["2020-01-05"]).assign(trend=range(200)))
    cats = [list(range(1, 13))]
    preprocess = ColumnTransformer(channel_pipes() + [
        ('month', OneHotEncoder(sparse_output=False, categories=cats), ['month']),
        ('trend', PowerTrend(), ['trend']),
        ('special_date', ExponentialCarryover(), ['special_date'])])
    new_model = Pipeline([('preprocess', preprocess), ('regression', LinearRegression(positive=True, fit_intercept=False))])
    new_model.fit(X2, y)
    pred3 = new_model.predict(X2)

    sp = space('preprocess')
    sp.update({'preprocess__trend__power': uniform(0, 2), 'preprocess__special_date__window': randint(1, 10), 'preprocess__special_date__strength': uniform(0, 1)})
    tuned_new_model = RandomizedSearchCV(new_model, param_distributions=sp, cv=TimeSeriesSplit(), random_state=0, n_iter=1000)
    tuned_new_model.fit(X2, y)
    pred4 = tuned_new_model.predict(X2)
    print("r2 untuned", model.score(X, y), "tuned best", tuned_new_model.best_score_, tuned_new_model.best_params_)

    contrib_full = breakdown(tuned_new_model.best_estimator_, X2, y)
    contrib = breakdown(tuned_new_model.best_estimator_, X2, y,
                        {'Baseline': [f'month__month_{i}' for i in range(1, 13)] + ['Base', 'trend__trend']})
    contrib.columns = ['TV', 'Radio', 'Banners', 'Special Date', 'Baseline']
    return dict(pred1=pred1, pred2=pred2, pred3=pred3, pred4=pred4, contrib_full=contrib_full, contrib=contrib)


import os, pickle
_cache = "/tmp/claude-1000/s/740945030063/scratchpad/mamimo_cache.pkl"
if os.path.exists(_cache):
    _r = pickle.load(open(_cache, "rb"))
else:
    _r = _compute(); pickle.dump(_r, open(_cache, "wb"))
pred1, pred2, pred3, pred4, contrib_full, contrib = (_r[k] for k in ["pred1", "pred2", "pred3", "pred4", "contrib_full", "contrib"])
X2 = (X.pipe(add_time_features, month=True).pipe(add_date_indicators, special_date=["2020-01-05"]).assign(trend=range(200)))
print(contrib.columns.tolist())
for ch in ['TV', 'Radio', 'Banners']:
    print(ch, round(contrib[ch].sum() / X[ch].sum(), 2))


def time_axis(ax):
    ax.xaxis.set_major_locator(mdates.MonthLocator(bymonth=[1, 7]))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%b\n%Y"))
    ax.set_xlim(pd.Timestamp("2018-01-01"), y.index[-1])
    ax.grid(axis="x", visible=True)
    ax.set_ylabel("Sales")


def sales_ax(pred=None, w=640, h=360):
    fig, ax = fig_ax(w, h)
    ax.plot(y.index, y.values, color=C.subtle, lw=1.75, zorder=3)
    if pred is not None:
        ax.plot(y.index, pred, color=C.primary, lw=2.0, zorder=4)
    time_axis(ax)
    ax.set_ylim(0, 52000)
    ax.set_yticks(range(0, 50001, 10000)); ax.set_yticklabels(["0"] + [f"{k}k" for k in range(10, 51, 10)])
    return fig, ax


def label_series(ax, observed_xy, predicted_xy, dy=(0, 0)):
    ax.annotate("observed", observed_xy, color=C.muted, fontsize=13.5, fontweight="bold", ha="left", va="bottom", xytext=(0, 0), textcoords="offset points")
    ax.annotate("predicted", predicted_xy, color=C.primary, fontsize=13.5, fontweight="bold", ha="left", va="top", xytext=(0, 0), textcoords="offset points")


@figure("img/1-ZPOHYeAOTAxYNQ78EqeVlg.webp", origin="code",
        alt="Weekly sales from January 2018 to autumn 2021: a clear upward trend from about 8,000 to 30,000, with a huge spike to about 48,500 in the first week of January 2020.")
def sales():
    fig, ax = sales_ax()
    ax.lines[0].set_color(C.primary); ax.lines[0].set_linewidth(2.25)
    ax.plot([pd.Timestamp("2020-01-05")], [y.max()], "o", ms=8, color=C.hi, mec=C.bg, mew=2, zorder=6)
    ax.annotate("first week of\nJanuary 2020", (pd.Timestamp("2020-01-05"), y.max()), (-14, -6), textcoords="offset points", ha="right", va="top", color=C.ink, fontsize=13)
    ax.set_ylabel("Sales")
    return fig


def vs(pred, alt_note=None):
    fig, ax = sales_ax(pred)
    ax.annotate("observed", (pd.Timestamp("2018-02-15"), 45500), color=C.muted, fontsize=13.5, fontweight="bold")
    ax.annotate("predicted", (pd.Timestamp("2018-02-15"), 40500), color=C.primary, fontsize=13.5, fontweight="bold")
    return fig


@figure("img/1-3HdCf58ZXMnuGlsX6egOgg.webp", origin="code",
        alt="Observed weekly sales versus the first untuned model: the predictions oscillate between 11,000 and 21,000 with no trend and miss the January 2020 spike.")
def first_model():
    return vs(pred1)


@figure("img/1-LikTxXjcv2sa3_oH_LqNVg.webp", origin="code",
        alt="Observed sales versus the tuned media-only model: still no upward trend and no January 2020 spike.")
def tuned_media():
    return vs(pred2)


@figure("img/1-nPRs7VU3YoKQUeQ64W0Emw.webp", origin="code",
        alt="Observed sales and predictions of the untuned model with trend, months and spike indicator: it follows the upward trend and the spike nearly perfectly.")
def with_time():
    return vs(pred3)


@figure("img/1-Bf4NKiUPNVVH87-7PNNZGw.webp", origin="code",
        alt="Observed versus predicted sales after tuning: predictions follow trend and seasonality closely; the January 2020 spike is only partly captured.")
def tuned_time():
    return vs(pred4)


def area(df, colors, w=640, h=400, legend_labels=None):
    fig, ax = fig_ax(w, h)
    cols = list(df.columns)
    ax.stackplot(df.index, [df[c].values for c in cols], colors=colors, edgecolor=C.bg, linewidth=0.5, zorder=3)
    time_axis(ax)
    ax.set_ylim(0, 52000)
    ax.set_yticks(range(0, 50001, 10000)); ax.set_yticklabels(["0"] + [f"{k}k" for k in range(10, 51, 10)])
    return fig, ax, cols


@figure("img/1-SIlnsYXxRjhSZf-1jE4aDQ.webp", origin="code",
        alt="Stacked area chart of the predicted sales broken down into 17 components: TV, radio, banners, twelve month effects, trend, the special date and a base. The many components make it unreadable.")
def breakdown_full():
    df = contrib_full
    cols = list(df.columns)
    from matplotlib.colors import to_hex
    base = [C.primary, C.c4, C.c1, C.c2, C.c3]
    cols_c = [to_hex(c) for c in div_cmap(np.linspace(0, 1, 12))] if False else None
    colors = [base[i % 5] for i in range(len(cols))]
    fig, ax, cols = area(df, colors, 640, 400)
    for i, a in enumerate(ax.collections):
        a.set_alpha(0.35 + 0.65 * ((i // 5) % 2 == 0))
    ax.text(1.02, 0.5, "17 components:\nTV, radio, banners,\nspecial date, trend,\n12 months, base", transform=ax.transAxes, color=C.muted, fontsize=13, va="center")
    return fig


@figure("img/1-xHzrUMMTKGxo7dvKpebjNg.webp", origin="code",
        alt="Stacked area chart of the sales breakdown with grouped components: a growing baseline of about 5,000 to 25,000, small contributions of banners, radio and TV on top, and a one-off special-date spike in January 2020.")
def breakdown_grouped():
    df = contrib[['Baseline', 'Banners', 'Radio', 'TV', 'Special Date']]
    colors = [C.soft2, C.c1, C.c4, C.c3, C.hi]
    fig, ax, cols = area(df, colors, 640, 400)
    from matplotlib.patches import Patch
    hs = [Patch(facecolor=c, edgecolor="none") for c in colors][::-1]
    ax.legend(hs, cols[::-1], loc="upper left", fontsize=13, handlelength=1.2, borderaxespad=0.3, labelspacing=0.35)
    return fig
