import numpy as np
import matplotlib.pyplot as plt
from scipy import stats
from style import *
from registry import figure

x = np.array([
    -1.64934805, 0.52925273, 1.10100092, 0.38566793, -1.56768245,
    1.26195686, 0.92613986, -0.23942803, 0.33933045, 1.14390657,
    0.65466195, -1.36229805, -0.32393554, -0.23258941, 0.17688024,
    1.60774334, -0.22801156, 1.53008133, -1.31431042, -0.27699609])
y = np.array([
    -3.67385666, 3.37543275, 6.25390538, 1.41569973, -2.08413872,
    6.71560158, 6.32344159, 2.40651236, 4.54217349, 6.25778739,
    4.98933806, -2.69713137, 1.45705571, -0.49772953, 1.50502898,
    7.27228263, 1.6267433, 6.43580518, -0.50291509, 0.65674682])


def base(w=640, h=380):
    fig, ax = fig_ax(w, h)
    ax.set_xlim(-3, 3); ax.set_ylim(-14, 16)
    ax.set_xlabel("x"); ax.set_ylabel("y")
    ax.grid(axis="x", visible=False)
    return fig, ax


def posterior_samples(n=12000, seed=1):
    """Posterior of the PyMC model (slope ~ N(0,16), intercept ~ N(0,16), error ~ Exp(1)) on a grid, drawn from directly (no PyMC installed)."""
    rng = np.random.default_rng(seed)
    A = np.linspace(2.0, 4.6, 130); B = np.linspace(0.6, 3.8, 130); S = np.linspace(0.45, 2.6, 110)
    a, b, s = np.meshgrid(A, B, S, indexing="ij")
    res = y[None, None, None, :] - a[..., None] * x - b[..., None]
    logp = stats.norm.logpdf(res, 0, s[..., None]).sum(-1) + stats.norm.logpdf(a, 0, 16) + stats.norm.logpdf(b, 0, 16) - s
    p = np.exp(logp - logp.max()).ravel(); p /= p.sum()
    idx = rng.choice(p.size, n, p=p)
    ia, ib, is_ = np.unravel_index(idx, a.shape)
    jit = lambda g, i: g[i] + rng.uniform(-0.5, 0.5, n) * (g[1] - g[0])
    return jit(A, ia), jit(B, ib), jit(S, is_)


@figure("img/1-U_fbAOQR7u0nz5Q8BM12cw.webp", alt="Scatter plot of the 20 data points: y rises roughly linearly with x, between x = -1.7 and 1.6.", origin="code")
def data():
    fig, ax = base()
    ax.scatter(x, y, s=34, color=C.ink, zorder=5)
    return fig


@figure("img/1-PF1BvVOAmMWGR9TDPcyQ2A.webp", alt="The 20 data points with the least-squares line y = 3.20 x + 2.19 running through them.", origin="code")
def ols():
    slope, icpt = np.polyfit(x, y, 1)
    fig, ax = base()
    xs = np.array([-3, 3])
    ax.plot(xs, slope * xs + icpt, color=C.primary)
    ax.scatter(x, y, s=34, color=C.ink, zorder=5)
    ax.text(-2.9, 12.5, f"y = {slope:.2f} x + {icpt:.2f}", color=C.primary, fontsize=14, fontweight="bold")
    return fig


@figure("img/1-8oi6NzAtUIm9NYyTSZdRYw.webp", alt="Exponential densities f(x) = lambda e^(-lambda x) for lambda 1, 2, and 8; larger lambda starts higher and decays faster.", origin="code")
def expo():
    t = np.linspace(0, 1, 200)
    fig, ax = fig_ax(640, 380)
    for lam, col in [(1, C.primary), (2, C.c4), (8, C.c1)]:
        ax.plot(t, lam * np.exp(-lam * t), color=col)
        ax.plot([], [], color=col, label=f"λ = {lam}")
    ax.legend(loc="upper right")
    ax.text(0.45, 4.6, "f(x) = λ e^{−λx}", color=C.ink, fontsize=17)
    ax.set_xlim(0, 1.0); ax.set_xticks([0, 0.2, 0.4, 0.6, 0.8, 1.0])
    ax.set_xlabel("x"); ax.set_ylabel("density")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-YXWSIPxUvoFJJi-mmYgSGQ.webp", alt="Posterior densities of slope (mean 3.2), intercept (mean 2.2), and error (mean 1.1) with 94% HDIs for the Bayesian linear regression.", origin="approx")
