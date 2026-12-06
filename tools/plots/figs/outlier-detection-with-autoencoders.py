import time
import numpy as np
import matplotlib as mpl
import matplotlib.pyplot as plt
from sklearn import svm
from sklearn.covariance import EllipticEnvelope
from sklearn.datasets import make_blobs, make_moons
from sklearn.ensemble import IsolationForest
from sklearn.kernel_approximation import Nystroem
from sklearn.linear_model import SGDOneClassSVM
from sklearn.neighbors import LocalOutlierFactor
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import make_pipeline
from charts import *
from registry import figure

# --- data from the article's real keras code (tools/plots/tf_outlier_ae.py, run in tools/plots/.venv-tf with tensorflow)
import os
_D = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "cache", "outlier_ae_circle.npz"))
CIRCLE, WITH_OUT, REC, LAT, T = _D["points"], _D["pwo"], _D["rec"], _D["lat"], _D["t"]
OUTLIERS = WITH_OUT[-2:]


def circle_ax(w=420, h=420):
    fig, ax = fig_ax(w, h)
    ax.set_aspect("equal")
    ax.set_xlim(-1.3, 2.3); ax.set_ylim(-1.3, 2.3)
    ax.set_xticks([-1, 0, 1, 2]); ax.set_yticks([-1, 0, 1, 2])
    return fig, ax


@figure("img/1-dAprsqFOjkmvZufbksKDhg.webp",
        alt="Scatter plot of 1000 noisy 2D points forming a ring of radius about 1 around the origin.", origin="code",
        note="Article's tensorflow code (seed 1234) run with tensorflow-cpu.")
def circle():
    fig, ax = fig_ax(420, 420)
    ax.set_aspect("equal")
    scatter(ax, (CIRCLE[:, 0], CIRCLE[:, 1]), kind="dense")
    ax.set_xlim(-1.3, 1.3); ax.set_ylim(-1.3, 1.3)
    return fig


@figure("img/1-Ujq8DZB3bKZ4BTKieaqheg.webp",
        alt="The same ring with two added outliers: one at the center (0, 0) and one far away at (2, 2), both marked in orange.", origin="code")
def circle_outliers():
    fig, ax = circle_ax()
    scatter(ax, (CIRCLE[:, 0], CIRCLE[:, 1]), kind="dense")
    scatter(ax, [(None, (OUTLIERS[:, 0], OUTLIERS[:, 1]), C.hi)], kind="big")
    ax.annotate("(0, 0)", (0, 0), (10, 8), textcoords="offset points", color=C.ink, fontsize=13)
    ax.annotate("(2, 2)", (2, 2), (-10, -20), textcoords="offset points", color=C.ink, fontsize=13, ha="right")
    return fig


@figure("img/1-ZiP8eamoRfLr3uFheVFsgA.webp",
        alt="The noisy circle with two outliers in green and the autoencoder's reconstruction in terracotta, which traces a nearly closed, slightly polygonal ring close to the unit circle; the outliers at (0, 0) and (2, 2) stay where they are.", origin="code",
        note="Article's keras autoencoder (16-16-16-1-16-16-16-2, relu, 500 epochs, seed 1234) trained with tensorflow-cpu.")
def reconstruction():
    fig, ax = circle_ax(440, 440)
    ax.set_xticks([-1, -0.5, 0, 0.5, 1, 1.5, 2]); ax.set_yticks([-1, -0.5, 0, 0.5, 1, 1.5, 2])
    ax.set_xticklabels(["-1.0", "-0.5", "0.0", "0.5", "1.0", "1.5", "2.0"]); ax.set_yticklabels(["-1.0", "-0.5", "0.0", "0.5", "1.0", "1.5", "2.0"])
    scatter(ax, [("Original data", (WITH_OUT[:-2, 0], WITH_OUT[:-2, 1]), C.primary)], kind="dense", alpha=0.4)
    scatter(ax, [(None, (OUTLIERS[:, 0], OUTLIERS[:, 1]), C.primary)])
    scatter(ax, [("Reconstructed data", (REC[:-2, 0], REC[:-2, 1]), C.c1)], kind="dense", alpha=1)
    ax.set_title("Circle data with outliers and reconstruction", loc="left", pad=8)
    legend(ax)
    return fig


@figure("img/1-KvNNh5-mFo8-Ks4GZHbXBw.webp",
        alt="The reconstructed points form a closed curve; the two reconstructed outliers, marked in orange, lie on this curve just like the normal points, so they are not detected.", origin="code")
