import numpy as np
import pandas as pd
from scipy.stats import gaussian_kde, beta as beta_dist
import matplotlib.pyplot as plt
from matplotlib.gridspec import GridSpec
from style import *
from registry import figure

# ---- data: the article's dataset ----
data = pd.read_csv("https://raw.githubusercontent.com/Garve/datasets/4576d323bf2b66c906d5130d686245ad205505cf/mmm.csv", parse_dates=["Date"], index_col="Date")
X = data.drop(columns=["Sales"]); y = data["Sales"].values
CH = ["TV", "Radio", "Banners"]
LAGS = {c: np.stack([np.r_[np.zeros(i), X[c].values[: len(X) - i]] for i in range(21)]) for c in CH}   # 21 x T, as in the article's carryover()
POW = np.arange(21)


# ---- model (same priors as the PyMC code); sampled with an affine-invariant ensemble sampler since PyMC is not installed ----
# unconstrained parameters: log coef, log sat, logit car  (x3 channels), log base, log noise
def unpack(t):
    t = np.asarray(t)
    coef = np.exp(t[0:3]); sat = np.exp(t[3:6]); car = 1 / (1 + np.exp(-t[6:9])); base = np.exp(t[9]); noise = np.exp(t[10])
    return coef, sat, car, base, noise


def contributions(t):
    coef, sat, car, base, noise = unpack(t)
    return np.array([coef[i] * (1 - np.exp(-sat[i] * ((car[i] ** POW) @ LAGS[c]))) for i, c in enumerate(CH)])


def logpost(t):
    coef, sat, car, base, noise = unpack(t)
    if not np.all(np.isfinite(t)) or np.abs(t).max() > 40: return -np.inf
    mu = contributions(t).sum(0) + base
    ll = -len(y) * np.log(noise) - 0.5 * np.sum((y - mu) ** 2) / noise ** 2
    lp = np.sum(-1e-4 * coef) - sat.sum() + np.sum(np.log(car) + np.log1p(-car)) - 1e-4 * base - 1e-4 * noise   # Exp(1e-4), Exp(1), Beta(2,2), Exp(1e-4)
    jac = t[0:6].sum() + np.sum(np.log(car) + np.log1p(-car)) + t[9] + t[10]                                    # log-transform jacobians
    return ll + lp + jac


_cache = {}
def posterior(n_walkers=60, n_steps=3500, burn=1500, seed=0):
    if "s" in _cache: return _cache["s"]
    from scipy.optimize import minimize
    rng = np.random.default_rng(seed)
    t0 = np.r_[np.log([1e4] * 3), np.log([6e-5, 9e-5, 2e-4]), [0.0, -1.4, -3.0], np.log(4800), np.log(500)]
    r = minimize(lambda t: -logpost(t), t0, method="Nelder-Mead", options=dict(maxiter=6000, xatol=1e-4, fatol=1e-4))
    r = minimize(lambda t: -logpost(t), r.x, method="Powell", options=dict(maxiter=20000))
    p = r.x + rng.normal(0, 0.02, (n_walkers, len(r.x)))
    lp = np.array([logpost(w) for w in p]); chain = []
    a = 2.0; half = n_walkers // 2
    for step in range(n_steps):
        for k in (0, 1):
            idx, oth = (np.arange(half), np.arange(half, n_walkers)) if k == 0 else (np.arange(half, n_walkers), np.arange(half))
            z = ((a - 1) * rng.uniform(size=half) + 1) ** 2 / a
            partner = p[rng.choice(oth, half)]
            prop = partner + z[:, None] * (p[idx] - partner)
            lpp = np.array([logpost(q) for q in prop])
            acc = np.log(rng.uniform(size=half)) < (len(r.x) - 1) * np.log(z) + lpp - lp[idx]
            p[idx[acc]] = prop[acc]; lp[idx[acc]] = lpp[acc]
        if step >= burn and step % 5 == 0: chain.append(p.copy())
    S = np.concatenate(chain)
    _cache["s"] = S
    return S


def named(S):
    coef = np.exp(S[:, 0:3]); sat = np.exp(S[:, 3:6]); car = 1 / (1 + np.exp(-S[:, 6:9]))
    d = {}
    for i, c in enumerate(CH):
        d[f"coef_{c}"] = coef[:, i]; d[f"sat_{c}"] = sat[:, i]; d[f"car_{c}"] = car[:, i]
    d["base"] = np.exp(S[:, 9]); d["noise"] = np.exp(S[:, 10])
    return d


def hdi(x, mass=0.94):
    x = np.sort(x); n = int(np.ceil(mass * len(x))); j = np.argmin(x[n - 1:] - x[: len(x) - n + 1])
    return x[j], x[j + n - 1]


def g(v):
    return f"{v:.0f}" if abs(v) >= 100 else f"{v:.2g}"


def lab(n):
    return n.replace("_", "_" + chr(0x200b))   # keep the underscore literal (the SVG post-processing would turn it into a subscript)


