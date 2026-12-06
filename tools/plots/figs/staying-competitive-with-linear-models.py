import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures
from sklearn.pipeline import make_pipeline
from sklearn.neural_network import MLPRegressor
from sklearn.tree import DecisionTreeRegressor
from sklearn.compose import TransformedTargetRegressor
from sktime.datasets import load_airline
from style import *
from registry import figure

# ---- toy data, exactly as in the article ----
np.random.seed(123)
x = np.random.uniform(0, 10, 10)
y = 3 * np.sin(x) + x + np.random.randn(10)
grid = np.linspace(0, 10, 1000)
G = grid.reshape(-1, 1)
X1 = x.reshape(-1, 1)


def toy(ax):
    ax.scatter(x, y, s=46, color=C.muted, zorder=4, edgecolor=C.bg, linewidth=1.25)
    ax.set_xlabel("x"); ax.set_ylabel("y")
    ax.set_xlim(-0.3, 10.3)
    ax.grid(axis="x", visible=False)


def tags(ax, items, y0=9.8, step=0.9, x0=0.2):
    """Direct labels in the empty top-left corner; items are (text, colour)."""
    for i, (txt, col) in enumerate(items):
        ax.text(x0, y0 - i * step, txt, color=col, fontsize=13.5, fontweight="bold", va="center")


DATA = ("● Data", C.muted)


@figure("img/1-F4gIxKRJwW4kIBbv_sPP2A.webp",
        alt="Ten data points with a straight regression line through them; the line misses the wave-like pattern of the points.")
def linear_fit():
    lr = LinearRegression().fit(X1, y)
    fig, ax = fig_ax(640, 340)
    ax.plot(grid, lr.predict(G), color=C.primary)
    toy(ax)
    tags(ax, [("Simple linear model", C.primary), DATA])
    return fig


@figure("img/1-OAowWC7l8S8hHR0mydxg-g.webp",
        alt="Ten data points with a degree-4 polynomial fit. The curve follows the points but plunges to about -17 at x=0, outside the range of the data.")
def poly4():
    m = make_pipeline(PolynomialFeatures(degree=4), LinearRegression()).fit(X1, y)
    fig, ax = fig_ax(640, 340)
    ax.plot(grid, m.predict(G), color=C.primary)
    toy(ax)
    ax.text(0.9, 12.5, "Polynomial features up to degree 4", color=C.primary, fontsize=13.5, fontweight="bold")
    ax.text(0.9, 10.5, "● Data", color=C.muted, fontsize=13.5, fontweight="bold")
    return fig


@figure("img/1-aAjBSnXRiP-QhXYybO5jAw.webp",
        alt="Ten data points with a degree-9 polynomial fit. All points are on the curve, but at x=0 the curve shoots up to about 60,000, far above every data point.")
def poly9():
    # Ten points and ten coefficients: the degree-9 least-squares fit is the unique interpolating polynomial.
    # Newer scikit-learn truncates the ill-conditioned normal equations, so we compute the interpolant directly.
    from scipy.interpolate import BarycentricInterpolator
    interp = BarycentricInterpolator(x, y)
    fig, ax = fig_ax(640, 340)
    ax.plot(grid, interp(grid), color=C.primary)
    toy(ax)
    ax.set_yticks(np.arange(0, 60001, 10000)); ax.set_yticklabels(["0"] + [f"{k}k" for k in range(10, 61, 10)])
    ax.set_ylim(-3000, 66000)
    ax.text(2.6, 30000, "Polynomial features\nup to degree 9", color=C.primary, fontsize=13.5, fontweight="bold", va="center")
    ax.text(2.6, 21000, "● Data", color=C.muted, fontsize=13.5, fontweight="bold", va="center")
    return fig


def fit_mlp():
    mlpr = MLPRegressor(hidden_layer_sizes=(3,), random_state=142, max_iter=10000).fit(X1, y)
    return mlpr


@figure("img/1-eN4XZpvblNPELQ-g56B_yQ.webp",
        alt="Ten data points and the fit of a small neural network: a piecewise linear curve with kinks near x=4.7 and x=7.2.")
def nn():
    mlpr = fit_mlp()
    fig, ax = fig_ax(640, 340)
    ax.plot(grid, mlpr.predict(G), color=C.c1)
    toy(ax)
    tags(ax, [("Neural network fit", C.c1), DATA])
    return fig


@figure("img/1-mG3_khcAWj9wcaX6rx4ebw.webp",
        alt="The neural network fit and, on top of the same data, a linear regression on the network's hidden-layer features. Both are piecewise linear with kinks at the same places; the linear model follows the points slightly better.")
def nn_linear():
    mlpr = fit_mlp()
    clever = lambda v: np.maximum(v.reshape(-1, 1) @ mlpr.coefs_[0] + mlpr.intercepts_[0], 0)
    lin = LinearRegression().fit(clever(x), y)
    fig, ax = fig_ax(640, 340)
    ax.plot(grid, mlpr.predict(G), color=C.c1)
    ax.plot(grid, lin.predict(clever(grid)), color=C.primary)
    toy(ax)
    tags(ax, [("Neural network fit", C.c1), ("Linear model, better features", C.primary), DATA])
    return fig


def tree_fit():
    return DecisionTreeRegressor(max_depth=2).fit(X1, y)


@figure("img/1-D5r_gytolCD2GV54t9QLVw.webp",
        alt="Ten data points and the fit of a depth-2 decision tree: a step function with four plateaus and jumps near x=4.1, 6.2 and 6.9.")
