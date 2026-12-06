"""Runs the article's real keras code (tools/plots/.venv-tf) and caches results in tools/plots/cache/outlier_ae.npz.
Usage: tools/plots/.venv-tf/bin/python tools/plots/tf_outlier_ae.py"""
import os, sys, time
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import numpy as np
import tensorflow as tf
from sklearn.datasets import make_blobs, make_moons

SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 1234
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache"); os.makedirs(OUT, exist_ok=True)

tf.random.set_seed(SEED)
t = tf.expand_dims(tf.linspace(0., 2*3.14, 1000), -1)
noise = tf.random.normal((1000, 2), stddev=0.05)
points = tf.concat([tf.cos(t), tf.sin(t)], axis=1) + noise
points_with_outliers = tf.concat([points, tf.constant([[0., 0.], [2., 2.]])], axis=0)
shuffled_points = tf.random.shuffle(points)

def build(units):
    enc = tf.keras.Sequential([tf.keras.layers.Dense(units, activation="relu") for _ in range(3)] + [tf.keras.layers.Dense(1)])
    dec = tf.keras.Sequential([tf.keras.layers.Dense(units, activation="relu") for _ in range(3)] + [tf.keras.layers.Dense(2)])
    return enc, dec, tf.keras.Sequential([enc, dec])

encoder, decoder, autoencoder = build(16)
autoencoder.compile(loss="mse")
h = autoencoder.fit(x=shuffled_points, y=shuffled_points, validation_split=0.2, epochs=500, verbose=0)
print("final loss", h.history["loss"][-1], h.history["val_loss"][-1])
rec = autoencoder(points_with_outliers).numpy()
lat = encoder(points).numpy()
err = ((rec - points_with_outliers.numpy()) ** 2).sum(1)
print("errors normal mean", err[:-2].mean(), "outliers", err[-2:])
np.savez(os.path.join(OUT, "outlier_ae_circle.npz"), points=points.numpy(), pwo=points_with_outliers.numpy(), rec=rec, lat=lat, t=t.numpy()[:, 0], err=err)

# --- grid column: AutoencoderOutlierDetector from the article
class AEDetector:
    def __init__(self, units, contamination):
        self.units, self.contamination = units, contamination
    def fit(self, X):
        tf.keras.utils.set_random_seed(SEED)
        _, _, m = build(self.units)
        self.m = m
        m.compile(loss="mse")
        m.fit(x=X, y=X, epochs=1000, verbose=0, validation_split=0.2, callbacks=[tf.keras.callbacks.EarlyStopping(patience=10)])
        e = self.errors(X)
        self.thr = np.quantile(e, 1 - self.contamination)
        return self
    def errors(self, X):
        return ((self.m(X).numpy() - X) ** 2).sum(1)
    def predict(self, X):
        return 2 * (self.errors(X) < self.thr) - 1

n_samples, frac = 300, 0.15
n_out = int(frac * n_samples); n_in = n_samples - n_out
blobs = dict(n_samples=n_in, n_features=2)
datasets = [
    make_blobs(centers=[[0, 0], [0, 0]], cluster_std=0.5, **blobs, random_state=0)[0],
    make_blobs(centers=[[2, 2], [-2, -2]], cluster_std=[0.5, 0.5], **blobs, random_state=1)[0],
    make_blobs(centers=[[2, 2], [-2, -2]], cluster_std=[1.5, 0.3], **blobs, random_state=2)[0],
    4.0 * (make_moons(n_samples=n_in, noise=0.05, random_state=0)[0] - np.array([0.5, 0.25])),
    14.0 * (np.random.RandomState(42).rand(n_in, 2) - 0.5),
]
xx, yy = np.meshgrid(np.linspace(-7, 7, 70), np.linspace(-7, 7, 70))
rng = np.random.RandomState(42)
for units in (16, 2):
    res = {}
    for i, X in enumerate(datasets):
        X = np.concatenate([X, rng.uniform(low=-6, high=6, size=(n_out, 2))], axis=0).astype("float32") if units == 16 else XS[i]
        if units == 16:
            res.setdefault("X", []).append(X)
        t0 = time.time()
        d = AEDetector(units, frac).fit(X)
        res.setdefault("pred", []).append(d.predict(X))
        res.setdefault("Z", []).append(d.predict(np.c_[xx.ravel(), yy.ravel()].astype("float32")).reshape(xx.shape))
        print(units, i, round(time.time() - t0, 1), "s", (res["pred"][-1] == 1).sum())
    if units == 16:
        XS = res["X"]
    np.savez(os.path.join(OUT, f"outlier_ae_grid{units}.npz"), X=np.array(XS), pred=np.array(res["pred"]), Z=np.array(res["Z"]))
