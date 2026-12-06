import numpy as np
import pandas as pd
from sklearn.svm import SVC
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.model_selection import GridSearchCV
from sklego.meta import ZeroInflatedRegressor
from style import *
from registry import figure

# --- the article's salary dataset (real code) ---
np.random.seed(0)
dataset = pd.DataFrame({'Age': np.random.randint(1, 100, size=200)})
dataset['Salary'] = np.where((dataset.Age > 17) & (dataset.Age < 70), 1500*dataset.Age + 5000 + 10000*np.random.randn(200), 0).round()
XA = dataset[['Age']]
AGES = pd.DataFrame({'Age': np.arange(0, 100)})


_rng = np.random.RandomState(1)
_x = _rng.randint(-100, 100, 110)
SD = (_x, 3 * _x + _rng.normal(0, 55, len(_x)))


def salary_ax(fit=None, label=None, label_xy=None, hi=None):
    fig, ax = fig_ax(640, 380)
    ax.scatter(dataset.Age, dataset.Salary, s=22, color=C.subtle, alpha=0.6, linewidths=0, zorder=3)
    if fit is not None:
        ax.plot(AGES.Age, fit, color=C.primary, lw=2.75, zorder=4, solid_joinstyle="round")
    if hi is not None:
        ax.plot([hi[0]], [hi[1]], "o", ms=9, color=C.hi, mec=C.bg, mew=2, zorder=6)
    ax.set_xlim(-2, 101); ax.set_ylim(-6000, 135000)
    ax.set_yticks(range(0, 120001, 20000)); ax.set_yticklabels(["0"] + [f"{k}k" for k in range(20, 121, 20)])
    ax.set_xlabel("Age"); ax.set_ylabel("Salary")
    ax.grid(axis="x", visible=False)
    return fig, ax


def tag(ax, x, y, text, color=None, **kw):
    kw.setdefault("fontsize", 14)
    ax.annotate(text, (x, y), color=color or C.primary, fontweight="bold", **kw)


@figure("img/1-WUKaMzQXAiuzGa_a6cXV8Q.webp", origin="approx",
        alt="Scatter of about 100 points between input -100 and 100 with output rising roughly linearly from about -300 to 350, with noise.")
def some_data():
    x, y = SD
    fig, ax = fig_ax(640, 380)
    ax.scatter(x, y, s=22, color=C.subtle, alpha=0.65, linewidths=0, zorder=3)
    ax.set_xlabel("Input"); ax.set_ylabel("Output"); ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-hvoIWdseDknrJaDp625XLg.webp", origin="approx",
        alt="The same scatter with a straight linear regression line that follows the upward trend well.")
def some_data_fit():
    x, y = SD
    lr = LinearRegression().fit(x.reshape(-1, 1), y)
    xs = np.array([-100, 100])
    fig, ax = fig_ax(640, 380)
    ax.scatter(x, y, s=22, color=C.subtle, alpha=0.65, linewidths=0, zorder=3)
    ax.plot(xs, lr.predict(xs.reshape(-1, 1)), color=C.primary, lw=2.75, zorder=4)
    ax.set_xlabel("Input"); ax.set_ylabel("Output"); ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-bP1vKWv4agd_tFojsGSZcA.webp", origin="code",
        alt="Salary against age for 200 people: zero for children and teens under 18 and for everyone over 70, between 20 000 and 128 000 in between, rising with age.")
def salary_scatter():
    fig, ax = salary_ax()
    return fig


@figure("img/1-y6HH1rrIs-MnfyluaeEQkw.webp", origin="code",
        alt="The salary scatter with a nearly flat linear regression line at about 38 000, which fits neither the zeros nor the rising salaries.")
def salary_linear():
    lr = LinearRegression().fit(XA, dataset.Salary)
    fig, ax = salary_ax(lr.predict(AGES))
    tag(ax, 60, 22000, "linear regression", textcoords="offset points", xytext=(0, 0))
    return fig


