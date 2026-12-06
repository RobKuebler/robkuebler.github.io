import os
import numpy as np, pandas as pd
import matplotlib.dates as mdates
from charts import *
from registry import figure

# Real run of the article code (DelayedSaturatedMMM(...).fit()) with pymc-marketing 0.1.0 + pymc 5.10.4,
# 2 chains x 1000 draws; see figs/data/run_mmm.py and extract_mmm.py (separate venv tools/plots/.venv-pymc).
D = os.path.join(os.path.dirname(__file__), "data")
data = pd.read_csv(os.path.join(D, "..", "..", "data", "mmm.csv"), parse_dates=["Date"])
Z = np.load(os.path.join(D, "mmm_post.npz"))
NOTE = "Re-run with the article's code: pymc-marketing 0.1.0 (the version that matches the article API), PyMC 5.10.4, 2 chains x 1000 draws."
CH = ["TV", "Radio", "Banners"]
COL = [C.primary, C.c4, C.c1]
d = data.Date


def hdi(x, p):
    x = np.sort(x); n = len(x); k = int(np.floor(p * n))
    w = x[k:] - x[:n - k]; i = np.argmin(w)
    return x[i], x[i + k]


def sales_axis(ax, lo=3500, hi=19000, step=2000, start=4000):
    ax.xaxis.set_major_locator(mdates.YearLocator()); ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_xlim(d.iloc[0], d.iloc[-1]); ax.set_ylim(lo, hi)
    ax.set_yticks(range(start, int(hi), step)); ax.set_yticklabels([f"{v:,}".replace(",", " ") for v in range(start, int(hi), step)])
    ax.set_ylabel("Sales"); ax.grid(axis="x", visible=False)


@figure("img/1-BvDxdgroz_flbciIoriL7A.webp",
        alt="Violin plots of the posterior of the carryover parameter alpha per channel: TV near 0.5, Radio near 0.2, Banners close to 0.03.", origin="code", note=NOTE)
def alpha_violins():
    fig, ax = fig_ax(640, 360)
    vp = ax.violinplot([Z["alpha"][:, k] for k in (0, 1, 2)], positions=[2, 1, 0], vert=False, widths=0.9, showextrema=False, bw_method=0.35)
    for body, c in zip(vp["bodies"], COL):
        body.set_facecolor(c); body.set_edgecolor(C.ink); body.set_alpha(0.85); body.set_linewidth(1.25)
    for pos, k, c in zip([2, 1, 0], range(3), COL):
        a = Z["alpha"][:, k]
        q1, med, q3 = np.percentile(a, [25, 50, 75])
        ax.plot([a.min(), a.max()], [pos, pos], color=C.ink, lw=1.5, zorder=4)  # raw: violin overlay (range, middle 50%, median) on violinplot
        ax.plot([q1, q3], [pos, pos], color=C.ink, lw=7, solid_capstyle="butt", zorder=5)  # raw: violin overlay
        ax.plot([med], [pos], "o", ms=5, color=C.bg, zorder=6)  # raw: violin overlay
    ax.set_yticks([2, 1, 0]); ax.set_yticklabels(CH); ax.set_ylim(-0.6, 2.6)
    ax.set_xlim(-0.02, 0.58); ax.set_xlabel("alpha (carryover rate)")
    ax.grid(axis="y", visible=False)
    return fig


@figure("img/1-MyFkENCQnFEd4mxy2IZNeA.webp",
        alt="Forest plot of each channel's share of the additional sales with 94% intervals: TV about 40%, Banners about 34%, Radio about 26%.", origin="code", note=NOTE)
