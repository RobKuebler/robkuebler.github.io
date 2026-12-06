import warnings
import numpy as np
import matplotlib.pyplot as plt
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from charts import *
from registry import figure

warnings.filterwarnings("ignore")

# ONE synthetic hierarchical dataset, used by every table, number and figure of the article. Every bottom series is
#   y(t) = level + amp * sin(2 pi t / 7 + phase) + N(0, noise^2)
# a noisy weekly sine wave, so that Holt-Winters with seasonal_periods=7 can learn it. Fixed seed, chosen so that the direct
# forecast of sales_total beats bottom-up on the test window and top-down is visibly off for sales_cat_A, as in the
# article. The aggregates are exact sums, so the hierarchy holds. All figures use these series and the same fitted models
# (Holt-Winters: damped additive trend, additive weekly seasonality), fitted once on days 0-139; the forecast runs over days 140-259.
T = 200
t = np.arange(T)
SEED = 23
#            level  amp  phase  noise
PARAMS = dict(
    sales_cat_A=(100, 20, 0.0, 5),
    sales_cat_B=(150, 30, 1.5, 8),
    sales_dog_C=(150, 25, 3.0, 12),
    sales_dog_D=(100, 20, 4.5, 10),
    sales_dog_E=(145, 30, 0.8, 6),
)
_r = np.random.default_rng(SEED)
bottom = {k: lv + a * np.sin(2 * np.pi * t / 7 + ph) + _r.normal(0, sd, T) for k, (lv, a, ph, sd) in PARAMS.items()}
series = dict(bottom)
series["sales_cat"] = bottom["sales_cat_A"] + bottom["sales_cat_B"]
series["sales_dog"] = bottom["sales_dog_C"] + bottom["sales_dog_D"] + bottom["sales_dog_E"]
series["sales_total"] = series["sales_cat"] + series["sales_dog"]
nice = lambda k: k.replace("_", " ")   # underscores would turn into subscripts


def forecast(y, h=60):
    return ExponentialSmoothing(y, trend="add", seasonal="add", seasonal_periods=7, damped_trend=True).fit().forecast(h)


_fc = {k: forecast(v[:140], 120) for k, v in series.items()}    # ONE model per series, fitted on days 0-139
test_fc = {k: v[:60] for k, v in _fc.items()}                   # days 140-200 (test window)
future_fc = {k: v[60:] for k, v in _fc.items()}                 # days 200-260 (the continuation of the same forecast)
bottom_up_test = sum(test_fc[k] for k in bottom)                 # bottom-up sales_total
# top-down: shares from the first 140 days (the training data)
share_test = {k: series[k][:140].sum() / series["sales_total"][:140].sum() for k in series}
share_all = {k: series[k].sum() / series["sales_total"].sum() for k in series}
td_test = {k: test_fc["sales_total"] * share_test[k] for k in series}
td_future = {k: future_fc["sales_total"] * share_test[k] for k in series}
_y = series["sales_total"][140:]
MSE_DIRECT = np.mean((_y - test_fc["sales_total"]) ** 2); MSE_BU = np.mean((_y - bottom_up_test) ** 2)


@figure("img/1-xCW31CgJcHb4d1bAJftNIQ.webp",
        alt="Eight small line charts of history and forecasts for sales_cat_A to E, sales_cat, sales_dog and sales_total. History in green, forecasts for days 140 to 260 in terracotta; the forecasts repeat the weekly pattern.",
        origin="approx")
def all_forecasts():
    names = ["sales_cat_A", "sales_cat_B", "sales_dog_C", "sales_dog_D", "sales_dog_E", "sales_cat", "sales_dog", "sales_total"]
    fig, axes = plt.subplots(4, 2, figsize=(640 / 72, 760 / 72))
    for ax, k in zip(axes.ravel(), names):
        lines(ax, [(None, (t, series[k]), C.primary), (None, (np.arange(140, 200), test_fc[k]), C.c1), (None, (np.arange(200, 260), future_fc[k]), C.c1)], weight="thin")
        ax.set_title(nice(k), fontsize=13.5, loc="left")
        ax.set_xlim(0, 260); ax.set_xticks([0, 50, 100, 150, 200, 250])
        ax.tick_params(labelsize=12); ax.grid(axis="x", visible=False)
    legend(axes[0, 0], [("history", "line", C.primary), ("forecast", "line", C.c1)])
    axes[0, 1].set_title(axes[0, 1].get_title(loc="left"), fontsize=13.5, loc="left", pad=36)   # same title height as the first panel
    fig.tight_layout(h_pad=1.2, w_pad=1.5)
    return fig


