import numpy as np
from style import *
from registry import figure


@figure("img/1-uQNh4ET1Ltj-QT-8Rase6A.webp", origin="approx",
        alt="Mean evaluation reward of a Mountain Car agent over 120,000 timesteps: flat at -200 for the first 45,000 steps, then a jumpy rise to about -100.",
        note="Look-alike from synthetic data (the original is one noisy training run).")
def mountain_car():
    rng = np.random.default_rng(3)
    t = np.arange(1000, 120001, 1000)
    base = np.clip(-200 + (t - 44000) / 44000 * 100, -200, -106)
    noise = rng.normal(0, 1, t.size) * np.where(t < 45000, 0, 24 * np.exp(-(t - 45000) / 70000) + 4.5)
    y = base + noise
    y[t < 45500] = -200
    y = np.where(y > -98, -98 - (y + 98) * 0.6 * 0 - np.abs(rng.normal(0, 1.5, t.size)), y)
    y = np.clip(y, -200, -97)
    # some episodes fail completely and drop back to -200 during the climb
    drops = rng.random(t.size) < 0.12
    y[(t > 50000) & (t < 80000) & drops] = -200
    fig, ax = fig_ax(640, 380)
    ax.plot(t, y, color=C.primary, lw=2)
    ax.set_xlabel("timestep"); ax.set_ylabel("mean reward (10 runs)")
    ax.set_xlim(0, 122000); ax.set_xticks(range(0, 120001, 20000)); ax.set_xticklabels(["0"] + [f"{k}k" for k in range(20, 121, 20)])
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-_puU41rxXR2ebVs_iMALdA.webp", origin="approx",
        alt="Mean reward of a Breakout agent over 3 million timesteps: rises from near 0 to roughly 15-25, with strong fluctuations that grow over time.",
        note="Look-alike from synthetic data (the original is one noisy training run).")
def breakout():
    rng = np.random.default_rng(11)
    t = np.arange(5000, 2_960_001, 5000)
    trend = 0.5 + 6.2e-6 * t * (1 + 0.0) - 1.0e-13 * t**2
    sd = 0.6 + 2.7e-6 * t
    y = np.clip(trend + rng.normal(0, 1, t.size) * sd, 0, 35)
    y = np.maximum(y, np.where(t > 6e5, 2.5, 0))
    y[:8] = np.abs(rng.normal(0.4, 0.2, 8))
    fig, ax = fig_ax(640, 380)
    ax.plot(t, y, color=C.primary, lw=1.25)
    ax.set_xlabel("timestep"); ax.set_ylabel("mean reward")
    ax.set_xlim(0, 3.1e6); ax.set_ylim(0, 36)
    ax.set_xticks(np.arange(0, 3.01e6, 5e5)); ax.set_xticklabels(["0", "0.5M", "1M", "1.5M", "2M", "2.5M", "3M"])
    ax.grid(axis="x", visible=False)
    return fig
