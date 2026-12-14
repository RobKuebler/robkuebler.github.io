import json, pathlib
import numpy as np
import pandas as pd
import charts as ch
from charts import *
from registry import figure

# data written by the article's own code (tools/articles/the-chronicles-of-chronos/article.py, cell _figdata)
D = json.loads((pathlib.Path(__file__).resolve().parents[2] / "articles" / "the-chronicles-of-chronos" / "figdata.json").read_text())


def forecast_panel(ax, t_hist, hist, t_fut, truth, preds):
    """History, ground truth and forecasts (label, (lo, mid, hi), colour) with their 10-90% bands."""
    ch.lines(ax, [(None, (t_hist, hist), C.muted)], weight="thin")
    if truth is not None:
        ax.plot(t_fut, truth, color=C.c4, lw=1.4, label="truth")
    for label, (lo, mid, hi), colour in preds:
        ch.band(ax, t_fut, lo, hi, color=colour, alpha=0.16)
        ax.plot(t_fut, mid, color=colour, lw=2, label=label)
    ch.ref(ax, x=t_hist[-1], color=C.axis)
    ch.legend(ax)


@figure("img/c1_forecast.webp", alt="AirPassengers from 1957 to 1960 and the Chronos forecast for 1961 and 1962: twenty thin sample paths that follow the yearly pattern, their median and a band between the 10% and 90% quantiles that widens with the horizon.")
def c1_forecast():
    y = np.array(D["air"]); s = np.array(D["c1_samples"])
    t = pd.period_range("1949-01", periods=len(y), freq="M").to_timestamp()
    tf = pd.period_range("1961-01", periods=s.shape[1], freq="M").to_timestamp()
    fig, ax = fig_ax(640, 330)
    for path in s:
        ax.plot(tf, path, color=C.c4, lw=0.8, alpha=0.45)
    lo, mid, hi = np.quantile(s, [0.1, 0.5, 0.9], axis=0)
    ch.band(ax, tf, lo, hi, color=C.primary, alpha=0.14)
    ax.plot(tf, mid, color=C.primary, lw=2, label="median")
    ax.plot([], [], color=C.c4, lw=1.2, label="20 sample paths")
    ax.plot(t[-48:], y[-48:], color=C.muted, lw=1.4, label="history")
    ch.legend(ax)
    ax.set_ylabel("passengers (thousands)")
    return fig


@figure("img/air.webp", alt="AirPassengers from 1949 to 1960: monthly passenger numbers rise from about 100 to 600 thousand, with a yearly summer peak whose height grows with the level.")
def air():
    y = np.array(D["air"])
    t = pd.period_range("1949-01", periods=len(y), freq="M").to_timestamp()
    fig, ax = fig_ax(640, 280)
    ax.plot(t, y, color=C.primary, lw=1.8)
    ax.set_ylabel("passengers (thousands)")
    return fig


@figure("img/synth.webp", alt="Four synthetic series in small panels: three drawn from Gaussian processes with random kernel combinations (KernelSynth), showing periodic patterns, trends and noise, and one TSMixup mix of them.")
def synth():
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(2, 2, figsize=(640 / 72, 360 / 72), sharex=False)
    series = D["synth"] + [D["mixed"]]
    titles = ["KernelSynth", "KernelSynth", "KernelSynth", "TSMixup"]
    for ax, s, title, colour in zip(axes.ravel(), series, titles, [C.primary, C.primary, C.primary, C.c2]):
        ax.plot(np.arange(len(s)), s, color=colour, lw=1)
        ax.set_title(title, fontsize=14)
        ax.set_yticklabels([])
    fig.tight_layout(h_pad=1.0)
    return fig


@figure("img/rentals.webp", alt="Daily bike rentals over the last four weeks of the context and the 14 days from December 18 to 31, 2012. The true rentals drop sharply around Christmas and on the rainy and snowy December 26. The Chronos-2 forecast with covariates drops on Christmas Day and the bad-weather days, the forecast without covariates continues the level of early December.")
def rentals():
    h = np.array(D["bikes_hist"]); truth = np.array(D["bikes_test"])
    t = pd.date_range("2012-08-20", periods=len(h) + len(truth), freq="D")
    th, tf = t[: len(h)], t[len(h):]
    fig, ax = fig_ax(640, 330)
    forecast_panel(ax, th[-28:], h[-28:], tf, truth, [("with covariates", D["bikes_with"], C.primary), ("without covariates", D["bikes_without"], C.c1)])
    import matplotlib.dates as mdates
    ax.xaxis.set_major_locator(mdates.WeekdayLocator(byweekday=mdates.MO))  # Mondays: Nov 26 to Dec 31
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%b %-d"))
    ax.set_ylabel("daily rentals")
    return fig


FAILOVER_NOTE = "Note: the traffic comes back on January 31 at 12:00,\nover about three hours."


