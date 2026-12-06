import warnings
import numpy as np
import pandas as pd
from style import *
from registry import figure

warnings.filterwarnings("ignore")
from sktime.datasets import load_longley
from sktime.forecasting.model_selection import temporal_train_test_split, ForecastingGridSearchCV
from sktime.split import ExpandingWindowSplitter
from sktime.forecasting.arima import ARIMA
from sktime.forecasting.compose import make_reduction, TransformedTargetForecaster
from sktime.transformations.series.detrend import Detrender
from sktime.transformations.series.difference import Differencer
from sktime.transformations.series.impute import Imputer
from sktime.transformations.series.boxcox import LogTransformer
from sklearn.ensemble import GradientBoostingRegressor

y, X = load_longley()
y_train, y_test, X_train, X_test = temporal_train_test_split(y, X, test_size=5)
FH = np.arange(1, 6)
yr = lambda s: np.array([p.year for p in s.index])


def series_plot(series, ylabel="TOTEMP", ylim=None, h=330, last_label_pad=0.0):
    """series: list of (label, pandas Series, colour); lines are labelled directly at their right end (legend if crowded)."""
    fig, ax = fig_ax(640, h)
    for label, s, col in series:
        ax.plot(yr(s), s.values, color=col, marker="o", ms=4.5, mec=C.bg, mew=1.2)
    ax.set_ylabel(ylabel)
    ax.xaxis.set_major_locator(plt.MultipleLocator(2))
    ax.yaxis.set_major_formatter(plt.FuncFormatter(lambda v, _: f"{v:,.0f}".replace(",", " ")))
    ax.grid(axis="x", visible=False)
    return fig, ax


def legend_out(ax, series, loc="upper left"):
    from matplotlib.lines import Line2D
    ax.legend([Line2D([0], [0], color=c, marker="o", ms=4.5, mec=C.bg) for _, _, c in series], [l for l, _, _ in series], loc=loc)


def forecast_fig(pred, pred_label, pred_col=C.c1, ylim=None):
    ser = [("Train", y_train, C.primary), ("Test", y_test, C.c4), (pred_label, pred, pred_col)]
    fig, ax = series_plot(ser)
    legend_out(ax, ser)
    if ylim: ax.set_ylim(*ylim)
    return fig


@figure("img/1-rD__3rEjYYbr3Qc7KMNLoA.webp", alt="Line chart of TOTEMP from 1947 to 1962. The training data up to 1957 rises from about 60,000 to 68,000; the five test years rise further to about 70,500.")
def split_plot():
    ser = [("Train", y_train, C.primary), ("Test", y_test, C.c4)]
    fig, ax = series_plot(ser)
    legend_out(ax, ser)
    return fig


@figure("img/1-2vY1_QZhNxCppgKz_XuVEQ.webp", alt="An ARIMA forecast without exogenous variables is almost flat and slightly declining around 68,000 and misses the upward-moving test data.")
def arima_plot():
    m = ARIMA(); m.fit(y_train)
    return forecast_fig(m.predict(fh=FH), "Prediction")


@figure("img/1-z-yx3HF_gIzKG2LCmeY1PQ.webp", alt="An ARIMA forecast that uses exogenous variables follows the rising test data far better, though it overshoots by about 2,000 to 4,000 at the end.")
def arimax_plot():
    m = ARIMA(); m.fit(y_train, X_train)
    return forecast_fig(m.predict(fh=FH, X=X_test), "Prediction with exogenous variables")


@figure("img/1-GcCD0et8Cojz8qHYFikT0g.webp", alt="A recursive GradientBoostingRegressor forecast stays flat near 67,300 on the test years and misses the upward trend, because trees cannot extrapolate.")
def gb_plot():
    f = make_reduction(GradientBoostingRegressor(), window_length=4)
    f.fit(y_train, X_train)
    return forecast_fig(f.predict(fh=FH, X=X_test), "GradientBoostingRegressor (recursive)")


@figure("img/1-KsSB5eEk4T8dmnwK7lpeCw.webp", alt="The training series TOTEMP with a fitted linear trend line rising from about 59,600 to 67,800 between 1947 and 1957.")
def trend_plot():
    d = Detrender().fit(y_train)
    ser = [("Train", y_train, C.primary), ("Trend", y_train - d.transform(y_train), C.c1)]
    fig, ax = series_plot(ser)
    legend_out(ax, ser)
    return fig


@figure("img/1-rJVqp3H559--5Cn4qCJTsA.webp", alt="The detrended TOTEMP series fluctuates around zero between about -1,600 and 900, without a visible trend.")
def detrended_plot():
    d = Detrender().fit(y_train).transform(y_train)
    fig, ax = series_plot([("Detrended", d, C.primary)], ylabel="TOTEMP (detrended)")
    ax.axhline(0, color=C.axis, lw=1.25)
    return fig


@figure("img/1-Pym2of97teqb3jyVxz1uXQ.webp", alt="The forecast of the pipeline with a detrender rises like the test data but sits roughly 2,000 to 3,000 above it.")
def pipeline_plot():
    f = TransformedTargetForecaster([("Detrend", Detrender()), ("Forecast", make_reduction(GradientBoostingRegressor(), window_length=4))])
    f.fit(y_train, X_train)
    return forecast_fig(f.predict(fh=FH, X=X_test), "Prediction")


@figure("img/1-JC-goVAT2-7nVPwTZwN5jQ.webp", alt="The first difference of TOTEMP from 1947 to 1957 swings between about -1,200 and 2,200 around a positive mean.")
def diff_plot():
    d = Differencer().fit(y_train).transform(y_train)
    fig, ax = series_plot([("Difference", d, C.primary)], ylabel="TOTEMP (first difference)")
    ax.axhline(0, color=C.axis, lw=1.25)
    return fig


@figure("img/1-aU1gHwJLBp14GRuvW_6CYQ.webp", alt="The forecast of the grid-searched pipeline rises almost linearly from about 70,000 to 76,000 and overshoots the test data.")
def grid_plot():
    pipeline = TransformedTargetForecaster([
        ("Impute", Imputer()), ("Log", LogTransformer()), ("Difference", Differencer()),
        ("Forecast", make_reduction(GradientBoostingRegressor())),
    ])
    # the grid search of the article is not reproducible run to run (unseeded trees, ties between configurations),
    # so the pipeline is fitted with the best parameters the article reports
    pipeline.set_params(**{"Forecast__window_length": 2, "Forecast__estimator__learning_rate": 0.01, "Log__scale": 1})
    pipeline.fit(y_train, X_train)
    return forecast_fig(pipeline.predict(fh=FH, X=X_test), "Prediction")