def outliers_on_curve():
    fig, ax = fig_ax(460, 420)
    ax.set_aspect("equal")
    rec = REC
    scatter(ax, (rec[:-2, 0], rec[:-2, 1]), kind="dense", alpha=1)
    scatter(ax, [(None, (rec[-2:, 0], rec[-2:, 1]), C.hi)], kind="big")
    ax.set_xlim(-1.12, 1.12); ax.set_ylim(-1.12, 1.12)
    ticks = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]
    ax.set_xticks(ticks); ax.set_yticks(ticks)
    ax.set_xticklabels(["%.2f" % v for v in ticks], fontsize=12); ax.set_yticklabels(["%.2f" % v for v in ticks], fontsize=12)
    ax.text(0.0, 0.0, "Outliers", ha="center", va="center", color=C.ink, fontsize=18, fontweight="600")
    for p, start in zip(rec[-2:], ((0.0, -0.14), (0.1, 0.14))):
        ax.annotate("", p, start, arrowprops=dict(arrowstyle="-|>", color=C.hi_stroke, lw=1.5, shrinkA=0, shrinkB=5))
    return fig


def _tcol(frac):
    return seq_cmap(0.4 + 0.6 * frac)


@figure("img/1-qIGeJZpacuRvPx51QTVDyA.webp",
        alt="Three panels joined by arrows: the colour-coded noisy circle goes through the encoder to a one-dimensional line, and through the decoder to a nearly closed ring with the same colours.", origin="code",
        note="Each panel recreated from the article's keras autoencoder (encoder output and decoder output), arrows drawn in the figure.")
def unroll():
    W, H = 640, 205
    fig = plt.figure(figsize=(W / 72, H / 72))
    base, ph = 34, 134      # px from bottom, panel height
    def mk(x0, w, title):
        ax = fig.add_axes([x0 / W, base / H, w / W, ph / H])
        ax.set_title(title, loc="center", fontsize=13, pad=6)
        return ax
    col = _tcol((T - T.min()) / (T.max() - T.min()))
    a1 = mk(34, 134, "Original data"); a2 = mk(256, 134, ""); a3 = mk(500, 134, "Decoded data")
    scatter(a1, (CIRCLE[:, 0], CIRCLE[:, 1]), kind="dense", alpha=1, c=col); a1.set_aspect("equal"); a1.set_xlim(-1.35, 1.35); a1.set_ylim(-1.35, 1.35)
    a2.set_position([256 / W, (base + ph / 2 - 24) / H, 134 / W, 48 / H]); fig.text((256 + 67) / W, (base + ph + 3) / H, "Encoded (1D) data", ha="center", va="bottom", fontsize=13, fontweight="600")
    scatter(a2, (LAT[:, 0], np.zeros(len(LAT))), kind="dense", alpha=1, c=col); a2.set_xlim(LAT.min() - 0.1, LAT.max() + 0.1); a2.set_ylim(-1, 1)
    a2.set_yticks([]); a2.grid(axis="y", visible=False)
    scatter(a3, (REC[:-2, 0], REC[:-2, 1]), kind="dense", alpha=1, c=col); a3.set_aspect("equal"); a3.set_xlim(-1.35, 1.35); a3.set_ylim(-1.35, 1.35)
    for a in (a1, a3):
        a.set_xticks([-1, 0, 1]); a.set_yticks([-1, 0, 1])
    a2.set_xticks(np.arange(np.ceil(LAT.min()), np.floor(LAT.max()) + 1))
    for a in (a1, a2, a3):
        a.tick_params(labelsize=12)
        for sp in a.spines.values():
            sp.set_visible(True); sp.set_color(C.axis)
    for x0, x1, lab in ((178, 246, "Encoder"), (398, 470, "Decoder")):
        xm = (x0 + x1) / 2
        fig.patches.append(mpl.patches.FancyArrowPatch((x0 / W, (base + ph / 2) / H), (x1 / W, (base + ph / 2) / H), transform=fig.transFigure, arrowstyle="-|>", mutation_scale=14, color=C.ink, lw=1.5, shrinkA=0, shrinkB=0))
        fig.text(xm / W, (base + ph / 2 + 7) / H, lab, ha="center", va="bottom", fontsize=14, color=C.ink)
    return fig


