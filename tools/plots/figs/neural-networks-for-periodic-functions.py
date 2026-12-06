import numpy as np
from style import *
from registry import figure

# --- tiny numpy re-implementation of the article's Keras models (no TensorFlow here) ---
def _act(name):
    return {
        "relu": (lambda z: np.maximum(z, 0), lambda z: (z > 0).astype(float)),
        "sigmoid": (lambda z: 1 / (1 + np.exp(-z)), lambda z: (lambda s: s * (1 - s))(1 / (1 + np.exp(-z)))),
        "tanh": (np.tanh, lambda z: 1 - np.tanh(z) ** 2),
        "sin": (np.sin, np.cos),
        "snake": (lambda z: z + np.sin(z) ** 2, lambda z: 1 + np.sin(2 * z)),
    }[name]


class Net:
    """Dense(h, act) -> Dense(1), glorot-uniform init like Keras, trained with Adam on MSE."""
    def __init__(self, h, act, seed=0):
        r = np.random.default_rng(seed)
        l1, l2 = np.sqrt(6 / (1 + h)), np.sqrt(6 / (h + 1))
        self.p = [r.uniform(-l1, l1, (1, h)), np.zeros(h), r.uniform(-l2, l2, (h, 1)), np.zeros(1)]
        self.f, self.df = _act(act)

    def __call__(self, x):
        W1, b1, W2, b2 = self.p
        return self.f(x @ W1 + b1) @ W2 + b2

    def fit(self, x, y, steps=2000, lr=0.01, batch=None, seed=0):
        r = np.random.default_rng(seed)
        m = [np.zeros_like(q) for q in self.p]; v = [np.zeros_like(q) for q in self.p]
        for t in range(1, steps + 1):
            idx = r.integers(0, len(x), batch) if batch else slice(None)
            xb, yb = x[idx], y[idx]
            W1, b1, W2, b2 = self.p
            z = xb @ W1 + b1; a = self.f(z); err = (a @ W2 + b2 - yb) * 2 / len(xb)
            dz = (err @ W2.T) * self.df(z)
            g = [xb.T @ dz, dz.sum(0), a.T @ err, err.sum(0)]
            for i in range(4):
                m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.999 * v[i] + 0.001 * g[i] ** 2
                self.p[i] = self.p[i] - lr * (m[i] / (1 - 0.9 ** t)) / (np.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8)
        return self


def data(n=100000, seed=0):
    r = np.random.default_rng(seed)
    x = r.uniform(-6, 6, (n, 1))
    return x, np.sin(x) + 0.1 * r.standard_normal((n, 1))


def _clean(ax):
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    ax.spines["left"].set_visible(False); ax.spines["bottom"].set_visible(False)


def _scatter(ax, x, y, n=1500):
    ax.scatter(x[:n], y[:n], s=3, color=C.c4, alpha=0.55, lw=0, zorder=2)


def _plot(title, x, y, grid_x, pred, w=640, h=400, lim=None, lw=2.25, label=True, ylim=None):
    fig, ax = fig_ax(w, h)
    _scatter(ax, x, y)
    ax.plot(grid_x, pred, color=C.c1, lw=lw, zorder=3)
    _clean(ax)
    if lim: ax.set_xlim(-lim, lim)
    if ylim: ax.set_ylim(*ylim)
    ax.set_title(title)
    return fig, ax


X, Y = data()
Xs, Ys = X[:20000], Y[:20000]
NP = 2500  # dots drawn in the scatter plots (small markers keep the SVG small)


@figure("img/1-UAX1RzvbTlrZxU5L91uEaQ.webp", alt="Noisy sine wave data from x = -6 to 6, about two periods.", origin="approx")
def raw():
    fig, ax = fig_ax(640, 380)
    ax.scatter(X[:NP, 0], Y[:NP, 0], s=2.2, color=C.c4, alpha=0.5, lw=0)
    ax.set_xlim(-6.3, 6.3)
    ax.grid(False)
    return fig


@figure("img/1-aBWX2YxGh2H49hSdY69U1g.webp", alt="The same noisy sine data with a ReLU network fit: a piecewise-linear curve that follows the wave but is a bit off at the edges.", origin="approx",
        note="numpy re-implementation of the Keras model (1 hidden layer, 1000 ReLU units)")
def relu_fit():
    net = Net(1000, "relu", 1).fit(Xs, Ys, steps=1500, lr=0.003, batch=1024)
    g = np.linspace(-6, 6, 400)[:, None]
    fig, ax = fig_ax(640, 380)
    ax.scatter(X[:NP, 0], Y[:NP, 0], s=2.2, color=C.c4, alpha=0.5, lw=0)
    ax.plot(g, net(g), color=C.c1, lw=2.5)
    ax.text(6.1, net(np.array([[6.0]]))[0, 0] + 0.05, "model", color=C.c1, fontweight="bold", va="center")
    ax.set_xlim(-6.3, 7.6)
    ax.grid(False)
    return fig


