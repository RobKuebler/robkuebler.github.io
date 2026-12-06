import numpy as np
from scipy.stats import binom
from style import *
from registry import figure


@figure("img/1-qr213CUf2UIulR3_3_CKGg.webp", alt="Probability distribution of the number of heads in 1000 fair coin flips: a bell shape tightly concentrated around 500, almost no mass below 450 or above 550; the peak is about 0.025.", origin="code")
def coin_pmf():
    k = np.arange(280, 721)
    p = binom.pmf(k, 1000, 0.5)
    fig, ax = fig_ax(640, 360)
    ax.fill_between(k, p, step="mid", color=C.primary, lw=0)
    ax.plot([500], [p[k == 500][0]], "o", ms=8, color=C.hi, mec=C.bg, mew=2, zorder=5)
    ax.annotate("P(X = 500) ≈ 0.025", (500, p[k == 500][0]), (40, -2), textcoords="offset points", color=C.ink, fontsize=13, va="center")
    ax.set_xlabel("number of heads"); ax.set_ylabel("probability")
    ax.set_xlim(280, 720); ax.set_ylim(0, 0.028)
    ax.grid(axis="x", visible=False)
    return fig


@figure("img/1-K_NoYZ9QAE5ChBcfjNv4wA.webp", alt="Binary Shannon entropy I(p) against p: a symmetric arch that peaks at 1.0 at p = 0.5 and drops towards 0 at p = 0 and p = 1.", origin="code")
def entropy():
    p = np.linspace(0.01, 0.99, 200)
    I = -p * np.log2(p) - (1 - p) * np.log2(1 - p)
    fig, ax = fig_ax(520, 340)
    ax.plot(p, I, color=C.primary)
    ax.plot([0.5], [1], "o", ms=8, color=C.hi, mec=C.bg, mew=2, zorder=5)
    ax.set_xlabel("p"); ax.set_ylabel("I(p)")
    ax.set_xlim(0, 1); ax.set_ylim(0, 1.08)
    return fig


@figure("img/1-t59dxwe1XueNSsuphy6OqQ.webp", alt="Test accuracy of a Hoeffding tree fitted at once (about 91 percent, dashed line) versus one built incrementally from a stream: it starts near 50 percent, jumps to about 85 percent after 23 samples and settles near 88 percent after 70 samples.", origin="approx",
        note="scikit-multiflow is unmaintained; curve redrawn from the original (same shape, plateau at about 88 %, reference 90.8 %)")
def streaming():
    v = [.512,.512,.489,.517,.508,.490,.514,.630,.645,.562,.556,.612,.617,.608,.592,.595,.620,.672,.669,.671,.676,.685,.700,.849,
         .851,.854,.867,.870,.866,.866,.864,.858,.856,.855,.854,.856,.869,.870,.872,.875,.878,.877,.881,.879,.883,.881,.879,.878,
         .883,.883,.884,.885,.889,.887,.887,.889,.888,.888,.886,.885,.884,.883,.882,.883,.885,.880,.881,.881,.880,.882,.882,.881]
    full = 0.908
    fig, ax = fig_ax(640, 380)
    ax.plot([0, len(v) - 1], [full, full], color=C.c4, ls=(0, (5, 4)))
    ax.plot(v, color=C.primary)
    ax.text(len(v) - 1, full + 0.012, "built at once", color=C.c4, ha="right", fontweight="bold", fontsize=13.5)
    ax.text(len(v) - 1, v[-1] - 0.03, "built incrementally", color=C.primary, ha="right", fontweight="bold", fontsize=13.5)
    ax.set_xlabel("number of samples seen"); ax.set_ylabel("accuracy")
    ax.set_xlim(0, len(v) - 1); ax.set_ylim(0.46, 0.95)
    ax.grid(axis="x", visible=False)
    return fig