def share_forest():
    s = Z["share"] * 100
    fig, ax = fig_ax(640, 300)
    H94 = [hdi(s[:, k], 0.94) for k in range(3)]; H50 = [hdi(s[:, k], 0.5) for k in range(3)]
    med = [np.median(s[:, k]) for k in range(3)]
    forest(ax, CH, med, [h[0] for h in H94], [h[1] for h in H94], q=([h[0] for h in H50], [h[1] for h in H50]))
    for i in range(3):
        ax.annotate(f"{med[i]:.0f}%", (H94[i][1], i), (10, 0), textcoords="offset points", va="center", color=C.ink, fontsize=13.5)
    ticks = [24, 28, 32, 36, 40, 44]
    ax.set_xlim(23, 45); ax.set_xticks(ticks); ax.set_xticklabels([f"{v}%" for v in ticks])
    ax.set_xlabel("share of the additional sales (94% HDI, thick: 50% HDI)"); ax.grid(axis="y", visible=False)
    return fig


@figure("img/1-IGK6usOkCvMrFCCvSLKZCQ.webp",
        alt="Posterior predictive check: weekly sales from 2018 to 2021 as a dark line, mostly inside the narrow blue 94% and 50% prediction bands.", origin="code", note=NOTE)
def ppc():
    fig, ax = fig_ax(640, 360)
    band(ax, d, Z["h94"][:, 0], Z["h94"][:, 1], color=C.c4, alpha=0.22)
    band(ax, d, Z["h50"][:, 0], Z["h50"][:, 1], color=C.c4, alpha=0.38)
    lines(ax, [("observed sales", (d, data.Sales), C.ink)])
    sales_axis(ax)
    legend(ax, [("observed sales", "line", C.ink), ("prediction (94% and 50% HDI)", "area", C.c4)])
    return fig


@figure("img/1-AylGjQf2nwGcRZjZ1pvh0Q.webp",
        alt="Model components over time on a 0 to 1 scale: the sales signal at the top, a strongly fluctuating total channel contribution below it, and a flat intercept at about 0.28.", origin="code", note=NOTE)
def components():
    fig, ax = fig_ax(640, 360)
    lines(ax, [("sales", (d, Z["y_scaled"]), C.ink)])
    band(ax, d, Z["ch_hdi"][:, 0], Z["ch_hdi"][:, 1], Z["ch_mean"], color=C.primary, alpha=0.25)
    band(ax, d, Z["ic_hdi"][0], Z["ic_hdi"][1], np.full(len(d), float(Z["ic_mean"])), color=C.c4, alpha=0.3)
    ax.xaxis.set_major_locator(mdates.YearLocator()); ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_xlim(d.iloc[0], d.iloc[-1]); ax.set_ylim(-0.02, 1.08)
    ax.set_ylabel("Sales (scaled to maximum 1)"); ax.grid(axis="x", visible=False)
    legend(ax, [("sales", "line", C.ink), ("channel contribution", "area", C.primary), (f"intercept ≈ {float(Z['ic_mean']):.2f}", "area", C.c4)])
    return fig


@figure("img/0-uk78V7YSHxf6FpC0.webp",
        alt="Stacked area chart of weekly sales from 2018 to 2021, split into Base, Banners, Radio and TV, with a base near 5 000 and the stacked total following the observed sales.", origin="code", note=NOTE)
def breakdown():
    cont = pd.DataFrame(Z["contrib"], columns=CH, index=d)
    adj = pd.DataFrame({"Base": data.Sales.values - cont.sum(1).values, "Banners": cont["Banners"].values, "Radio": cont["Radio"].values, "TV": cont["TV"].values}, index=d)
    fig, ax = fig_ax(640, 400)
    cols = ["Base", "Banners", "Radio", "TV"]
    colors = [C.soft2, C.c4, C.c1, C.primary]
    stack(ax, adj.index, {c: adj[c].values for c in cols}, colors=colors)
    ax.set_ylim(0, 18500); ax.set_xlim(adj.index[0], adj.index[-1])
    ax.xaxis.set_major_locator(mdates.YearLocator()); ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_yticks(np.arange(0, 17501, 2500)); ax.set_yticklabels([f"{v:,}".replace(",", " ") if v else "0" for v in np.arange(0, 17501, 2500)])
    ax.set_ylabel("Sales"); ax.grid(axis="x", visible=False)
    return fig