@figure("img/1-fS5FcPCTNew2u41aTn9EKA.webp", alt="Prior (centred at 0.5), likelihood (peak at 0.8) and posterior (peak near 0.65, narrower than both) for the coin's probability p of heads: the posterior sits between prior and likelihood.", origin="approx",
        note="illustration: normal curves with the same centres and peak heights (5, 8, 10) as the original")
def prior_post():
    p = np.linspace(0, 1, 500)
    # same peaks as the original figure: prior N(0.5, 0.08), likelihood N(0.8, 0.05), posterior = their product
    from scipy.stats import norm
    pr, li, po = norm.pdf(p, 0.5, 0.08), norm.pdf(p, 0.8, 0.05), norm.pdf(p, 0.65, 0.04)
    po = po / po.max() * 10; pr = pr / pr.max() * 5; li = li / li.max() * 8
    fig, ax = fig_ax(640, 360)
    ax.plot(p, pr, color=C.c4); ax.plot(p, li, color=C.c1); ax.plot(p, po, color=C.primary, lw=3)
    ax.text(0.47, 5.3, "prior", color=C.c4, fontweight="bold", ha="right"); ax.text(0.83, 8.1, "likelihood", color=C.c1, fontweight="bold")
    ax.text(0.62, 10.2, "posterior", color=C.primary, fontweight="bold", ha="right")
    ax.plot([p[np.argmax(po)]], [10], "o", ms=8, color=C.hi, mec=C.bg, mew=2, zorder=5)
    ax.set_xlabel("p"); ax.set_ylabel("density"); ax.set_xlim(0, 1); ax.set_ylim(0, 11.5); ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-z3dp_HTUYH8Gxi8T8ndaig.webp", alt="Posterior density plots of all 11 model parameters (coefficient, saturation and carryover for TV, radio and banners, plus base and noise). Every posterior has a single peak; the 94% intervals are marked.", origin="code",
        note="posterior sampled with an ensemble MCMC sampler instead of NUTS (PyMC not installed); values are close to the original")
def posterior_grid():
    d = named(posterior())
    names = ["coef_TV", "sat_TV", "car_TV", "coef_Radio", "sat_Radio", "car_Radio", "coef_Banners", "sat_Banners", "car_Banners", "base", "noise"]
    fig, axes = plt.subplots(4, 3, figsize=(640 / 72, 560 / 72))
    for ax, n in zip(axes.ravel(), names + [None]):
        if n is None: ax.axis("off"); continue
        x = d[n] * (1e5 if n.startswith("sat") else 1); lo, hi = hdi(x)
        gx = np.linspace(np.percentile(x, 0.2), np.percentile(x, 99.8), 300); dd = gaussian_kde(x)(gx)
        ax.fill_between(gx, dd, color=C.soft, lw=0); ax.plot(gx, dd, color=C.primary, lw=1.75)
        ax.plot([lo, hi], [0, 0], color=C.ink, lw=3, solid_capstyle="butt", clip_on=False)
        ax.text(0.5, 0.58, f"mean {g(x.mean())}", transform=ax.transAxes, ha="center", fontsize=12, color=C.ink, bbox=dict(fc=C.bg, ec="none", pad=1, alpha=0.8))
        ax.text(lo, dd.max() * 0.13, g(lo), ha="center", fontsize=11.5, color=C.muted, bbox=dict(fc=C.bg, ec="none", pad=0.8, alpha=0.8))
        ax.text(hi, dd.max() * 0.13, g(hi), ha="center", fontsize=11.5, color=C.muted, bbox=dict(fc=C.bg, ec="none", pad=0.8, alpha=0.8))
        ax.set_title(lab(n) + (" (×10^-5)" if n.startswith("sat") else ""), fontsize=13.5); ax.set_yticks([]); ax.grid(False); ax.spines["left"].set_visible(False)
        ax.tick_params(labelsize=11); ax.xaxis.get_offset_text().set_fontsize(10)
        ax.set_ylim(-dd.max() * 0.04, dd.max() * 1.05)
        ax.locator_params(axis="x", nbins=3)
    fig.tight_layout(h_pad=1.0, w_pad=0.6)
    return fig


def _pair(xn, yn, w=520, h=380, n=700):
    d = named(posterior()); x, yv = d[xn], d[yn]
    fig = plt.figure(figsize=(w / 72, h / 72))
    gs = GridSpec(2, 2, width_ratios=[4, 1], height_ratios=[1, 4], hspace=0.05, wspace=0.05)
    ax = fig.add_subplot(gs[1, 0]); axt = fig.add_subplot(gs[0, 0], ); axr = fig.add_subplot(gs[1, 1])
    sel = np.random.default_rng(0).choice(len(x), n, replace=False)
    ax.scatter(x[sel], yv[sel], s=9, color=C.primary, alpha=0.4, lw=0)
    ax.set_xlim(x.min() - 0.03 * np.ptp(x), x.max() + 0.03 * np.ptp(x)); ax.set_ylim(yv.min() - 0.03 * np.ptp(yv), yv.max() + 0.03 * np.ptp(yv))
    gx = np.linspace(x.min(), x.max(), 200); gy = np.linspace(yv.min(), yv.max(), 200)
    axt.set_xlim(ax.get_xlim()); axr.set_ylim(ax.get_ylim())
    axt.fill_between(gx, gaussian_kde(x)(gx), color=C.soft, lw=0); axt.plot(gx, gaussian_kde(x)(gx), color=C.primary, lw=1.5)
    kd = gaussian_kde(yv)(gy); axr.fill_betweenx(gy, kd, color=C.soft, lw=0); axr.plot(kd, gy, color=C.primary, lw=1.5)
    for a in (axt, axr):
        a.set_xticks([]) if a is axr else a.set_yticks([]); a.grid(False)
    axt.set_xticks([]); axr.set_yticks([]); axt.set_yticks([]); axr.set_xticks([])
    axt.spines["left"].set_visible(False); axr.spines["bottom"].set_visible(False)
    ax.set_xlabel(lab(xn)); ax.set_ylabel(lab(yn) + " (×10^-5)")
    ax.yaxis.set_major_formatter(lambda v, _: f"{v * 1e5:g}")
    ax.locator_params(axis="x", nbins=5); ax.locator_params(axis="y", nbins=4)
    return fig