def tree():
    dt = tree_fit()
    fig, ax = fig_ax(640, 340)
    ax.plot(grid, dt.predict(G), color=C.c4)
    toy(ax)
    tags(ax, [("Decision tree fit", C.c4), DATA])
    return fig


@figure("img/1-1YL9jQ_gdyr5A9Ba2fTr0w.webp",
        alt="The decision tree step function and a linear model on binned features lie exactly on top of each other: the two curves are identical.")
def tree_linear():
    dt = tree_fit()
    bins = [-np.inf, 4.076, 6.181, 6.906, np.inf]
    feats = lambda v: pd.get_dummies(pd.cut(v, bins=bins), prefix="x").values.astype(float)
    lin = LinearRegression().fit(feats(x), y)
    fig, ax = fig_ax(640, 340)
    ax.plot(grid, dt.predict(G), color=C.c4, lw=6)
    ax.plot(grid, lin.predict(feats(grid)), color=C.primary, lw=2.25)
    toy(ax)
    tags(ax, [("Decision tree fit", C.c4), ("Linear model, binned features", C.primary), DATA])
    return fig


# ---- air passengers ----
ya = load_airline()
t = 1949 + np.arange(len(ya)) / 12


def air(ax, t=t, yv=ya.values):
    ax.plot(t, yv, color=C.muted, lw=2.25)
    ax.set_xlabel("Year"); ax.set_ylabel("Number of passengers")
    ax.grid(axis="x", visible=False)
    ax.set_xlim(t[0], t[-1])


def month_X(index):
    X = pd.get_dummies(index.month, prefix="month")
    X["trend"] = range(len(index))
    X.index = index
    return X


@figure("img/1-ICdZdHfcbiSDX-Pifg3KYA.webp",
        alt="Monthly air passengers from 1949 to 1960: a clear upward trend plus a yearly seasonal pattern whose swings grow over time.")
def air_data():
    fig, ax = fig_ax(640, 340)
    ax.plot(t, ya.values, color=C.primary)
    ax.set_xlabel("Year"); ax.set_ylabel("Number of passengers")
    ax.grid(axis="x", visible=False); ax.set_xlim(t[0], t[-1])
    return fig


@figure("img/1-fk5eybhMRQbvZCDBaT5HMw.webp",
        alt="Air passenger data with a straight trend-only line through it: it follows the average growth but misses the yearly peaks and dips.")
def air_trend():
    xs = np.arange(len(ya)).reshape(-1, 1)
    f = LinearRegression().fit(xs, ya).predict(xs)
    fig, ax = fig_ax(640, 340)
    air(ax); ax.plot(t, f, color=C.c1)
    ax.text(1949.2, 600, "Data", color=C.muted, fontweight="bold"); ax.text(1949.2, 540, "Forecast (only trend)", color=C.c1, fontweight="bold")
    return fig


@figure("img/1-nvFPf0OtjRI5iMbUUCBmnQ.webp",
        alt="Air passenger data with a forecast from trend plus monthly seasonality: it captures the yearly peaks but swings too much early on and too little later.")
def air_season():
    X = month_X(ya.index)
    f = LinearRegression().fit(X, ya).predict(X)
    fig, ax = fig_ax(640, 340)
    air(ax); ax.plot(t, f, color=C.c1)
    ax.text(1949.2, 600, "Data", color=C.muted, fontweight="bold"); ax.text(1949.2, 540, "Forecast (trend + seasonality)", color=C.c1, fontweight="bold")
    return fig


def log_model():
    X = month_X(ya.index)
    lr = TransformedTargetRegressor(regressor=LinearRegression(), func=np.log, inverse_func=np.exp).fit(X, ya)
    return lr, X


@figure("img/1-bwAfueGHlkV0E81CHDdVkw.webp",
        alt="Air passenger data with a forecast from trend, seasonality and a log transform of the target: the forecast tracks the data closely, including the growing swings.")
def air_log():
    lr, X = log_model()
    f = lr.predict(X)
    fig, ax = fig_ax(640, 340)
    air(ax); ax.plot(t, f, color=C.primary)
    ax.text(1949.2, 600, "Data", color=C.muted, fontweight="bold"); ax.text(1949.2, 540, "Forecast (trend + seasonality + log)", color=C.primary, fontweight="bold")
    return fig


@figure("img/1-MfaHvilf8WROAWqoMFj45A.webp",
        alt="Long-term forecast of the log-linear model from 1949 to 2021: the curve grows exponentially and reaches nearly 1,000,000 monthly passengers at the end.")
def air_long():
    lr, _ = log_model()
    future = pd.date_range(start="1949-01-01", end="2021-12-31", freq="ME")
    Xf = month_X(future)
    f = lr.predict(Xf)
    tf = 1949 + np.arange(len(future)) / 12
    fig, ax = fig_ax(640, 340)
    ax.plot(tf, f, color=C.primary, lw=1.75)
    ax.set_xlabel("Year"); ax.set_ylabel("Number of passengers")
    ax.set_xlim(1949, tf[-1]); ax.grid(axis="x", visible=False)
    ax.set_yticks(np.arange(0, 1_000_001, 200_000)); ax.set_yticklabels(["0"] + [f"{k}k" for k in range(200, 1001, 200)])
    ax.text(1952, 900_000, "Long-term prediction", color=C.primary, fontweight="bold")
    return fig
