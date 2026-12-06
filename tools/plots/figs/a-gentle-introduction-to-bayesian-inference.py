import numpy as np
from charts import *
from registry import figure


@figure("img/1-0rnISk-qkwZCSKBD8NY3kw.webp",
        alt="Line chart: probability that Claire is a fortune teller rises from about 0% to nearly 100% as correct answers go from 1 to 19, passing 50% at 10.",
        origin="code")
def posterior():
    n = np.arange(1, 20)
    prior = 0.001
    post = prior / (prior + (1 - prior) * 0.5 ** n)
    fig, ax = fig_ax(640, 360)
    lines(ax, (n, post * 100), marker=True)
    scatter(ax, [(None, ([10], [post[9] * 100]), C.hi)], kind="big")
    ax.annotate(f"{post[9]*100:.0f}% after 10 correct", (10, post[9] * 100), (-14, 12), textcoords="offset points", ha="right", color=C.ink, fontsize=13)
    ax.set_xticks(n)
    ax.set_yticks(range(0, 101, 20)); ax.set_yticklabels([f"{v}%" for v in range(0, 101, 20)])
    ax.set_xlim(0.5, 19.5); ax.set_ylim(-3, 104)
    ax.set_xlabel("correct answers in a row"); ax.set_ylabel("P(fortune teller | answers)")
    ax.grid(axis="x", visible=False)
    return fig