@figure("img/1-eGYJbGF5oIRcPwIS0as8Kg.webp", alt="Joint posterior sample of coef_TV against sat_TV with marginal densities: a clear curved, strongly negative relationship; a higher coefficient goes with a lower saturation parameter.", origin="code")
def pair_coef_sat():
    return _pair("coef_TV", "sat_TV")


@figure("img/1-zN_CfeCSQVzTBmKHf0Aa1w.webp", alt="Joint posterior sample of car_TV against sat_TV with marginal densities: a weaker negative relationship; the carryover strength varies between about 0.42 and 0.52.", origin="code")
def pair_car_sat():
    return _pair("car_TV", "sat_TV")


def _predict(S, n=400, seed=0):
    rng = np.random.default_rng(seed)
    sel = S[rng.choice(len(S), n, replace=False)]
    sims = np.array([contributions(t).sum(0) + unpack(t)[3] + rng.normal(0, unpack(t)[4], len(y)) for t in sel])
    return sims.mean(0), sims.std(0)


@figure("img/1-IhIhkpvfSytKmQV4mZUT7Q.webp", alt="Weekly sales over 200 weeks: the observed series (terracotta) and the model's mean prediction (green) with a narrow uncertainty band; the prediction follows the observations closely.", origin="code",
        note="band is the mean prediction plus/minus two standard deviations of the posterior predictive, as in the article")
def predictive():
    m, s = _predict(posterior())
    t = np.arange(len(y))
    fig, ax = fig_ax(640, 320)
    ax.fill_between(t, m - 2 * s, m + 2 * s, color=C.soft2, alpha=0.6, lw=0)
    ax.plot(t, y, color=C.c1, lw=1.75)
    ax.plot(t, m, color=C.primary, lw=1.5)
    ax.text(201, y[-1] + 700, "observed", color=C.c1, fontweight="bold", fontsize=13)
    ax.text(201, m[-1] - 1100, "predicted", color=C.primary, fontweight="bold", fontsize=13)
    ax.set_xlim(0, 235); ax.set_xlabel("week"); ax.set_ylabel("sales"); ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-9yglwM-fDwSX_P6I0pwgGg.webp", alt="Stacked area chart of predicted weekly sales from 2018 to 2021, split into base (about 4,800, constant), banners, radio and TV contributions.", origin="code")
def contributions_area():
    S = posterior()
    coef, sat, car, base, noise = [np.mean(v, axis=0) for v in zip(*[unpack(t) for t in S[::10]])]
    mean_t = S.mean(0)
    sims = np.array([contributions(t) for t in S[::20]]).mean(0)
    uc = pd.DataFrame({"Base": np.full(len(y), np.mean([unpack(t)[3] for t in S[::20]]))}, index=X.index)
    for i, c in enumerate(CH): uc[c] = sims[i]
    adj = uc.div(uc.sum(axis=1), axis=0).mul(y, axis=0)
    cols = {"Base": C.soft2, "Banners": C.c1, "Radio": C.c4, "TV": C.primary}
    fig, ax = fig_ax(640, 380)
    ax.stackplot(adj.index, [adj[k] for k in cols], colors=list(cols.values()), lw=0.6, edgecolor=C.bg)
    cum = adj[list(cols)].cumsum(axis=1).iloc[-1]; prev = 0
    last = adj.index[-1] + pd.Timedelta(days=12)
    mids = adj[list(cols)].cumsum(axis=1).mean(); ys = []; prevm = 0
    for k in cols:
        ys.append((prevm + mids[k]) / 2); prevm = mids[k]
    for i in range(1, len(ys)): ys[i] = max(ys[i], ys[i - 1] + 1500)
    for (k, c), yy in zip(cols.items(), ys):
        ax.text(last, yy, k, color=C.muted if k == "Base" else c, fontweight="bold", va="center", fontsize=13)
    import matplotlib.dates as mdates
    ax.xaxis.set_major_locator(mdates.YearLocator()); ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_xlim(adj.index[0], adj.index[-1] + pd.Timedelta(days=95)); ax.set_ylabel("sales"); ax.grid(axis="x", visible=False)
    return fig
