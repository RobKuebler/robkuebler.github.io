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


@figure("img/elec.webp", alt="Hourly electricity price in Germany over the last three days and the next 24 hours. The Chronos-2 forecast with the load and wind and solar forecasts as covariates follows the true price closely, the forecast without covariates misses the deep dip.")
def elec():
    h = np.array(D["elec_hist"]); truth = np.array(D["elec_test"])
    th = np.arange(-len(h), 0); tf = np.arange(0, len(truth))
    fig, ax = fig_ax(640, 330)
    forecast_panel(ax, th, h, tf, truth, [("with covariates", D["elec_with"], C.primary), ("without covariates", D["elec_without"], C.c1)])
    ax.set_xlim(-72, 24)
    ax.set_xlabel("hours from the forecast start")
    ax.set_ylabel("price (EUR/MWh)")
    return fig


@figure("img/failover.webp", alt="CPU demand every 5 minutes over the last four days, near zero since the failover, and the next 48 hours. Without text, the Chronos-3 forecast stays near zero. With the level shift statement, it ramps up at noon on the first forecast day and follows the daily pattern, close to the truth.")
def failover():
    h = np.array(D["fail_hist"]); truth = np.array(D["fail_test"])
    th = np.arange(-len(h), 0) / 12; tf = np.arange(0, len(truth)) / 12
    fig, ax = fig_ax(640, 330)
    forecast_panel(ax, th, h, tf, truth, [("with text", D["fail_with"], C.primary), ("without text", D["fail_without"], C.c1)])
    ax.set_xlabel("hours from the forecast start")
    ax.set_ylabel("CPU demand")
    return fig