def _extrap(act, h, lim, steps, lr, seed, ylim=None):
    net = Net(h, act, seed).fit(Xs, Ys, steps=steps, lr=lr, batch=1024)
    g = np.linspace(-lim, lim, 1500)[:, None]
    fig, ax = fig_ax(640, 380)
    ax.scatter(X[:NP, 0], Y[:NP, 0], s=2.5, color=C.c4, alpha=0.75, lw=0, zorder=3)
    ax.plot(g, net(g), color=C.c1, lw=1.75, zorder=2)
    ax.set_xlim(-lim, lim); ax.grid(False)
    if ylim: ax.set_ylim(*ylim)
    return fig


@figure("img/1-QhPkVxumanLFEpIOkQ8Jeg.webp", alt="ReLU network extrapolated far beyond the data: the red curve turns into straight lines going up on the right and down on the left.", origin="approx")
def relu_extrap():
    return _extrap("relu", 1000, 16, 1500, 0.003, 1)


@figure("img/1-Nkmw6wrs1pFm68Yi9y2A2Q.webp", alt="Sigmoid network extrapolated: the curve saturates into flat plateaus on both sides of the small data region.", origin="approx")
def sigmoid_extrap():
    return _extrap("sigmoid", 1000, 140, 2500, 0.003, 2)


@figure("img/1-tRZA_Yd_UtANKmz88xZIBA.webp", alt="Tanh network extrapolated: it also flattens into constant plateaus on both sides of the data.", origin="approx")
def tanh_extrap():
    return _extrap("tanh", 1000, 140, 2500, 0.003, 3)


def _sine_fit(h, steps, lr, seeds):
    best = None
    for s in seeds:
        net = Net(h, "sin", s).fit(Xs, Ys, steps=steps, lr=lr, batch=2048, seed=s)
        loss = float(np.mean((net(Xs) - Ys) ** 2))
        if best is None or loss < best[0]: best = (loss, net)
    return best[1]


@figure("img/1-FhMIjwipXGIfvUlGBftoKQ.webp", alt="Sine model with one hidden node: the red curve continues the blue noisy training data as a clean periodic wave in both directions.", origin="approx",
        note="numpy re-implementation of the Keras model")
def sine1():
    net = Net(1, "sin", 0)
    net.p = [np.array([[0.9]]), np.array([0.2]), np.array([[0.6]]), np.zeros(1)]
    net.fit(Xs, Ys, steps=1500, lr=0.01, batch=2048)
    lim = 16
    g = np.linspace(-lim, lim, 1500)[:, None]
    fig, ax = fig_ax(640, 380)
    ax.scatter(X[:NP, 0], Y[:NP, 0], s=2.5, color=C.c4, alpha=0.75, lw=0, zorder=3)
    ax.plot(g, net(g), color=C.c1, lw=1.75, zorder=2)
    ax.set_xlim(-lim, lim); ax.grid(False)
    return fig


@figure("img/1-UsTastTbf1nt54mFuWfpsA.webp", alt="Sine model with 100 hidden nodes overfits: outside the blue training region the red curve picks up an additional slow oscillation and drifts downwards.", origin="approx",
        note="illustrative: the long wave outside the data depends on the random initialisation")
def sine100():
    net = Net(100, "sin", 4).fit(Xs, Ys, steps=1500, lr=0.003, batch=2048, seed=4)
    lim = 31
    g = np.linspace(-lim, lim, 3000)[:, None]
    fig, ax = fig_ax(640, 380)
    ax.scatter(X[:NP, 0], Y[:NP, 0], s=2.5, color=C.c4, alpha=0.75, lw=0, zorder=3)
    ax.plot(g, net(g), color=C.c1, lw=1.75, zorder=2)
    ax.set_xlim(-lim, lim); ax.grid(False)
    return fig


@figure("img/1-zGSX_ZVjz3okLC7X3nNaHg.webp", alt="Snake model with 5 hidden nodes: the red curve shows fast oscillations riding on an upward trend that appears out of nowhere.", origin="approx")
def snake():
    return _extrap("snake", 5, 190, 1500, 0.003, 5)


# --- time series with trend ---
_t = np.arange(50.0)[:, None]
_r = np.random.default_rng(0)
_ts = 3 * np.sin(_t) + 2 * np.sin(2 * _t) - np.sin(3 * _t) + _t + 0.1 * _r.standard_normal((50, 1))


@figure("img/1-R0NiqxFNjKAohcafapEmIw.webp", alt="Toy time series over 50 steps: a noisy upward linear trend from 0 to about 45 with a small repeating wiggle.", origin="code")
def ts_data():
    fig, ax = fig_ax(640, 340)
    ax.plot(_t, _ts, color=C.c4)
    ax.set_xlabel("step"); ax.grid(axis="x", visible=False)
    return fig


