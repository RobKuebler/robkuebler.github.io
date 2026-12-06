import numpy as np
from style import *
from registry import figure

# The article uses TensorFlow; here the same network (3 x 32 ReLU, 2 outputs: mu and ln sigma) and the same loss
# 2*ln(sigma) + ((y - mu) / sigma)^2 are trained with a small NumPy implementation of Adam (batch 32, 100 epochs).


def make_data(heteroscedastic, seed=0):
    rng = np.random.default_rng(seed)
    X = rng.uniform(-1, 7, 1000)
    sig = 0.1 * (X + 1) if heteroscedastic else 0.3
    y = np.sin(X) + rng.normal(0, 1, 1000) * sig
    return X, y


def train(X, y, seed=0, epochs=100, bs=32, lr=1e-3):
    rng = np.random.default_rng(seed)
    sizes = [1, 32, 32, 32, 2]
    W = [rng.uniform(-1, 1, (a, b)) * np.sqrt(6 / (a + b)) for a, b in zip(sizes[:-1], sizes[1:])]
    b_ = [np.zeros(s) for s in sizes[1:]]
    m = [np.zeros_like(p) for p in W + b_]; v = [np.zeros_like(p) for p in W + b_]
    t = 0
    for _ in range(epochs):
        idx = rng.permutation(len(X))
        for k in range(0, len(X), bs):
            xb = X[idx[k:k + bs], None]; yb = y[idx[k:k + bs]]
            acts = [xb]
            for i in range(4):
                z = acts[-1] @ W[i] + b_[i]
                acts.append(np.maximum(z, 0) if i < 3 else z)
            mu, ls = acts[-1][:, 0], acts[-1][:, 1]
            r2 = (yb - mu) ** 2 * np.exp(-2 * ls)
            g = np.stack([-2 * (yb - mu) * np.exp(-2 * ls), 2 - 2 * r2], 1) / len(yb)
            gW, gb = [None] * 4, [None] * 4
            for i in range(3, -1, -1):
                gW[i] = acts[i].T @ g; gb[i] = g.sum(0)
                if i: g = (g @ W[i].T) * (acts[i] > 0)
            t += 1
            for j, (p, gr) in enumerate(zip(W + b_, gW + gb)):
                m[j] = 0.9 * m[j] + 0.1 * gr; v[j] = 0.999 * v[j] + 0.001 * gr ** 2
                p -= lr * (m[j] / (1 - 0.9 ** t)) / (np.sqrt(v[j] / (1 - 0.999 ** t)) + 1e-7)
    def predict(x):
        a = x[:, None]
        for i in range(4):
            a = a @ W[i] + b_[i]
            if i < 3: a = np.maximum(a, 0)
        return a[:, 0], np.exp(a[:, 1])
    return predict


def draw(X, y, predict=None, ylim=None):
    fig, ax = fig_ax(640, 300)
    ax.scatter(X, y, s=7, color=C.subtle, alpha=0.55, linewidths=0, zorder=2, label="data")
    if predict:
        g = np.linspace(-1, 7, 300)
        mu, sg = predict(g)
        ax.fill_between(g, mu - 3 * sg, mu + 3 * sg, color=C.soft2, alpha=0.55, lw=0, zorder=1, label="μ ± 3σ")
        ax.plot(g, mu, color=C.primary, lw=2.75, zorder=3, label="μ")
        h, l = ax.get_legend_handles_labels()
        ax.legend([h[2], h[1], h[0]], [l[2], l[1], l[0]], loc="upper right", ncol=3, bbox_to_anchor=(1, 1.16), columnspacing=1.2, handlelength=1.4, markerscale=4)
    ax.set_xlim(-1.15, 7.15)
    ax.set_xlabel("x"); ax.set_ylabel("y")
    ax.set_xticks(range(-1, 8))
    if ylim: ax.set_ylim(*ylim)
    return fig


@figure("img/1-h6yIjU6TnL-m_BZyD3MZZA.webp", origin="approx",
        alt="Scatter plot of 1000 points of a noisy sine wave for x from -1 to 7, with the same noise level everywhere (standard deviation 0.3).",
        note="TensorFlow replaced by a NumPy re-implementation; data drawn with a NumPy RNG, so individual points differ from the original.")
def const_data():
    X, y = make_data(False)
    return draw(X, y)


@figure("img/1-0DG4OdcWHLHMDl1XBGwU8w.webp", origin="approx",
        alt="The same data with the learned mean curve following the sine wave and a mu plus/minus 3 sigma band of roughly constant width around it.",
        note="Network re-trained in NumPy (same architecture and loss); curve and band are not identical to the TensorFlow run.")
def const_fit():
    X, y = make_data(False)
    return draw(X, y, train(X, y))


@figure("img/1-UeHWPEcLA-oRQku3hl81Cw.webp", origin="approx",
        alt="Scatter plot of 1000 points of a sine wave whose noise grows with x: tight near x = -1 and widely scattered near x = 7.",
        note="Data drawn with a NumPy RNG instead of TensorFlow's.")
def var_data():
    X, y = make_data(True)
    return draw(X, y)


@figure("img/1-1MQGjsRfzhcSfXnsdGr4yw.webp", origin="approx",
        alt="The same data with the learned mean curve and a mu plus/minus 3 sigma band that is narrow near x = -1 and widens steadily towards x = 7, matching the growing noise.",
        note="Network re-trained in NumPy (same architecture and loss).")
def var_fit():
    X, y = make_data(True)
    return draw(X, y, train(X, y))