@figure("img/1-TDGLsDIEQQKIpwXhlvdMvw.webp", origin="code",
        alt="The salary scatter with a linear regression line fitted only to ages 18 to 69: it follows the rising salaries well, but cannot represent the zeros.")
def salary_linear_mid():
    m = (dataset.Age > 17) & (dataset.Age < 70)
    lr = LinearRegression().fit(XA[m], dataset.Salary[m])
    ages = AGES[(AGES.Age > 17) & (AGES.Age < 70)]
    fig, ax = salary_ax()
    ax.plot(ages.Age, lr.predict(ages), color=C.primary, lw=2.75, zorder=4)
    tag(ax, 46, 30000, "linear regression on ages 18 to 69", rotation=0, ha="left")
    return fig


def zir_fit(C_=1.0):
    zir = ZeroInflatedRegressor(classifier=SVC(C=C_), regressor=LinearRegression())
    zir.fit(XA, dataset.Salary)
    return zir


@figure("img/1-LBNtJonkbpVTFTR_ms_pDQ.webp", origin="code",
        alt="Zero-inflated regressor with an SVM classifier and linear regression: the fit is zero below 18 and above 70, and rises linearly in between. The SVM misses the zero at age 70 (highlighted), which tilts the line slightly down.")
def zir_default():
    zir = zir_fit()
    pred = zir.predict(AGES)
    fig, ax = salary_ax(pred, hi=None)
    miss = dataset[(dataset.Age == 70)]
    ax.plot([70], [0], "o", ms=9, color=C.hi, mec=C.bg, mew=2, zorder=6)
    tag(ax, 71.5, 12000, "SVM predicts a salary\nfor age 70 (true: 0)", color=C.ink, fontsize=13)
    tag(ax, 3, 112000, "zero-inflated regressor\n(SVM + linear regression)", ha="left", va="top")
    return fig


@figure("img/1-fcoZExjSXbM8YleAPf7BUg.webp", origin="code",
        alt="Zero-inflated regressor after grid search (SVM with C=4): zero below 18 and above 70, and a linear fit through the salaries in between.")
def zir_tuned():
    # the article's grid search picks C = 4 (our sklearn version picks 3), so use the article's value
    zir = zir_fit(4)
    fig, ax = salary_ax(zir.predict(AGES))
    tag(ax, 3, 112000, "zero-inflated regressor\n(SVM with C = 4 + linear regression)", ha="left", va="top")
    return fig


@figure("img/1-QuSyLugTa1JRoCdMcLp2kg.webp", origin="code",
        alt="A decision tree of depth 4 fitted to the salary data: a red staircase that is zero below 18, rises in steps to about 104 000 and drops to zero at 70.")
def tree():
    t = DecisionTreeRegressor(max_depth=4).fit(XA, dataset.Salary)
    fig, ax = salary_ax(t.predict(AGES))
    tag(ax, 3, 112000, "decision tree (max depth 4)", ha="left", va="top")
    return fig


@figure("img/1-9x_NIh92rLzR7tb5M-33HA.webp", origin="approx",
        alt="A short sample of a zero-inflated count series: data = [0, 0, 0, 2, 0, 0, 1, 0, 6, 6, 0, 0, 0, 0, 1, 2, 3, 4, 0, 0, 0, 11, 0, 0, ...], mostly zeros with a few positive counts.")
def zero_list():
    vals = [0, 0, 0, 2, 0, 0, 1, 0, 6, 6, 0, 0, 0, 0, 1, 2, 3, 4, 0, 0, 0, 11, 0, 0]
    fig, ax = fig_ax(640, 80)
    ax.axis("off")
    ax.add_patch(plt.Rectangle((0.0, 0.0), 1, 1, transform=ax.transAxes, fc=C.soft, ec=C.axis, lw=1.25))
    ax.text(0.5, 0.5, "data = [" + ", ".join(map(str, vals)) + ", ...]", transform=ax.transAxes, ha="center", va="center", fontsize=13, color=C.ink)
    return fig