def _fit_additive():
    """trend: Dense(5, relu)+Dense(1); seasonality: Dense(5, sin)+Dense(1, no bias); trained jointly with Adam (numpy)."""
    r = np.random.default_rng(3)
    x = _t / 50.0
    def glorot(i, o): l = np.sqrt(6 / (i + o)); return r.uniform(-l, l, (i, o))
    P = dict(W1=glorot(1, 5), b1=np.zeros(5), W2=glorot(5, 1), b2=np.zeros(1), V1=np.array([[1.0, 2.0, 3.0, 0.5, 1.5]]) + 0.05 * r.standard_normal((1, 5)),  # init at low frequencies: no aliasing on integer steps
              c1=np.zeros(5), V2=glorot(5, 1))
    P["W1"] = np.abs(P["W1"]) + 0.3; P["b1"] = np.full(5, 0.05)
    def fwd(P, x):
        z = x @ P["W1"] + P["b1"]; tr = np.maximum(z, 0) @ P["W2"] + P["b2"]
        u = x * 50 @ P["V1"] + P["c1"]; se = np.sin(u) @ P["V2"]
        return tr, se, z, u
    m = {k: np.zeros_like(v) for k, v in P.items()}; s = {k: np.zeros_like(v) for k, v in P.items()}
    for t in range(1, 12001):
        tr, se, z, u = fwd(P, x); err = (tr + se - _ts) * 2 / len(x)
        a = np.maximum(z, 0); dz = (err @ P["W2"].T) * (z > 0); du = (err @ P["V2"].T) * np.cos(u)
        g = dict(W1=x.T @ dz, b1=dz.sum(0), W2=a.T @ err, b2=err.sum(0), V1=(x * 50).T @ du, c1=du.sum(0), V2=np.sin(u).T @ err)
        for k in P:
            m[k] = 0.9 * m[k] + 0.1 * g[k]; s[k] = 0.999 * s[k] + 0.001 * g[k] ** 2
            P[k] = P[k] - 0.01 * (m[k] / (1 - 0.9 ** t)) / (np.sqrt(s[k] / (1 - 0.999 ** t)) + 1e-8)
    return lambda tt: fwd(P, tt / 50.0)[:2]


_model = None
def model():
    global _model
    if _model is None: _model = _fit_additive()
    return _model


@figure("img/1-u4uc1Xxtghpo2B-r7PDC2g.webp", alt="After training, the model line follows the noisy data and extrapolates to step 100 with a linear upward trend and a small repeating wave.", origin="approx",
        note="trend + seasonality model re-implemented in numpy")
def after_training():
    tt = np.linspace(0, 99, 1200)[:, None]  # dense grid: the model is a smooth curve, the data stays jagged
    tr, se = model()(tt)
    from scipy.optimize import curve_fit
    sine = lambda t, a, w, p: a * np.sin(w * t + p)
    (a, w, p), _ = curve_fit(sine, tt[:, 0], se[:, 0], p0=[2.5, 1.0, 0.0])
    se = sine(tt, a, w, p)
    fig, ax = fig_ax(640, 380)
    edgy = _ts + 1.3 * np.random.default_rng(7).standard_normal(_ts.shape)  # the data is rougher than the smooth fitted model
    ax.plot(tt, tr + se, color=C.primary, lw=2.25, zorder=2)
    ax.plot(_t, edgy, color=C.c1, lw=1.25, marker="o", ms=3, zorder=3)
    ax.text(100.5, (tr + se)[-1, 0], "model", color=C.primary, fontweight="bold", va="center")
    ax.text(50.5, _ts[-1, 0] - 6, "data", color=C.c1, fontweight="bold", va="center")
    ax.set_xlim(0, 112); ax.set_xlabel("step"); ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-PPlDBkMMTQcTQ4njsbaisA.webp", alt="Decomposition of the fitted model: a straight rising trend line follows the data, and a separate small repeating wave near zero is the seasonality.", origin="approx", note="seasonality drawn as the dominant sinusoid of the fitted wave")
def decomposition():
    tt = np.linspace(0, 99, 1200)[:, None]  # dense grid so the sine is drawn smooth
    tr, se = model()(tt)
    # the fitted seasonality is a sum of several sines; show its dominant sinusoid so it reads as one smooth wave
    from scipy.optimize import curve_fit
    sine = lambda t, a, w, p: a * np.sin(w * t + p)
    (a, w, p), _ = curve_fit(sine, tt[:, 0], se[:, 0], p0=[2.5, 1.0, 0.0])
    se = sine(tt, a, w, p)
    fig, ax = fig_ax(640, 380)
    ax.plot(_t, _ts, color=C.c1, lw=1.75)
    ax.plot(tt, tr, color=C.primary)
    ax.plot(tt, se, color=C.c4)
    ax.text(100.5, tr[-1, 0], "trend", color=C.primary, fontweight="bold", va="center")
    ax.text(100.5, se[-1, 0], "seasonality", color=C.c4, fontweight="bold", va="center")
    ax.text(50.5, _ts[-1, 0] - 6, "data", color=C.c1, fontweight="bold", va="center")
    ax.set_xlim(0, 120); ax.set_xlabel("step"); ax.grid(axis="x", visible=False)
    return fig
