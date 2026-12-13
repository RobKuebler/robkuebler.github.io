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


PANELS = [(("__total", "__total"), "City total"), (("old_town", "__total"), "Old Town"),
          (("riverside", "__total"), "Riverside"), (("old_town", "cathedral"), "Cathedral"),
          (("old_town", "market_square"), "Market Square"), (("riverside", "harbor"), "Harbor"),
          (("riverside", "park"), "Park"), (("riverside", "university"), "University")]


@figure("img/history.webp",
        alt="Eight small charts, one per time series: the city total, the districts Old Town and Riverside, and the five stations Cathedral, Market Square, Harbor, Park and University. Each shows the daily rentals of the last six weeks and a dashed 7-day forecast from its own exponential smoothing model.")
def history():
    import matplotlib.pyplot as plt
    import matplotlib.dates as mdates
    y, raw = A["y"], A["y_pred_raw"]
    fig, axes = plt.subplots(4, 2, figsize=(640 / 72, 640 / 72), sharex=True)
    for ax, (key, title) in zip(axes.ravel(), PANELS):
        hist = y.loc[key]["rentals"].iloc[-42:]
        fc = raw.loc[key]["rentals"]
        colour = C.primary if key[1] == "__total" else C.c4
        ch.lines(ax, [(None, (hist.index, hist.values), C.muted)], weight="thin")
        ch.lines(ax, [(None, (np.r_[hist.index[-1:], fc.index], np.r_[hist.values[-1:], fc.values]), colour)], dashed=True, weight="thin")
        ax.set_title(title, fontsize=14)
        ax.set_ylim(0, None)
        ax.xaxis.set_major_locator(mdates.WeekdayLocator(byweekday=0, interval=2))
        ax.xaxis.set_major_formatter(mdates.DateFormatter("%b %d"))
    fig.tight_layout(h_pad=1.2)
    return fig


@figure("img/hierarchy.webp",
        alt="The hierarchy as a tree: the city total at the top, below it the districts Old Town and Riverside, below Old Town the stations Cathedral and Market Square, below Riverside the stations Harbor, Park and University.")
def hierarchy():
    fig, ax = fig_ax(600, 260)
    ax.set_xlim(0, 600); ax.set_ylim(-0.45, 2.35)
    ax.axis("off")
    leaves = ["Cathedral", "Market Square", "Harbor", "Park", "University"]
    children = {"Old Town": ["Cathedral", "Market Square"], "Riverside": ["Harbor", "Park", "University"],
                "City total": ["Old Town", "Riverside"]}
    level = {"City total": 2, "Old Town": 1, "Riverside": 1, **{n: 0 for n in leaves}}
    box = {n: ax.annotate(n, (0, level[n]), ha="center", va="center", fontsize=13.5, color=C.ink, zorder=2,
                          bbox=dict(boxstyle="round,pad=0.35", fc=C.soft if level[n] == 0 else C.bg, ec=C.soft2, lw=1.25))
           for n in level}
    # leaves on one line, equal gaps between their boxes, the row centred; parents centred over their children
    fig.canvas.draw()
    to_data = lambda px: px * 600 / ax.get_window_extent().width
    widths = {n: to_data(box[n].get_bbox_patch().get_window_extent().width) for n in leaves}
    gap = 28
    x = 300 - (sum(widths.values()) + gap * (len(leaves) - 1)) / 2
    pos = {}
    for n in leaves:
        pos[n] = (x + widths[n] / 2, 0)
        x += widths[n] + gap
    for p in ["Old Town", "Riverside", "City total"]:
        xs = [pos[c][0] for c in children[p]]
        pos[p] = ((min(xs) + max(xs)) / 2, level[p])
    for n, b in box.items():
        b.xy = b.xyann = pos[n]
    for p, cs in children.items():
        for c in cs:
            (x0, y0), (x1, y1) = pos[p], pos[c]
            ax.plot([x0, x1], [y0 - 0.17, y1 + 0.17], color=C.axis, lw=1.5, zorder=1)  # raw: tree edge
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
