import numpy as np
from sklearn.linear_model import LinearRegression
from charts import *
from registry import figure

# ---- code from the article ----
np.random.seed(0)
n = 500
x_true = 10 * np.random.randn(n) + 70
y = x_true + 100 + 5 * np.random.randn(n)
x = x_true + 10 * np.random.randn(n)

lr = LinearRegression().fit(x.reshape(-1, 1), y)
x_mean, y_mean = x.mean(), y.mean()
s_xy = ((x - x_mean) * (y - y_mean)).sum()
s_xx = ((x - x_mean) ** 2).sum()
s_yy = ((y - y_mean) ** 2).sum()
delta = 1 / 4
deming_slope = (s_yy - delta * s_xx + np.sqrt((s_yy - delta * s_xx) ** 2 + 4 * delta * s_xy ** 2)) / (2 * s_xy)
deming_intercept = y_mean - x_mean * deming_slope
assert abs(lr.coef_[0] - 0.50) < 0.005 and abs(deming_slope - 1.03) < 0.005    # numbers printed in the article


@figure("img/1-Bd80AlUMnhxKqaiV47rwyw.webp",
        alt="Scatter plot of 500 noisy weights in kg (30 to 110) against heights in cm (140 to 205): a positive but diffuse trend.")
def noisy():
    fig, ax = fig_ax(640, 380)
    scatter(ax, [(None, (x, y), C.c4)], kind="dense")
    ax.set_xlabel("Weight in kg, including scale error"); ax.set_ylabel("Height in cm")
    return fig


@figure("img/1-B07B5Wm-pVw52UmboyAgOw.webp",
        alt="The noisy data (lake blue) and the true data (green), with two fitted lines. The ordinary regression line on the noisy data (slope 0.50) is flat; the Deming regression line (slope 1.03) is steeper and follows the true data.")
def compare():
    xs = np.array([30, 115])
    fig, ax = fig_ax(640, 400)
    scatter(ax, [(None, (x, y), C.c4), (None, (x_true, y), C.primary)], kind="dense")
    lines(ax, [(None, (xs, lr.predict(xs.reshape(-1, 1))), C.c4), (None, (xs, deming_intercept + deming_slope * xs), C.c1)], weight="bold")
    ax.set_xlabel("Weight in kg"); ax.set_ylabel("Height in cm")
    legend(ax, [("Noisy data", "dot", C.c4), ("True data", "dot", C.primary), ("Normal regression", "line", C.c4), ("Deming regression", "line", C.c1)])
    return fig