@figure("img/failover.webp", labels=["Forecast without text", "Add a note", "Forecast with text", "What actually happened"],
        alt="CPU demand every 5 minutes over the last four days, near zero since the failover, and the next 48 hours, in four steps. Step 1: without text, the Chronos-3 forecast stays near zero. Step 2: the note says that the traffic comes back on January 31 at 12:00, over about three hours. Step 3: with the note, the forecast ramps up at noon on the first forecast day and follows the daily pattern. Step 4: the truth, close to the forecast with text.")
def failover():
    h = np.array(D["fail_hist"]); truth = np.array(D["fail_test"])
    without, with_text = np.array(D["fail_without"]), np.array(D["fail_with"])
    th = np.arange(-len(h), 0) / 12; tf = np.arange(0, len(truth)) / 12
    ymax = 1.12 * max(truth.max(), with_text[2].max(), h.max())
    k_with = int(np.argmax(with_text[1][: 24 * 12])); k_truth = int(np.argmax(truth[: 24 * 12]))
    frames = []
    for step in range(4):
        fig, ax = fig_ax(640, 330)
        ax.plot(th, h, color=C.muted, lw=1.1)
        ch.ref(ax, x=0, color=C.axis)
        ax.text(-2, 0.95 * ymax, "history", ha="right", va="top", fontsize=13, color=C.muted)
        ax.text(2, 0.95 * ymax, "forecast", ha="left", va="top", fontsize=13, color=C.muted)
        ghost = 0.4 if step >= 2 else 1.0  # the forecast without text fades once the text forecast is there
        ch.band(ax, tf, without[0], without[2], color=C.c1, alpha=0.16 * ghost)
        ax.plot(tf, without[1], color=C.c1, lw=2, alpha=ghost)
        ax.text(tf[-1], without[1][-1] + 0.05 * ymax, "without text", ha="right", va="bottom", fontsize=13, color=C.c1, alpha=ghost)
        # every frame draws every label (invisible where not shown), so all frames get the same size
        note = ax.text(0.03, 0.62, FAILOVER_NOTE, transform=ax.transAxes, fontsize=13, color=C.ink, va="top", linespacing=1.4,
                       bbox=dict(boxstyle="round,pad=0.6", fc=C.soft, ec=C.soft2, lw=1))
        if step < 1:
            note.set_alpha(0); note.get_bbox_patch().set_alpha(0)
        if step >= 2:
            ch.band(ax, tf, with_text[0], with_text[2], color=C.primary, alpha=0.14)
            ax.plot(tf, with_text[1], color=C.primary, lw=2)
            ax.text(tf[k_with] + 4, with_text[1][k_with] + 0.06 * ymax, "with text", fontsize=13, color=C.primary, va="bottom")
        if step >= 3:
            ax.plot(tf, truth, color=C.c4, lw=1.4)
            ax.text(tf[k_truth] - 1.5, truth[k_truth] + 0.02 * ymax, "truth", ha="right", va="center", fontsize=13, color=C.c4)
        ax.set_xlim(th[0], tf[-1]); ax.set_ylim(-0.03 * ymax, ymax)
        ax.set_xlabel("hours from the forecast start")
        ax.set_ylabel("CPU demand")
        frames.append(fig)
    return frames


@figure("img/scaling.webp", origin="approx", alt="Three monthly series in different units on one axis: kilowatt-hours around 2,400, passengers around 180 and euros around 18, so the two smaller ones look flat. After dividing each series by its own mean absolute value, all three move around 1 and their seasonal patterns are equally visible.")
def scaling():
    import matplotlib.pyplot as plt
    n = 36
    t = np.arange(n)

    def mk(level, phase, seed):
        r = np.random.default_rng(seed)
        return level * (1 + 0.004 * t) * (1 + 0.25 * np.sin(2 * np.pi * t / 12 + phase)) * (1 + 0.03 * r.standard_normal(n))

    series = [("kWh", mk(2400, 0.4, 11), C.primary), ("passengers", mk(180, 2.0, 3), C.c4), ("euros", mk(18, 4.2, 21), C.c1)]
    fig, axes = plt.subplots(1, 2, figsize=(640 / 72, 250 / 72))
    for ax, scaled, ylabel in zip(axes, [False, True], ["raw value", "value / mean |value|"]):
        for name, v, colour in series:
            y = v / np.abs(v).mean() if scaled else v
            ax.plot(t, y, color=colour, lw=1.8, label=name)
        ax.set_ylabel(ylabel)
        ax.set_xticks([])
    axes[1].set_ylim(0.5, 1.6)
    ch.legend(axes[0])
    fig.tight_layout(w_pad=2.0)
    return fig


