"""Shared chart components for the Writing plots: ONE look per chart type. Figure scripts call these instead of ax.plot / ax.scatter / ax.bar ...
Colours come only from style.C (palette in style.py; SVG colour classes are mapped in style.finalize). Sizes and weights are fixed here; scripts choose
meaning (which series, which highlight), not pixels. Anything these cannot do: draw it raw and mark the line with "# raw: why" (tools/plots/lint.py lists them).

lines(ax, series)                 lines; series = {"label": (x, y)} or [(label, (x, y)[, colour])] or a bare (x, y). colour i = C.series[i].
                                  weight="thin|normal|bold", dashed, marker, drawstyle="steps-post"
scatter(ax, groups)               points; kind="dot" (default, with background ring) | "dense" (big clouds) | "big"; groups as in lines, c=values + cmap for value-coded
bars(ax, x, values)               vertical or horizontal (horizontal=True) bars; values list, or dict label -> list for grouped bars; highlight=index (C.hi)
hist(ax, x, bins)                 histogram
heat(ax, Z)                       pcolormesh heatmap, seq_cmap (div=True: div_cmap), cells separated by gap=True
stack(ax, x, {label: y})          stacked areas in palette order
regions(ax, gx, gy, z, levels)    classifier decision regions (soft class colours)
band(ax, x, lo, hi, mean)         uncertainty band (+ mean line)
ref(ax, x=None, y=None)           dashed reference line
legend(ax, entries=None)          THE legend: called by lines/scatter/bars/stack for labelled series; call it yourself only for custom keys: legend(ax, [("observed", "line", C.muted), ("noise", "dashed", C.c1), ("data", "dot", C.ink), ("TV", "area", C.primary)])
density(ax, samples)              posterior panel: KDE + HDI bar + mean/interval labels
forest(ax, labels, mid, lo, hi)   interval plot
"""
import numpy as np
from scipy.stats import gaussian_kde
from style import *

WEIGHT = {"thin": 2.25, "normal": 3.5, "bold": 4.5}
DASH = (0, (4, 3))
KIND = {"dot": dict(s=40, ring=1.25), "dense": dict(s=8, ring=0, alpha=0.55), "big": dict(s=70, ring=1.5)}


def hdi(x, mass=0.94):
    x = np.sort(x); n = int(np.ceil(mass * len(x)))
    j = np.argmin(x[n - 1:] - x[: len(x) - n + 1])
    return x[j], x[j + n - 1]


def _items(series):
    """-> [(label | None, data, colour)]; colours default to the palette order."""
    if isinstance(series, tuple) and not isinstance(series[0], str):
        series = [(None, series)]
    items = series.items() if isinstance(series, dict) else series
    return [(it[0], it[1], it[2] if len(it) > 2 else C.series[i % len(C.series)]) for i, it in enumerate(items)]


