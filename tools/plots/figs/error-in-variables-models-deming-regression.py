import numpy as np
from sklearn.linear_model import LinearRegression
from style import *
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
    ax.scatter(x, y, s=22, color=C.c4, alpha=0.7, edgecolor="none")
    ax.set_xlabel("Weight in kg, including scale error"); ax.set_ylabel("Height in cm")
    return fig


@figure("img/1-B07B5Wm-pVw52UmboyAgOw.webp",
        alt="The noisy data (lake blue) and the true data (green), with two fitted lines. The ordinary regression line on the noisy data (slope 0.50) is flat; the Deming regression line (slope 1.03) is steeper and follows the true data.")
def compare():
    xs = np.array([30, 115])
    fig, ax = fig_ax(640, 400)
    ax.scatter(x, y, s=18, color=C.c4, alpha=0.45, edgecolor="none")
    ax.scatter(x_true, y, s=18, color=C.primary, alpha=0.6, edgecolor="none")
    ax.plot(xs, lr.predict(xs.reshape(-1, 1)), color=C.c4, lw=3)
    ax.plot(xs, deming_intercept + deming_slope * xs, color=C.c1, lw=3)
    ax.set_xlabel("Weight in kg"); ax.set_ylabel("Height in cm")
    from matplotlib.lines import Line2D
    ax.legend(handles=[Line2D([], [], color=C.c4, marker="o", ls="", ms=6, alpha=0.6, label="Noisy data"),
                       Line2D([], [], color=C.primary, marker="o", ls="", ms=6, alpha=0.8, label="True data"),
                       Line2D([], [], color=C.c4, lw=3, label="Normal regression"),
                       Line2D([], [], color=C.c1, lw=3, label="Deming regression")], loc="upper left", fontsize=12.5)
    return fig