@figure("img/patches.webp", alt="AirPassengers, 144 monthly values, drawn twice. Top, Chronos: every value becomes its own token, a strip of 144 small boxes plus EOS. Bottom, Chronos-Bolt: the same values cut into 9 patches of 16 consecutive months, shaded alternately, each patch becoming one token.")
def patches():
    import matplotlib.pyplot as plt
    from matplotlib.patches import Rectangle

    y = np.array(D["air"]); n = len(y); P = 16; t = np.arange(n)
    fig, axes = plt.subplots(2, 1, figsize=(640 / 72, 330 / 72), sharex=True)
    lo, hi = -150, y.max() + 40
    for ax, patched in zip(axes, [False, True]):
        ax.set_ylim(lo, hi); ax.set_xlim(-1.5, n + 0.5)
        ax.set_yticks([]); ax.set_xticks([]); ax.grid(False)
        for side in ["left", "bottom"]:
            ax.spines[side].set_visible(False)
        if patched:
            for k in range(n // P):
                if k % 2 == 0:
                    ax.axvspan(k * P - 0.5, (k + 1) * P - 0.5, ymin=(-40 - lo) / (hi - lo), color=C.soft, lw=0)
                ax.add_patch(Rectangle((k * P - 0.1, -125), P - 0.8, 70, facecolor=C.soft2, edgecolor=C.primary, lw=1.2))
                ax.text(k * P + P / 2 - 0.5, -90, str(k + 1), ha="center", va="center", fontsize=13, color=C.ink)
        else:
            for i in range(n):
                ax.add_patch(Rectangle((i - 0.35, -125), 0.7, 70, facecolor=C.soft2, edgecolor=C.primary, lw=0.6))
        ax.plot(t, y, color=C.primary, lw=1.6)
        ax.plot(t, y, "o", color=C.primary, ms=2)
    axes[0].text(0, hi - 30, "Chronos: 1 value = 1 token, 144 tokens + EOS", fontsize=14, color=C.ink, va="top")
    axes[1].text(0, hi - 30, "Chronos-Bolt: 16 values = 1 patch = 1 token, 9 tokens", fontsize=14, color=C.ink, va="top")
    fig.tight_layout(h_pad=1.6)
    return fig


@figure("img/c1_dist.webp", alt="Bar chart of the Chronos probabilities for January 1961 over the bin centers from about 400 to 520 thousand passengers. The distribution is a narrow hump around 440 thousand. The eleven most probable bins, from about 430 to 450 thousand, are highlighted; together they hold 81% of the probability.")
def c1_dist():
    d = D["c1_dist"]
    v = np.array(d["values"]); p = np.array(d["probs"]); keep = set(d["keep"])
    hit = np.array([t in keep for t in d["tokens"]])
    shown = np.flatnonzero(p > 0.002)  # crop to the bins that carry probability
    sl = slice(max(shown[0] - 3, 0), shown[-1] + 4)
    v, p, hit = v[sl], p[sl], hit[sl]
    fig, ax = fig_ax(640, 300)
    w = (v[1] - v[0]) * 0.85
    ax.bar(v[~hit], p[~hit], width=w, color=C.soft2, edgecolor=C.muted, lw=0.6, label="other bins")
    ax.bar(v[hit], p[hit], width=w, color=C.primary, label="most probable bins, 81% together")
    ax.set_xlabel("passengers in January 1961 (thousands), bin centers")
    ax.set_ylabel("probability")
    ch.legend(ax)
    return fig


@figure("img/bolt_fan.webp", alt="AirPassengers from 1957 to 1960 and all 9 x 64 outputs of one Chronos-Bolt forward pass: nine quantile lines from the 10% to the 90% quantile for the 64 months after 1960, fanning out with the horizon. The nine values for January 1961, from 422 to 471 thousand, are highlighted as one column.")
def bolt_fan():
    y = np.array(D["air"]); q = np.array(D["bolt_q64"])
    t = pd.period_range("1949-01", periods=len(y), freq="M").to_timestamp()
    tf = pd.period_range("1961-01", periods=q.shape[1], freq="M").to_timestamp()
    fig, ax = fig_ax(640, 330)
    for i in range(4):
        ax.fill_between(tf, q[i], q[8 - i], color=C.primary, alpha=0.09, lw=0)
    for i in range(9):
        ax.plot(tf, q[i], color=C.primary, lw=2 if i == 4 else 0.8, alpha=1 if i == 4 else 0.7)
    ax.plot(t[-48:], y[-48:], color=C.muted, lw=1.4)
    ax.plot([tf[0]] * 9, q[:, 0], "o", color=C.hi, ms=4.5, zorder=5)
    for i, lab in [(0, "10%"), (4, "50%"), (8, "90%")]:
        ax.text(tf[-1] + pd.Timedelta(days=25), q[i, -1], lab, fontsize=13, color=C.ink, va="center")
    ax.annotate("one column: the 9 quantiles for January 1961", (tf[0], q[0, 0]), xytext=(tf[2], 330), fontsize=13, color=C.ink, va="center", arrowprops=dict(arrowstyle="-", color=C.muted, lw=1))
    ax.set_ylabel("passengers (thousands)")
    return fig
