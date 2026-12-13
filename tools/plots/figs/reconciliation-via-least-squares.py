import contextlib, io, pathlib, re
import numpy as np
import charts as ch
from charts import *
from registry import figure

# run the article's own code (tools/articles/reconciliation-via-least-squares/article.py) and use its variables
SRC = pathlib.Path(__file__).resolve().parents[2] / "articles" / "reconciliation-via-least-squares" / "article.py"
A = {"__name__": "__article__"}
code = SRC.read_text()
code = code[: code.index("# %% sim\n")]  # the simulations are not needed for the figures
with contextlib.redirect_stdout(io.StringIO()):
    exec(code, A)

LABELS = ["City total", "Old Town", "Riverside", "Cathedral", "Market Square", "Harbor", "Park", "University"]


@figure("img/history.webp",
        alt="Daily bike rentals of the whole city and of the two districts, Riverside and Old Town, for the last six weeks, each followed by a dashed 7-day forecast from its own exponential smoothing model.")
def history():
    y, raw = A["y"], A["y_pred_raw"]
    fig, ax = fig_ax(640, 360)
    for key, label, colour in [(("__total", "__total"), "City total", C.primary),
                               (("riverside", "__total"), "Riverside", C.c4),
                               (("old_town", "__total"), "Old Town", C.c1)]:
        hist = y.loc[key]["rentals"].iloc[-42:]
        fc = raw.loc[key]["rentals"]
        ch.lines(ax, [(label, (hist.index, hist.values), colour)], weight="thin")
        ch.lines(ax, [(None, (np.r_[hist.index[-1:], fc.index], np.r_[hist.values[-1:], fc.values]), colour)], dashed=True)
    ax.set_ylabel("rentals per day")
    ax.set_ylim(0, None)
    ax.xaxis.set_major_formatter(__import__("matplotlib.dates", fromlist=["x"]).DateFormatter("%b %d"))
    return fig


@figure("img/projection.webp",
        alt="Sketch: the coherent forecasts form a flat plane. The raw forecast floats above it. OLS drops straight down to the closest point of the plane; bottom-up also lands on the plane, but farther away.")
def projection():
    fig, ax = fig_ax(640, 330)
    plane = np.array([[0, 0], [9, 0], [11.5, 3], [2.5, 3], [0, 0]])
    ax.fill(plane[:, 0], plane[:, 1], color=C.soft, zorder=1)            # raw: sketch of the coherent plane
    ax.plot(plane[:, 0], plane[:, 1], color=C.soft2, lw=1.5, zorder=2)   # raw: plane outline
    raw, ols, bu = np.array([5.6, 5.6]), np.array([5.6, 1.6]), np.array([2.4, 2.1])
    ax.plot(*zip(raw, ols), color=C.primary, lw=2.25, ls=(0, (4, 3)), zorder=3)  # raw: perpendicular drop
    ax.plot(*zip(raw, bu), color=C.c1, lw=2.25, ls=(0, (1, 3)), zorder=3)      # raw: bottom-up move
    ax.plot([5.6, 5.95, 5.95], [1.95, 1.95, 1.6], color=C.primary, lw=1.25, zorder=3)  # raw: right-angle mark
    scatter(ax, [(None, ([raw[0]], [raw[1]]), C.ink), (None, ([bu[0]], [bu[1]]), C.c1)], kind="big")
    scatter(ax, [(None, ([ols[0]], [ols[1]]), C.hi)], kind="big")
    ax.annotate("raw forecast y_{raw}", raw, (12, -4), textcoords="offset points", color=C.ink, fontsize=14)
    ax.annotate("OLS: closest coherent point", ols, (12, -18), textcoords="offset points", color=C.ink, fontsize=14)
    ax.annotate("bottom-up", bu, (-14, -22), textcoords="offset points", color=C.ink, fontsize=14, ha="center")
    ax.annotate("all coherent forecasts S w", (0.9, 0.35), color=C.muted, fontsize=13.5, ha="left")
    ax.set_xlim(-0.3, 11.8); ax.set_ylim(-0.3, 6.4)
    ax.axis("off")
    return fig


@figure("img/steering.webp",
        alt="Change of each forecast after reconciliation, for plain OLS, soft top-down and soft bottom-up. Soft top-down leaves the city total almost untouched, soft bottom-up leaves the five stations almost untouched; plain OLS spreads the changes over all series.")
def steering():
    raw = A["y_raw"]
    changes = {
        "OLS": A["y_ols"] - raw,
        "soft top-down": A["y_soft_td"] - raw,
        "soft bottom-up": A["y_soft_bu"] - raw,
    }
    fig, ax = fig_ax(640, 420)
    ch.bars(ax, LABELS, changes, horizontal=True)
    ax.invert_yaxis()
    ch.ref(ax, x=0)
    ax.set_xlabel("change compared to the raw forecast (rentals)")
    return fig