def posterior():
    a, b, s = posterior_samples()
    fig, axes = plt.subplots(1, 3, figsize=(640 / 72, 230 / 72))
    for ax, v, name, col in zip(axes, (a, b, s), ("slope", "intercept", "error"), (C.primary, C.primary, C.primary)):
        kde = stats.gaussian_kde(v)
        lo_, hi_ = np.percentile(v, [0.3, 99.7]); g = np.linspace(lo_, hi_, 300); d = kde(g)
        ax.plot(g, d, color=col); ax.fill_between(g, d, color=C.soft, alpha=0.8)
        srt = np.sort(v); k = int(0.94 * len(v))
        j = np.argmin(srt[k:] - srt[:len(v) - k]); lo, hi = srt[j], srt[j + k]
        ax.plot([lo, hi], [0.12 * d.max()] * 2, color=C.ink, lw=5, solid_capstyle="butt")
        ax.text(v.mean(), d.max() * 1.04, f"mean = {v.mean():.2g}" if name != "error" else f"mean = {v.mean():.2g}", ha="center", color=C.ink, fontsize=13)
        ax.text(lo, 0.19 * d.max(), f"{lo:.2g}", ha="right", va="bottom", color=C.muted, fontsize=12.5)
        ax.text(hi, 0.19 * d.max(), f"{hi:.2g}", ha="left", va="bottom", color=C.muted, fontsize=12.5)
        ax.set_title(name, fontsize=14.5)
        ax.set_yticks([]); ax.set_ylim(0, d.max() * 1.2)
        ax.text((lo + hi) / 2, d.max() * 0.38, "94% HDI", ha="center", color=C.ink, fontsize=13)
        ax.set_xticks(np.round(np.linspace(*np.percentile(v, [4, 96]), 3), 1))
        ax.grid(False); ax.spines["left"].set_visible(False)
        ax.text(lo, -0.17 * d.max(), "", color=C.muted)
    return fig


@figure("img/1-k8oZvtgBetvR0OoP_E3ONw.webp", alt="Linear regression fit through scatter points with a prediction mean line and a wide shaded uncertainty band of plus or minus three sigma.", origin="approx")
def prediction():
    a, b, s = posterior_samples(12000, seed=2)
    rng = np.random.default_rng(3)
    x_new = np.linspace(-3, 3, 50)
    y_pred = rng.normal(a[:, None] * x_new + b[:, None], s[:, None])
    m, sd = y_pred.mean(0), y_pred.std(0)
    fig, ax = base()
    ax.fill_between(x_new, m - 3 * sd, m + 3 * sd, color=C.soft2, alpha=0.55, lw=0)
    ax.plot(x_new, m, color=C.primary)
    ax.scatter(x, y, s=34, color=C.ink, zorder=5)
    ax.text(-2.9, 13.4, "prediction mean ± 3σ", color=C.primary, fontsize=14, fontweight="bold")
    return fig


@figure("img/1-UgXrD6gcNpR1bBVPyM1ZaQ.webp", alt="3 different distributions. Note that the normal distribution has the highest peak, but flattens rapidly towards the edges.", origin="code")
def tails():
    t = np.linspace(-5, 5, 400)
    fig, ax = fig_ax(640, 340)
    ax.plot(t, stats.norm.pdf(t), color=C.primary)
    ax.plot(t, stats.t.pdf(t, 3), color=C.c4)
    ax.plot(t, stats.cauchy.pdf(t), color=C.c1)
    for nm, col in [("Normal", C.primary), ("Student's t", C.c4), ("Cauchy", C.c1)]:
        ax.plot([], [], color=col, label=nm)
    ax.legend(loc="upper right")
    ax.set_xlim(-5, 5); ax.set_yticks([]); ax.set_ylim(0, 0.43)
    ax.grid(False)
    return fig
