import numpy as np
from style import *
from registry import figure


class StreamingMeanAndVariance:
    def __init__(self):
        self.mean = 0
        self.variance = 0
        self.n_elements = 0

    def update(self, element):
        self.variance = ((self.variance + self.mean ** 2) * self.n_elements + element ** 2) / (self.n_elements + 1)
        self.mean = ((self.mean * self.n_elements) + element) / (self.n_elements + 1)
        self.variance = self.variance - self.mean ** 2
        self.n_elements += 1


def run(data):
    """Scan the stream exactly as in the article; the band is the mean +- 3 standard deviations seen BEFORE each element."""
    m = StreamingMeanAndVariance()
    means, bands, outliers = [], [], []
    with np.errstate(all="ignore"):
        for i, s in enumerate(data):
            sd = np.sqrt(m.variance)
            means.append(m.mean); bands.append(3 * sd)
            if not -3 <= (s - m.mean) / sd <= 3:
                outliers.append(i)
            m.update(s)
    return np.array(means), np.array(bands), np.array(outliers)


def stream_fig(data, ylim):
    means, bands, out = run(data)
    t = np.arange(len(data))
    fig, ax = fig_ax(640, 330)
    sl = slice(None, None, 10)
    ax.fill_between(t[sl], (means - bands)[sl], (means + bands)[sl], color=C.soft2, alpha=0.55, lw=0, zorder=1)
    ax.plot(t, data, color=C.c4, lw=0.6, alpha=0.8, zorder=2)
    ax.plot(t, means, color=C.hi, lw=2.25, zorder=4)
    ax.scatter(out, data[out], s=22, color=C.c1, edgecolor=C.bg, linewidth=0.7, zorder=5)
    ax.set_xlim(0, len(data)); ax.set_ylim(*ylim)
    ax.set_xlabel("element in the stream"); ax.set_ylabel("value")
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-Ii7YjVQmcZGcsz9FMQRmbw.webp", alt="10,000 standard normal measurements in blue with the mean in yellow and a green band of three standard deviations around it. Only a few points fall outside the band and are marked red.", origin="code")
def stream_normal():
    np.random.seed(0)
    return stream_fig(np.random.randn(10000), (-4.6, 4.6))


@figure("img/1-edQdw_VELnzMiT4zRKJ8qg.webp", alt="The stream shifts from N(0,1) to N(2,1) after 10 percent and to N(-2,1) after another 40 percent. Many outliers (red) appear right after each shift, then the mean and band adapt slowly; after the second shift the band is so wide that no outliers are flagged for a long time.", origin="code")
def stream_shift():
    np.random.seed(0)
    n = 10000
    data = np.concatenate([np.random.randn(n // 10), np.random.randn(4 * n // 10) + 2, np.random.randn(n // 2) - 2])
    return stream_fig(data, (-8.5, 7))
