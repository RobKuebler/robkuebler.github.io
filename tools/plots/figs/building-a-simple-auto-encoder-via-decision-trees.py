import numpy as np
from sklearn.datasets import load_digits
from sklearn.ensemble import RandomTreesEmbedding
from style import *
from registry import figure

X = load_digits().data
FOREST = None


def forest():
    global FOREST
    if FOREST is None:
        FOREST = RandomTreesEmbedding(n_estimators=150, max_depth=6, min_samples_leaf=3, random_state=0).fit(X)
    return FOREST


def leaf_boxes(tree, n_features=64, lo_v=0.0, hi_v=16.0):
    """Feature interval for every leaf: the 'clues' collected along the path from the root."""
    t = tree.tree_
    boxes = {}
    def walk(node, lo, hi):
        if t.children_left[node] == -1:
            boxes[node] = (lo, hi); return
        f, thr = t.feature[node], t.threshold[node]
        hi_l = hi.copy(); hi_l[f] = min(hi_l[f], thr)
        walk(t.children_left[node], lo, hi_l)
        lo_r = lo.copy(); lo_r[f] = max(lo_r[f], thr)
        walk(t.children_right[node], lo_r, hi)
    walk(0, np.full(n_features, lo_v), np.full(n_features, hi_v))
    return boxes


def encode_decode(x):
    f = forest()
    lo = np.full(64, 0.0); hi = np.full(64, 16.0)
    for est in f.estimators_:
        leaf = est.apply(x.reshape(1, -1))[0]
        l, h = BOXES[id(est)][leaf]
        lo = np.maximum(lo, l); hi = np.minimum(hi, h)
    return (lo + hi) / 2   # smallest-error pick inside the candidate set


BOXES = {}
def prep():
    f = forest()
    if not BOXES:
        for est in f.estimators_:
            BOXES[id(est)] = leaf_boxes(est)


def make(k):
    @figure(SRC[k], alt=f"The 8x8 digit {k} as a heatmap next to its reconstruction by a forest of random decision trees; the reconstruction keeps the shape of the {k} with a slightly different, noisier pixel pattern.",
            origin="approx", note="Own eForest re-implementation (sklearn RandomTreesEmbedding encoder, interval-intersection decoder) on sklearn's digits; the article's exact decoder code is not reproduced.")
    def fig():
        import matplotlib.pyplot as plt
        prep()
        d = load_digits()
        i = int(np.where(d.target == k)[0][0])
        orig = d.images[i]
        rec = encode_decode(d.data[i]).reshape(8, 8)
        fig, axs = plt.subplots(1, 2, figsize=(420 / 72, 240 / 72))
        for ax, im, title in zip(axs, (orig, rec), ("Original", "eForest reconstruction")):
            ax.pcolormesh(np.arange(9), np.arange(9), im, cmap=seq_cmap, vmin=0, vmax=16, edgecolors="none", rasterized=False)
            ax.set_ylim(8, 0); ax.set_aspect("equal")
            ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
            for sp in ax.spines.values(): sp.set_visible(False)
            ax.set_title(title, fontsize=13, loc="center", pad=6)
        fig.subplots_adjust(wspace=0.12)
        return fig
    fig.__name__ = f"digit_{k}"
    return fig


SRC = {0: "img/1-zzpPr1q9EoBSgdFu97G46g.webp", 1: "img/1-wu2vRYE0sJ9aJCfdZIr_5g.webp", 2: "img/1-aw3Wqct8TQz9f2Vuy2zmMA.webp", 3: "img/1-6-dKEcCRxX3qNHLyfMbczg.webp",
       4: "img/1-a1raRx2U-XXRLdMihuplbw.webp", 5: "img/1-9P6U1fU0aF4LfFELiJIFvw.webp", 6: "img/1-qVo7uk6VI85HjJAVsxL_3Q.webp", 7: "img/1-ZD42h76PFabNQudLPLfEYg.webp",
       8: "img/1-bkvG9F7He3aDyUaV-pO5ww.webp", 9: "img/1-ulabSu9Hpy7iScaXxbScNA.webp"}
for _k in range(10):
    make(_k)
