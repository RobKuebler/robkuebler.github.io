import numpy as np
from charts import *
from registry import figure


@figure("img/1-soLbxLWoPnjHXlw2vjSirg.webp", origin="approx",
        alt="Reward per episode over 1000 training episodes of deep Q-learning on CartPole. Rewards stay near 10 to 20, rise to 200 to 470 around episodes 70 to 150, peak at about 1200 around episode 230, collapse again and only recover at the very end.")
def reward():
    rng = np.random.RandomState(3)
    n = 1000
    r = 9 + rng.gamma(2.0, 3.0, n)                      # a bad agent: balances the pole for ~10-20 steps
    # first learning phase, episodes 60-150
    for i in range(62, 152):
        r[i] = max(r[i], rng.gamma(2.2, 55) * (0.5 + (i - 62) / 90 * 0.8)) if rng.rand() < 0.75 else r[i] + rng.rand() * 30
    for i, v in {72: 355, 128: 430, 148: 470, 77: 300, 134: 335, 100: 255}.items(): r[i] = v
    r[150:222] = 9 + rng.gamma(2.0, 2.0, 72)
    # the exceptional phase around episode 230
    r[222:226] = [40, 80, 530, 190]; r[226] = 925; r[227:232] = [190, 520, 790, 1235, 180]
    r[232:262] = np.clip(rng.gamma(1.6, 90, 30), 20, 650); r[250] = 650; r[236] = 780; r[240] = 490
    r[262:300] = np.clip(r[262:300] * 0.6 + rng.rand(38) * 20, 8, 110)
    r[300:720] = 9 + rng.gamma(2.0, 2.0, 420)
    r[720:735] = 40 + rng.rand(15) * 25
    r[780:830] = r[780:830] + rng.gamma(1.5, 9, 50)
    for i in range(920, 1000): r[i] = max(r[i], rng.gamma(2, 22) * (0.4 + (i - 920) / 80 * 1.6))
    r[928] = 90; r[975] = 105; r[999] = 835
    fig, ax = fig_ax(640, 380)
    lines(ax, [(None, (np.arange(1, n + 1), r), C.primary)], weight="thin")
    ax.set_xlim(0, 1010); ax.set_ylim(0, 1300)
    ax.set_xlabel("Episode"); ax.set_ylabel("Reward")
    ax.set_yticks(range(0, 1201, 200))
    ax.grid(axis="x", visible=False)
    return fig