def line_fig(h=300):
    fig, ax = fig_ax(640, h)
    ax.set_xlim(140, 200); ax.grid(axis="x", visible=False)
    return fig, ax


@figure("img/1-muB-JGLABGidCN1l4JL6dA.webp",
        alt="Line chart of the test period (days 140 to 200) for sales_total comparing history with direct and bottom-up forecasts, both following the weekly pattern and close together", origin="approx")
def bottom_up():
    fig, ax = line_fig(300)
    x = np.arange(140, 200)
    lines(ax, [("history", (x, series["sales_total"][140:]), C.subtle), ("direct forecast", (x, test_fc["sales_total"])), ("bottom-up forecast", (x, bottom_up_test), C.c1)])
    ax.set_ylabel("sales total")
    return fig


@figure("img/1-xiuz8nBFllRNZJ518_prZw.webp",
        alt="Line chart of top-down forecasts for the total and the lower-level series (days 200 to 260), which follow identical shapes at different scales", origin="approx")
def top_down_all():
    fig, ax = fig_ax(640, 340)
    x = np.arange(200, 260)
    lines(ax, {nice(k).replace("sales ", ""): (x, td_future[k]) for k in ["sales_total", "sales_dog", "sales_cat", "sales_cat_B", "sales_cat_A"]})
    ax.set_xlim(200, 260); ax.set_xticks([200, 220, 240, 260])
    ax.set_ylim(0, None); ax.grid(axis="x", visible=False)
    ax.set_xlabel("day"); ax.set_ylabel("top-down forecast")
    return fig


@figure("img/1-qm1qB7eSnlyjNLmqB7hcLw.webp",
        alt="Test period (days 140 to 200) for sales_cat_A: the top-down forecast is way off compared with the direct forecast and the history.", origin="approx")
def top_down_cat_a():
    fig, ax = line_fig(300)
    x = np.arange(140, 200)
    lines(ax, [("history", (x, series["sales_cat_A"][140:]), C.subtle), ("direct forecast", (x, test_fc["sales_cat_A"])), ("top-down forecast", (x, td_test["sales_cat_A"]), C.c1)])
    ax.set_ylabel("sales cat A")
    return fig


def dump_tables(path):
    """Write every number the article quotes (tables + MSEs) as JSON, and the series as CSV."""
    import json
    names = ["sales_cat_A", "sales_cat_B", "sales_dog_C", "sales_dog_D", "sales_dog_E", "sales_cat", "sales_dog", "sales_total"]
    f2 = lambda v: f"{v:.2f}"
    out = {"data_head": [[str(i)] + [f2(series[k][i]) for k in names] for i in range(5)],
           "data_tail": [[str(i)] + [f2(series[k][i]) for k in names] for i in range(195, 200)],
           "fc_direct": [[str(200 + i)] + [f2(future_fc[k][i]) for k in names] for i in range(5)],
           "fc_bottom": [[str(200 + i)] + [f2(future_fc[k][i]) for k in names[:5]] for i in range(5)],
           "mse_direct": round(MSE_DIRECT), "mse_bu": round(MSE_BU)}
    bu = {k: future_fc[k] for k in names[:5]}
    bu["sales_cat"] = bu["sales_cat_A"] + bu["sales_cat_B"]; bu["sales_dog"] = bu["sales_dog_C"] + bu["sales_dog_D"] + bu["sales_dog_E"]
    bu["sales_total"] = bu["sales_cat"] + bu["sales_dog"]
    out["fc_bu"] = [[str(200 + i)] + [f2(bu[k][i]) for k in names] for i in range(5)]
    out["fc_total"] = [[str(200 + i), f2(future_fc["sales_total"][i])] for i in range(5)]
    tdn = ["sales_total", "sales_cat", "sales_dog", "sales_cat_A", "sales_cat_B", "sales_dog_C", "sales_dog_D", "sales_dog_E"]
    out["fc_td"] = [[str(200 + i)] + [f2(td_future[k][i]) for k in tdn] for i in range(5)]
    out["shares"] = {k: round(float(v), 3) for k, v in share_all.items()}
    out["first_row_sum"] = [f2(future_fc["sales_cat_A"][0]), f2(future_fc["sales_cat_B"][0]), f2(future_fc["sales_cat_A"][0] + future_fc["sales_cat_B"][0]), f2(future_fc["sales_cat"][0])]
    json.dump(out, open(path, "w"), indent=1)
    import csv
    with open(path.replace(".json", ".csv"), "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(names)
        for i in range(T): w.writerow([f2(series[k][i]) for k in names])
