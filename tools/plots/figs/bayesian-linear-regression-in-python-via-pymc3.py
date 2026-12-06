import numpy as np
import matplotlib.pyplot as plt
from scipy import stats
from charts import *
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
    scatter(ax, [(None, (x, y), C.ink)])
    return fig


@figure("img/1-PF1BvVOAmMWGR9TDPcyQ2A.webp", alt="The 20 data points with the least-squares line y = 3.20 x + 2.19 running through them.", origin="code")
def ols():
    slope, icpt = np.polyfit(x, y, 1)
    fig, ax = base()
    xs = np.array([-3, 3])
    lines(ax, (xs, slope * xs + icpt))
    scatter(ax, [(None, (x, y), C.ink)])
    legend(ax, [(f"y = {slope:.2f} x + {icpt:.2f}", "line", C.primary)])
    return fig


@figure("img/1-8oi6NzAtUIm9NYyTSZdRYw.webp", alt="Exponential densities f(x) = lambda e^(-lambda x) for lambda 1, 2, and 8; larger lambda starts higher and decays faster.", origin="code")
def expo():
    t = np.linspace(0, 1, 200)
    fig, ax = fig_ax(640, 380)
    lines(ax, {f"λ = {lam}": (t, lam * np.exp(-lam * t)) for lam in (1, 2, 8)})
    ax.text(0.45, 4.6, "f(x) = λ e^{−λx}", color=C.ink, fontsize=17)
    ax.set_xlim(0, 1.0); ax.set_xticks([0, 0.2, 0.4, 0.6, 0.8, 1.0])
    ax.set_xlabel("x"); ax.set_ylabel("density")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-YXWSIPxUvoFJJi-mmYgSGQ.webp", alt="Posterior densities of slope (mean 3.2), intercept (mean 2.2), and error (mean 1.1) with 94% HDIs for the Bayesian linear regression.", origin="approx")
def posterior():
    a, b, s = posterior_samples()
    fig, axes = plt.subplots(1, 3, figsize=(640 / 72, 230 / 72))
    for ax, v, name in zip(axes, (a, b, s), ("slope", "intercept", "error")):
        density(ax, v, title=name)
    return fig


@figure("img/1-k8oZvtgBetvR0OoP_E3ONw.webp", alt="Linear regression fit through scatter points with a prediction mean line and a wide shaded uncertainty band of plus or minus three sigma.", origin="approx")
def prediction():
    a, b, s = posterior_samples(12000, seed=2)
    rng = np.random.default_rng(3)
    x_new = np.linspace(-3, 3, 50)
    y_pred = rng.normal(a[:, None] * x_new + b[:, None], s[:, None])
    m, sd = y_pred.mean(0), y_pred.std(0)
    fig, ax = base()
    band(ax, x_new, m - 3 * sd, m + 3 * sd, m)
    scatter(ax, [(None, (x, y), C.ink)])
    legend(ax, [("prediction mean ± 3σ", "area", C.primary)])
    return fig


@figure("img/1-UgXrD6gcNpR1bBVPyM1ZaQ.webp", alt="3 different distributions. Note that the normal distribution has the highest peak, but flattens rapidly towards the edges.", origin="code")
def tails():
    t = np.linspace(-5, 5, 400)
    fig, ax = fig_ax(640, 340)
    lines(ax, {"Normal": (t, stats.norm.pdf(t)), "Student's t": (t, stats.t.pdf(t, 3)), "Cauchy": (t, stats.cauchy.pdf(t))})
    ax.set_xlim(-5, 5); ax.set_yticks([]); ax.set_ylim(0, 0.43)
    ax.grid(False)
    return fig
