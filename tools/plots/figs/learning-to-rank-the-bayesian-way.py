import numpy as np
import pandas as pd
from scipy.stats import gaussian_kde
import matplotlib.pyplot as plt
from style import *
from registry import figure

# --- data: exactly the article's code ---
np.random.seed(0)

def determine_winner(player_1, player_2):
    if player_1 == 0 and player_2 == 1: return np.random.binomial(n=1, p=0.05)
    if player_1 == 0 and player_2 == 2: return np.random.binomial(n=1, p=0.05)
    if player_1 == 1 and player_2 == 0: return np.random.binomial(n=1, p=0.9)
    if player_1 == 1 and player_2 == 2: return np.random.binomial(n=1, p=0.1)
    if player_1 == 2 and player_2 == 0: return np.random.binomial(n=1, p=0.9)
    if player_1 == 2 and player_2 == 1: return np.random.binomial(n=1, p=0.85)

games = pd.DataFrame({"Player 1": np.random.randint(0, 3, size=1000), "Player 2": np.random.randint(0, 3, size=1000)}).query("`Player 1` != `Player 2`")
games["Player 1 wins"] = games.apply(lambda row: determine_winner(row["Player 1"], row["Player 2"]), axis=1)
new_games = pd.DataFrame({"Player 1": [3, 3], "Player 2": [2, 2], "Player 1 wins": [1, 1]})
games = pd.concat([games, new_games], ignore_index=True)


# --- model: strength ~ N(0, 1) x5, wins ~ Bernoulli(sigmoid(s1 - s2)); sampled with a small HMC (PyMC is not installed here) ---
def sample(n_chains=4, n_draw=1000, n_tune=500, seed=1):
    a, b, w = games["Player 1"].values, games["Player 2"].values, games["Player 1 wins"].values.astype(float)
    def logp_grad(s):
        d = s[a] - s[b]
        p = 1 / (1 + np.exp(-d))
        lp = np.sum(w * d - np.logaddexp(0, d)) - 0.5 * np.sum(s ** 2)
        g = np.zeros(5)
        np.add.at(g, a, w - p); np.add.at(g, b, -(w - p))
        return lp, g - s
    rng = np.random.default_rng(seed)
    out = []
    for _ in range(n_chains):
        s = rng.normal(0, 0.1, 5); lp, g = logp_grad(s); eps = 0.12; draws = []
        for i in range(n_tune + n_draw):
            q = s.copy(); m = rng.normal(size=5); gq = g.copy(); h0 = lp - 0.5 * m @ m
            m = m + 0.5 * eps * gq
            for j in range(15):
                q = q + eps * m
                lq, gq = logp_grad(q)
                m = m + (eps if j < 14 else 0.5 * eps) * gq
            h1 = lq - 0.5 * m @ m
            if np.log(rng.uniform()) < h1 - h0: s, lp, g = q, lq, gq
            if i >= n_tune: draws.append(s.copy())
        out.append(draws)
    return np.array(out).reshape(-1, 5)


def hdi(x, mass=0.94):
    x = np.sort(x); n = int(np.ceil(mass * len(x)))
    j = np.argmin(x[n - 1:] - x[: len(x) - n + 1])
    return x[j], x[j + n - 1]


_S = None
def draws():
    global _S
    if _S is None: _S = sample()
    return _S


def _fmt(v):
    return f"{v:.2g}"


@figure("img/1-xMUfd_fLiI4TOJuZh1mAoA.webp", alt="Five posterior density plots for the strengths of players 0 to 4. Means: -2.1, -0.26, 1.3, 1.1 and 0.025, with 94% intervals of increasing width for the players with fewer games; player 4, who never played, keeps the prior.", origin="code",
        note="re-run with a small HMC sampler on the article's data; means are close to the original (-2.1, -0.26, 1.3, 1.1, 0.025)")
def posteriors():
    S = draws()
    fig, axes = plt.subplots(2, 3, figsize=(640 / 72, 330 / 72))
    for i, ax in enumerate(axes.ravel()):
        if i >= 5: ax.axis("off"); continue
        x = S[:, i]; g = np.linspace(x.min() - 0.5, x.max() + 0.5, 300); d = gaussian_kde(x)(g)
        ax.fill_between(g, d, color=C.soft, lw=0); ax.plot(g, d, color=C.primary, lw=1.75)
        lo, hi = hdi(x)
        ax.plot([lo, hi], [0, 0], color=C.ink, lw=3, solid_capstyle="butt", clip_on=False)
        ax.text(x.mean(), d.max() * 0.62, f"mean {_fmt(x.mean())}", ha="center", fontsize=12.5, color=C.ink, bbox=dict(fc=C.bg, ec="none", pad=1, alpha=0.8))
        ax.text(lo, d.max() * 0.13, _fmt(lo), ha="center", fontsize=12, color=C.muted, bbox=dict(fc=C.bg, ec="none", pad=0.8, alpha=0.8))
        ax.text(hi, d.max() * 0.13, _fmt(hi), ha="center", fontsize=12, color=C.muted, bbox=dict(fc=C.bg, ec="none", pad=0.8, alpha=0.8))
        ax.set_title(f"strength[{i}]", fontsize=13.5)
        ax.set_yticks([]); ax.grid(False); ax.spines["left"].set_visible(False)
        ax.tick_params(labelsize=12)
        ax.set_ylim(-d.max() * 0.04, d.max() * 1.05)
    fig.tight_layout(h_pad=1.2, w_pad=0.8)
    return fig


@figure("img/1-pv_-VAagAYLvatJ8ohyKog.webp", alt="Forest plot of the 94% intervals of the five player strengths: player 0 is lowest, players 2 and 3 are highest, player 3 and especially player 4 have much wider intervals.", origin="code")
def forest():
    S = draws()
    fig, ax = fig_ax(520, 300)
    for i in range(5):
        y = 4 - i; x = S[:, i]
        lo, hi = hdi(x); q1, q3 = np.percentile(x, [25, 75])
        ax.plot([lo, hi], [y, y], color=C.primary, lw=1.75)
        ax.plot([q1, q3], [y, y], color=C.primary, lw=5, solid_capstyle="butt")
        ax.plot([np.median(x)], [y], "o", ms=7, color=C.bg, mec=C.primary, mew=1.75, zorder=5)
    ax.set_yticks(range(5)); ax.set_yticklabels([f"strength[{i}]" for i in range(4, -1, -1)])
    ax.set_ylim(-0.6, 4.6); ax.set_xlabel("94% HDI (thick: middle 50%)"); ax.grid(axis="y", visible=False)
    return fig
