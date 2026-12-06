import numpy as np
from scipy.optimize import minimize
from sklearn.base import BaseEstimator, RegressorMixin
from sklearn.linear_model import LinearRegression
from sklearn.utils.validation import check_X_y, check_array, check_is_fitted
from style import *
from registry import figure


class LADRegression(BaseEstimator, RegressorMixin):
    def fit(self, X, y):
        X, y = check_X_y(X, y)
        d = X.shape[1]
        mae_loss = lambda coefs: np.mean(np.abs(y - X @ coefs[:-1] - coefs[-1]))
        *self.coef_, self.intercept_ = minimize(mae_loss, x0=np.array((d + 1) * [0.])).x
        return self

    def predict(self, X):
        check_is_fitted(self)
        X = check_array(X)
        return X @ self.coef_ + self.intercept_


# the 20 points of the original plot (read off the image; the article does not show its seed)
PTS = [(-0.79, -6.5), (-0.63, 1.8), (-0.45, -6.5), (-0.21, 4.5), (-0.09, -0.8), (0.01, 4.7), (0.10, 6.2), (0.58, 100), (0.59, 15.7),
       (0.73, 9.7), (0.73, -2.2), (0.79, 8.3), (0.81, -2.8), (0.97, 100), (1.11, -2.6), (1.13, 1.9), (1.28, 6.0), (1.73, 100), (1.91, -6.0), (1.95, -12.8)]


@figure("img/1-KNlSUwaLP3BNjEbss8LwSw.webp", origin="approx",
        alt="Scatter of 20 points, three of them outliers at y=100. The least-absolute-deviation line stays low and follows the bulk of the data; the ordinary linear regression line is pulled upward by the three outliers.",
        note="Real LADRegression and LinearRegression fitted to points digitised from the original (its random seed is not in the article).")
def lad():
    X = np.array([[p[0]] for p in PTS]); y = np.array([p[1] for p in PTS])
    lad_ = LADRegression().fit(X, y); lr = LinearRegression().fit(X, y)
    xs = np.array([[-1.2], [3.0]])
    fig, ax = fig_ax(640, 380)
    ax.scatter(X[:, 0], y, s=48, color=C.muted, edgecolors=C.bg, linewidths=1.25, zorder=3)
    ax.plot(xs[:, 0], lad_.predict(xs), color=C.primary, lw=3)
    ax.plot(xs[:, 0], lr.predict(xs), color=C.c1, lw=3)
    ax.text(3.05, lad_.predict([[3.0]])[0], "LAD regression", color=C.primary, fontweight="bold", va="center", fontsize=14)
    ax.text(3.05, lr.predict([[3.0]])[0], "Linear regression", color=C.c1, fontweight="bold", va="center", fontsize=14)
    ax.set_xlim(-1.4, 4.4); ax.set_xticks([-1, 0, 1, 2, 3]); ax.set_ylim(-20, 108)
    ax.set_xlabel("X"); ax.set_ylabel("y"); ax.grid(axis="x", visible=False)
    return fig