# --- scikit-learn anomaly comparison gallery example (+ the article's keras autoencoder column)
def _grid(ae_file=None):
    n_samples, frac = 300, 0.15
    n_out = int(frac * n_samples); n_in = n_samples - n_out
    algos = [
        ("Robust covariance", EllipticEnvelope(contamination=frac, random_state=42)),
        ("One-class SVM", svm.OneClassSVM(nu=frac, kernel="rbf", gamma=0.1)),
        ("One-class SVM (SGD)", make_pipeline(Nystroem(gamma=0.1, random_state=42, n_components=150), SGDOneClassSVM(nu=frac, shuffle=True, fit_intercept=True, random_state=42, tol=1e-6))),
        ("Isolation forest", IsolationForest(contamination=frac, random_state=42)),
        ("Local outlier factor", LocalOutlierFactor(n_neighbors=35, contamination=frac)),
    ]
    xx, yy = np.meshgrid(np.linspace(-7, 7, 70), np.linspace(-7, 7, 70))
    ae = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "cache", ae_file)) if ae_file else None
    names = [a[0] for a in algos] + (["Autoencoder"] if ae is not None else [])
    ncol = len(names)
    fig, axs = plt.subplots(5, ncol, figsize=(640 / 72, 640 * 5 / ncol / 72))
    X5 = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "cache", "outlier_ae_grid16.npz"))["X"]
    for i in range(5):
        X = X5[i].astype(float)
        for j, name in enumerate(names):
            ax = axs[i, j]
            if name == "Autoencoder":
                y_pred, Z = ae["pred"][i], ae["Z"][i]
                ax.contour(xx, yy, Z, levels=[0], colors=C.ink, linewidths=1.5)  # raw: decision-boundary line, no component for contour lines
            else:
                algo = dict(algos)[name]
                if name == "Local outlier factor":
                    y_pred = algo.fit_predict(X)
                else:
                    y_pred = algo.fit(X).predict(X)
                    Z = algo.predict(np.c_[xx.ravel(), yy.ravel()]).reshape(xx.shape)
                    ax.contour(xx, yy, Z, levels=[0], colors=C.ink, linewidths=1.5)  # raw: decision-boundary line, no component for contour lines
            m = y_pred == 1
            scatter(ax, [(None, (X[m, 0], X[m, 1]), C.hi), (None, (X[~m, 0], X[~m, 1]), C.c4)], kind="dense", alpha=1)
            ax.set_xlim(-7, 7); ax.set_ylim(-7, 7)
            ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
            for sp in ax.spines.values():
                sp.set_visible(True); sp.set_color(C.axis); sp.set_linewidth(1)
            if i == 0:
                ax.set_title({"Robust covariance": "Robust\ncovariance", "One-class SVM": "One-class\nSVM", "One-class SVM (SGD)": "One-class\nSVM (SGD)", "Isolation forest": "Isolation\nforest", "Local outlier factor": "Local outlier\nfactor", "Autoencoder": "Auto-\nencoder"}[name], fontsize=12, loc="center", pad=6, linespacing=1.15)
    fig.subplots_adjust(wspace=0.08, hspace=0.08)
    return fig


@figure("img/0-lHvX0zko0QjRjMom.webp",
        alt="Decision boundaries of five outlier detectors (robust covariance, one-class SVM, SGD one-class SVM, isolation forest, local outlier factor) on five toy datasets: inliers orange, outliers blue, the boundary as a black line.", origin="code",
        note="scikit-learn's plot_anomaly_comparison example, re-run; fit times are omitted.")
def anomaly_comparison():
    return _grid()


@figure("img/1-0f-BAMX09-QoKXezOrnEQA.webp",
        alt="Grid of decision boundaries for outlier detectors on five toy datasets; the autoencoder column (16 units per hidden layer) draws odd shapes: bands that cut across the data, or circles.", origin="code",
        note="Same grid plus the article's keras AutoencoderOutlierDetector (16 units per layer), trained with tensorflow-cpu. The original also repeats isolation forest and shows fit times; both omitted.")
def grid_ae16():
    return _grid("outlier_ae_grid16.npz")


@figure("img/1-nVdFZ-Chhyx9A9uMzv9EpQ.webp",
        alt="Same grid with the simpler autoencoder (2 units per hidden layer): its boundaries are now circles or a tilted band, still far from the shape of the data.", origin="code",
        note="Same grid with the 2-unit keras autoencoder, trained with tensorflow-cpu.")
def grid_ae2():
    return _grid("outlier_ae_grid2.npz")