def legend(ax, entries=None):
    """The one legend style: no frame, a colour key per entry (line / dot / square, drawn at fixed size), left-aligned ABOVE the plot, one row (wraps
    to more rows when too wide); more than 6 entries go to the right of the plot instead. entries: [(label, kind, colour)], kind line|dashed|dot|area;
    None -> every labelled artist of ax (labels starting with _ are skipped)."""
    from matplotlib.lines import Line2D
    from matplotlib.patches import Patch
    if entries is None:
        entries = []
        for h, l in zip(*ax.get_legend_handles_labels()):
            if hasattr(h, "patches") and h.patches: h = h.patches[0]   # bars
            if isinstance(h, Line2D):
                dot = h.get_linestyle() in ("None", " ", "")
                entries.append((l, "dot" if dot else ("dashed" if h.get_linestyle() != "-" else "line"), h.get_color(), h.get_marker() if not dot and h.get_marker() not in ("None", None, "") else None))
            elif h.__class__.__name__ == "PathCollection":
                entries.append((l, "dot", tuple(np.atleast_2d(h.get_facecolor())[0][:3]), None))
            else:
                entries.append((l, "area", tuple(np.atleast_2d(h.get_facecolor())[0][:3]), None))
    if not entries: return
    handles = []
    for e in entries:
        l, kind, c = e[:3]; mk = e[3] if len(e) > 3 else None
        if kind == "area": handles.append(Patch(facecolor=c, edgecolor="none", label=l))
        elif kind == "dot": handles.append(Line2D([], [], color=c, marker="o", ms=7, ls="", mec=c, label=l))
        else: handles.append(Line2D([], [], color=c, lw=WEIGHT["normal"], ls=DASH if kind == "dashed" else "-", marker=mk, ms=4.5, mec=C.bg, label=l))
    n = len(handles)
    kw = dict(frameon=False, fontsize=13, handlelength=1.6, handletextpad=0.6, columnspacing=1.8, borderaxespad=0.2)
    if n > 6:
        ax.legend(handles=handles, loc="upper left", bbox_to_anchor=(1.01, 1), ncol=1, labelspacing=0.4, **kw)
        return
    avail = ax.figure.get_figwidth() * 72 - 40
    width = lambda ls: sum(34 + 7.3 * len(l) for l in ls)
    ncol = next(k for k in range(n, 0, -1) if all(width([h.get_label() for h in handles[i:i + k]]) <= avail for i in range(0, n, k)))
    title = ax.get_title(loc="left")
    if title: ax.set_title(title, loc="left", pad=14 + 22 * -(-n // ncol))
    ax.legend(handles=handles, loc="lower left", bbox_to_anchor=(0, 1.0), ncol=ncol, **kw)


def lines(ax, series, weight="normal", dashed=False, marker=False, **kw):
    named = False
    if marker: kw.update(marker="o", ms=4.5, mec=C.bg, mew=1.2)
    for label, (x, y), c in _items(series):
        ax.plot(x, y, color=c, label=label, lw=WEIGHT[weight], ls=DASH if dashed else "-", **kw)
        named |= label is not None
    if named: legend(ax)


def scatter(ax, groups, kind="dot", alpha=None, **kw):
    k = KIND[kind]
    for label, (x, y), c in _items(groups):
        if "c" in kw: c = None   # value-coded: caller passes c=values, cmap=seq_cmap / div_cmap
        ax.scatter(x, y, s=k["s"], color=c, alpha=alpha or k.get("alpha", 1), edgecolor=C.bg if k["ring"] else "none", linewidth=k["ring"], label=label, zorder=3, **kw)
    if any(l is not None for l, _, _ in _items(groups)): legend(ax)


def bars(ax, x, values, horizontal=False, highlight=None, colors=None, width=0.7, **kw):
    groups = values if isinstance(values, dict) else {None: values}
    n = len(groups); w = width / n
    pos = np.arange(len(x)) if isinstance(x[0], str) else np.asarray(x, float)
    draw = ax.barh if horizontal else ax.bar
    for i, (label, v) in enumerate(groups.items()):
        c = colors[i] if colors is not None else C.series[i % len(C.series)]
        col = [C.hi if j == highlight else c for j in range(len(v))]
        draw(pos + (i - (n - 1) / 2) * w, v, w * 0.92, color=col, label=label, zorder=3, **kw)
    if isinstance(x[0], str):
        (ax.set_yticks if horizontal else ax.set_xticks)(pos); (ax.set_yticklabels if horizontal else ax.set_xticklabels)(x)
    if horizontal: ax.grid(axis="y", visible=False)
    else: ax.grid(axis="x", visible=False)
    if any(l is not None for l in groups): legend(ax)


def hist(ax, x, bins=30, color=C.primary, **kw):
    ax.hist(x, bins=bins, color=color, edgecolor=C.bg, linewidth=1.25, zorder=3, **kw)
    ax.grid(axis="x", visible=False)


def heat(ax, Z, div=False, gap=False, **kw):
    ax.pcolormesh(Z, cmap=div_cmap if div else seq_cmap, edgecolors=C.bg if gap else "none", linewidth=3 if gap else 0, **kw)
    ax.grid(False)


def stack(ax, x, ys, colors=None, **kw):
    cols = colors or C.series[: len(ys)]
    ax.stackplot(x, list(ys.values()), colors=cols, labels=list(ys), edgecolor=C.bg, linewidth=0.6, zorder=3, **kw)
    legend(ax)


def regions(ax, gx, gy, z, levels, colors=None, **kw):
    ax.contourf(gx, gy, z, levels=levels, colors=colors or C.series[: len(levels) - 1], alpha=0.22, zorder=1, **kw)


def band(ax, x, lo, hi, mean=None, color=C.primary, alpha=0.18):
    ax.fill_between(x, lo, hi, color=color, alpha=alpha, lw=0)
    if mean is not None:
        ax.plot(x, mean, color=color, lw=WEIGHT["thin"])


def ref(ax, x=None, y=None, color=C.ink):
    if x is not None: ax.axvline(x, color=color, lw=WEIGHT["thin"], ls=DASH, zorder=2)
    if y is not None: ax.axhline(y, color=color, lw=WEIGHT["thin"], ls=DASH, zorder=2)


def _clean_y(ax):
    ax.set_yticks([]); ax.grid(False); ax.spines["left"].set_visible(False)


def density(ax, x, mass=0.94, color=C.primary, fs=12.5, title=None, fmt=lambda v: f"{v:.2g}"):
    g = np.linspace(x.min() - 0.3 * x.std(), x.max() + 0.3 * x.std(), 300); d = gaussian_kde(x)(g)
    lo, hi = hdi(x, mass)
    ax.fill_between(g, d, color=C.soft, lw=0); ax.plot(g, d, color=color, lw=1.75)
    ax.plot([lo, hi], [0, 0], color=C.ink, lw=3, solid_capstyle="butt", clip_on=False)
    box = dict(fc=C.bg, ec="none", pad=1, alpha=0.8)
    ax.text(x.mean(), d.max() * 0.62, f"mean {fmt(x.mean())}", ha="center", fontsize=fs, color=C.ink, bbox=box)
    for v in (lo, hi):
        ax.text(v, d.max() * 0.13, fmt(v), ha="center", fontsize=fs - 0.5, color=C.muted, bbox=box)
    if title: ax.set_title(title, fontsize=13.5)
    _clean_y(ax); ax.tick_params(labelsize=12); ax.set_ylim(-d.max() * 0.04, d.max() * 1.05)


def forest(ax, labels, mid, lo, hi, q=None, color=C.primary, mass=94):
    """one row per label, top to bottom. q: optional (q1, q3) arrays for a thick inner bar."""
    for i in range(len(labels)):
        ax.plot([lo[i], hi[i]], [i, i], color=color, lw=1.75)
        if q is not None: ax.plot([q[0][i], q[1][i]], [i, i], color=color, lw=5, solid_capstyle="butt")
        ax.plot([mid[i]], [i], "o", ms=7, color=C.bg, mec=color, mew=1.75, zorder=5)
    ax.set_yticks(range(len(labels))); ax.set_yticklabels(labels); ax.invert_yaxis()
    ax.set_ylim(len(labels) - 0.4, -0.6); ax.grid(axis="y", visible=False)
    ax.set_xlabel(f"{mass}% HDI" + (" (thick: middle 50%)" if q is not None else ""))
