import numpy as np
from style import *
from registry import figure


def noise(seed):
    rng = np.random.default_rng(seed)
    fig, ax = fig_ax(250, 250)
    ax.pcolormesh(rng.random((28, 28)), cmap=seq_cmap, vmin=0, vmax=1, edgecolors="none")
    ax.set_aspect("equal"); ax.invert_yaxis(); ax.axis("off")
    return fig


@figure("img/1-9TlkrpAv4Aw6xLLXecZF4g.webp", origin="approx",
        alt="A 28 by 28 pixel image of random noise: no digit is visible.", note="Random noise, regenerated with a fixed seed.")
def noise1():
    return noise(1)


@figure("img/1-w1Sv9VU2NHIols9zdPRAcQ.webp", origin="approx",
        alt="A second 28 by 28 pixel image of random noise: again no digit is visible.", note="Random noise, regenerated with a fixed seed.")
def noise2():
    return noise(2)


@figure("img/1-MO7Quf0gHeLLk2G6bnKBHg.webp", origin="approx",
        alt="A third 28 by 28 pixel image of random noise: no digit is visible.", note="Random noise, regenerated with a fixed seed.")
def noise3():
    return noise(3)
