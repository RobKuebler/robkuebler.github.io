from sklearn.linear_model import LinearRegression

import numpy as np, pandas as pd
import matplotlib.dates as mdates
from style import *
from registry import figure

data = pd.read_csv('https://raw.githubusercontent.com/Garve/datasets/4576d323bf2b66c906d5130d686245ad205505cf/mmm.csv', parse_dates=['Date'])


def stacked(adj, ylim=(0, 18500)):
    fig, ax = fig_ax(640, 400)
    cols = ["Base", "Banners", "Radio", "TV"]
    colors = [C.soft2, C.c4, C.c1, C.primary]
    ax.stackplot(adj.index, [adj[c].values for c in cols], colors=colors, linewidth=0.6, edgecolor=C.bg, alpha=0.95)
    ax.set_ylim(*ylim); ax.set_xlim(adj.index[0], adj.index[-1])
    ax.xaxis.set_major_locator(mdates.YearLocator()); ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_yticks(np.arange(0, 17501, 2500)); ax.set_yticklabels([f"{v:,}".replace(",", " ") if v else "0" for v in np.arange(0, 17501, 2500)])
    ax.set_ylabel("Sales"); ax.grid(axis="x", visible=False)
    for c, col in zip(cols, colors):
        ax.plot([], [], "s", ms=10, color=col, label=c)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, 1.12), ncol=4, handletextpad=0.1, columnspacing=1.4)
    return fig


@figure("img/1-taA3yHhH_Lre-7NplCwu6g.webp",
        alt="Stacked area chart of predicted weekly sales from 2018 to 2021, split into Base, Banners, Radio and TV. The base of about 6 500 is the largest share; the channels add about 2 500 to 3 500 on top whenever they are active.", origin="code")
def contributions():
    d = data.set_index("Date")
    X = d.drop(columns=["Sales"]); y = d["Sales"]
    lr = LinearRegression().fit(X, y)
    weights = pd.Series(lr.coef_, index=X.columns)
    unadj = X.mul(weights).assign(Base=lr.intercept_)
    adj = unadj.div(unadj.sum(axis=1), axis=0).mul(y, axis=0)
    return stacked(adj)
