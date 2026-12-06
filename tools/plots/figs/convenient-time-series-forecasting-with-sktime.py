import warnings
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sktime.datasets import load_airline
from sktime.forecasting.compose import make_reduction
from sktime.forecasting.exp_smoothing import ExponentialSmoothing
from sktime.forecasting.model_evaluation import evaluate
from sktime.performance_metrics.forecasting import MeanSquaredError, MeanAbsolutePercentageError, MeanAbsoluteError
from sktime.split import ExpandingWindowSplitter
from style import *
from registry import figure

warnings.filterwarnings("ignore")

# ---- code from the article ----
y = load_airline()
ml_model = make_reduction(LinearRegression(), window_length=12)
ml_model.fit(y)
classical_model = ExponentialSmoothing(trend="mul", seasonal="mul")
classical_model.fit(y)

year = lambda idx: idx.year + (idx.month - 1) / 12      # PeriodIndex -> float year


def setup(ax, xmax):
    ax.set_xlim(1949, xmax); ax.set_ylabel("Number of airline passengers")
    ax.grid(axis="x", visible=False)


@figure("img/1-K00e9yGTv61_Ks8YcQ0sLw.webp",
        alt="Monthly airline passengers from 1949 to 1960: a rising trend with yearly seasonal peaks that grow over time, from about 110 to 620 passengers.")
def history():
    fig, ax = fig_ax(640, 250)
    ax.plot(year(y.index), y.values, color=C.primary)
    setup(ax, 1961)
    return fig


@figure("img/1-C8ffQ4tczD0-Bzzq_e10zg.webp",
        alt="Airline passenger history 1949 to 1960 and a 12-month forecast from the linear regression model for 1961; the forecast continues the upward trend and the seasonal peak in summer.")
def forecast12():
    f = ml_model.predict(fh=np.arange(1, 13))
    fig, ax = fig_ax(640, 250)
    ax.plot(year(y.index), y.values, color=C.primary)
    ax.plot(year(f.index), f.values, color=C.c4)
    setup(ax, 1962)
    ax.text(1949.3, 560, "History", color=C.primary, fontweight="bold")
    ax.text(1949.3, 490, "Forecast", color=C.c4, fontweight="bold")
    return fig


@figure("img/1-2rAJwjZtzOXO_CvCrWhb6w.webp",
        alt="Airline passenger history and 36-month forecasts of the machine-learning (linear regression) model and the exponential smoothing model; both continue the pattern, but the exponential smoothing peaks grow faster.")
def forecast36():
    fh = np.arange(1, 37)
    f1, f2 = ml_model.predict(fh=fh), classical_model.predict(fh=fh)
    fig, ax = fig_ax(640, 250)
    ax.plot(year(y.index), y.values, color=C.primary)
    ax.plot(year(f1.index), f1.values, color=C.c4)
    ax.plot(year(f2.index), f2.values, color=C.c1)
    setup(ax, 1964)
    ax.text(1949.3, 900, "History", color=C.primary, fontweight="bold")
    ax.text(1949.3, 790, "ML forecast", color=C.c4, fontweight="bold")
    ax.text(1949.3, 680, "ETS forecast", color=C.c1, fontweight="bold")
    return fig


cv = ExpandingWindowSplitter(initial_window=36, step_length=12, fh=np.arange(1, 13))


@figure("img/1-_y3bUyjHr4m8RLNbL3KrFQ.webp",
        alt="Nine rows, one per train-test split of the expanding window cross-validation. In each row the training window (green) grows by 12 months, followed by 12 months of forecasting horizon (orange); the remaining months are grey.")
def windows():
    n = len(y)
    fig, ax = fig_ax(640, 300)
    for r, (tr, te) in enumerate(cv.split(y)):
        ax.scatter(np.arange(n), np.full(n, r), s=7, color=C.axis, zorder=2)
        ax.scatter(tr, np.full(len(tr), r), s=11, color=C.primary, zorder=3)
        ax.scatter(te, np.full(len(te), r), s=11, color=C.hi, zorder=3)
    ax.set_ylim(8.6, -0.6); ax.set_yticks(range(9)); ax.set_xlim(-3, n + 2)
    ticks = [0, 24, 48, 72, 96, 120]
    ax.set_xticks(ticks); ax.set_xticklabels([str(1949 + t // 12) for t in ticks])
    ax.set_ylabel("Window number"); ax.set_xlabel("Time"); ax.grid(False)
    from matplotlib.lines import Line2D
    ax.legend(handles=[Line2D([], [], color=C.primary, marker="o", ls="", ms=6, label="Training window"),
                       Line2D([], [], color=C.hi, marker="o", ls="", ms=6, label="Forecasting horizon"),
                       Line2D([], [], color=C.axis, marker="o", ls="", ms=6, label="Unused")],
              loc="lower left", bbox_to_anchor=(0, 1.0), ncol=3, fontsize=12.5, columnspacing=1.6)
    return fig


@figure("img/1-oAw4Bf_ElOaa2VarrcfK_g.webp",
        alt="Grouped bars of the mean test error over the 9 splits: the ETS model has the lower error (MAE about 14 and RMSE about 16) than the linear regression model (about 20 and 23).")
def metrics():
    scoring = [MeanAbsolutePercentageError(), MeanSquaredError(square_root=True), MeanAbsoluteError()]
    ev = {n: evaluate(m, cv, y, scoring=scoring) for n, m in [("ML", ml_model), ("ETS", classical_model)]}
    cols = [("test_MeanAbsoluteError", "MAE"), ("test_MeanSquaredError", "RMSE")]
    fig, ax = fig_ax(640, 250)
    pos = np.arange(2)
    for k, (name, col) in enumerate([("ML", C.c4), ("ETS", C.primary)]):
        vals = [ev[name][c].mean() for c, _ in cols]
        ax.barh(pos + (0.19 if k == 0 else -0.19), vals, height=0.34, color=col)
        for p, v in zip(pos, vals):
            ax.text(v + 0.3, p + (0.19 if k == 0 else -0.19), f"{v:.1f}", va="center", color=C.ink, fontsize=13)
    from matplotlib.patches import Patch
    ax.legend(handles=[Patch(color=C.primary, label="ETS"), Patch(color=C.c4, label="ML (linear regression)")], loc="upper right", fontsize=12.5)
    ax.set_yticks(pos); ax.set_yticklabels([l for _, l in cols]); ax.invert_yaxis()
    ax.set_xlim(0, 27); ax.grid(axis="y", visible=False); ax.set_xlabel("mean test error over the 9 splits")
    return fig
