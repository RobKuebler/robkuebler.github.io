# Code for "Reconciliation via Least Squares".
# Every cell's code and output goes into the article verbatim (run_cells.py).
# %% data
import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
dates = pd.date_range("2026-04-06", periods=168, freq="D")  # 24 weeks

# base level and weekday profile (Mon, ..., Sun) of each station
stations = {
    ("old_town", "cathedral"): (80, [0.8, 0.8, 0.8, 0.9, 1.0, 1.4, 1.4]),
    ("old_town", "market_square"): (120, [1.0, 1.0, 1.0, 1.0, 1.1, 1.3, 1.2]),
    ("riverside", "harbor"): (150, [0.9, 0.9, 0.9, 0.9, 1.0, 1.25, 1.3]),
    ("riverside", "park"): (90, [0.8, 0.8, 0.8, 0.8, 1.0, 1.5, 1.6]),
    ("riverside", "university"): (200, [1.2, 1.2, 1.2, 1.2, 1.1, 0.5, 0.4]),
}

# the weather hits the whole city at once
weather = np.zeros(len(dates))
for t in range(1, len(dates)):
    weather[t] = 0.7 * weather[t - 1] + rng.normal(0, 0.08)

frames = []
for (region, station), (level, weekday_profile) in stations.items():
    mean = level * np.array(weekday_profile)[dates.dayofweek] * (1 + weather)
    rentals = rng.poisson(mean * rng.gamma(20, 1 / 20, len(dates)))
    frames.append(pd.DataFrame({
        "region": region,
        "station": station,
        "date": dates,
        "rentals": rentals.astype(float),
    }))

df = pd.concat(frames).set_index(["region", "station", "date"])
print(df.head())

# %% aggregate
from sktime.transformations.hierarchical.aggregate import Aggregator

y = Aggregator().fit_transform(df)  # adds the district and city totals
print(y.index.droplevel("date").unique().tolist())

# %% raw
import warnings
from sktime.forecasting.exp_smoothing import ExponentialSmoothing

warnings.filterwarnings("ignore")

forecaster = ExponentialSmoothing(seasonal="add", sp=7)  # weekly season
y_pred_raw = forecaster.clone().fit(y).predict(fh=range(1, 8))  # 7 days
print(y_pred_raw.unstack("date").iloc[:, :3].round(1))

# %% intro
import numpy as np
import pandas as pd

# raw forecasts for tomorrow, one independent model per series
y_raw = np.array([
    619.1,  # city total
    189.0,  # Old Town
    438.4,  # Riverside
    65.1,   # Cathedral
    113.2,  # Market Square
    132.6,  # Harbor
    70.4,   # Park
    238.0,  # University
])

print("Old Town:  ", y_raw[1], "vs.", round(y_raw[3] + y_raw[4], 1))
print("Riverside: ", y_raw[2], "vs.", round(y_raw[5] + y_raw[6] + y_raw[7], 1))
print("City total:", y_raw[0], "vs.", round(y_raw[1] + y_raw[2], 1))

# %% mini
S_mini = np.array([
    [1, 1],  # total = A + B
    [1, 0],  # A
    [0, 1],  # B
])
y_raw_mini = np.array([100.0, 45.0, 50.0])  # total, A, B

w = np.linalg.inv(S_mini.T @ S_mini) @ S_mini.T @ y_raw_mini  # best w
print("w =", w.round(2))
print("reconciled:", (S_mini @ w).round(2))
print("changes:   ", (S_mini @ w - y_raw_mini).round(2))

# %% S
S = np.array([
    [1, 1, 1, 1, 1],  # city total
    [1, 1, 0, 0, 0],  # Old Town = Cathedral + Market Square
    [0, 0, 1, 1, 1],  # Riverside = Harbor + Park + University
    [1, 0, 0, 0, 0],  # Cathedral
    [0, 1, 0, 0, 0],  # Market Square
    [0, 0, 1, 0, 0],  # Harbor
    [0, 0, 0, 1, 0],  # Park
    [0, 0, 0, 0, 1],  # University
])
names = ["total", "old_town", "riverside",
         "cathedral", "market_square", "harbor", "park", "university"]

# %% bu
M_bu = np.hstack([np.zeros((5, 3)), np.eye(5)])  # pick the 5 stations
y_bu = S @ M_bu @ y_raw
print(pd.DataFrame({"raw": y_raw, "bottom-up": y_bu}, index=names).round(1))

# %% ols
M_ols = np.linalg.inv(S.T @ S) @ S.T
y_ols = S @ M_ols @ y_raw

print(pd.DataFrame(
    {"raw": y_raw, "ols": y_ols, "change": y_ols - y_raw}, index=names
).round(1))

# %% lstsq
w, *_ = np.linalg.lstsq(S, y_raw, rcond=None)  # min ||y_raw - S w||^2
print(np.allclose(S @ w, y_ols))

# %% weighted
def reconcile(y_raw: np.ndarray, S: np.ndarray, weights: np.ndarray):
    W = np.diag(weights)
    M = np.linalg.inv(S.T @ W @ S) @ S.T @ W
    return S @ M @ y_raw

soft_top_down = np.array([100, 1, 1, 1, 1, 1, 1, 1])  # protect the total
soft_bottom_up = np.array([1, 1, 1, 100, 100, 100, 100, 100])  # stations

y_soft_td = reconcile(y_raw, S, soft_top_down)
y_soft_bu = reconcile(y_raw, S, soft_bottom_up)

print(pd.DataFrame({
    "raw": y_raw,
    "ols": y_ols - y_raw,
    "soft top-down": y_soft_td - y_raw,
    "soft bottom-up": y_soft_bu - y_raw,
    "bottom-up": y_bu - y_raw,
}, index=names).round(2))

# %% sk_ols
from sktime.forecasting.reconcile import ReconcilerForecaster

reconciler = ReconcilerForecaster(forecaster.clone(), method="ols")
y_pred_ols = reconciler.fit(y).predict(fh=range(1, 8))
print(y_pred_ols.unstack("date").iloc[:, :3].round(1))

# %% sk_check
# sktime sorts the series alphabetically, bring them into the order of S
order = [
    ("__total", "__total"), ("old_town", "__total"), ("riverside", "__total"),
    ("old_town", "cathedral"), ("old_town", "market_square"),
    ("riverside", "harbor"), ("riverside", "park"), ("riverside", "university"),
]
raw_matrix = y_pred_raw.unstack("date").loc[order].to_numpy()  # 8 x 7 days
sktime_ols = y_pred_ols.unstack("date").loc[order].to_numpy()

numpy_ols = S @ M_ols @ raw_matrix  # reconcile all 7 days at once
print(np.allclose(numpy_ols, sktime_ols))

# %% sk_weights
from sktime.transformations.hierarchical.reconcile import OptimalReconciler

series = pd.MultiIndex.from_tuples(order)
weights = pd.Series(soft_top_down, index=series)
sigma = pd.DataFrame(np.diag(1 / weights), index=series, columns=series)

pipeline = OptimalReconciler(error_covariance_matrix=sigma) * forecaster.clone()
y_pred_soft_td = pipeline.fit(y).predict(fh=range(1, 8))
print(y_pred_soft_td.unstack("date").iloc[:, :3].round(1))

# %% sk_weights_check
numpy_soft_td = np.column_stack(
    [reconcile(day, S, soft_top_down) for day in raw_matrix.T]
)
sktime_soft_td = y_pred_soft_td.unstack("date").loc[order].to_numpy()
print(np.allclose(numpy_soft_td, sktime_soft_td))

# %% sim
def simulate(error_std: np.ndarray, n_runs: int = 10_000, seed: int = 42):
    """True values and raw forecasts for n_runs days, raw = truth + noise."""
    rng = np.random.default_rng(seed)
    bottom_truth = rng.normal([80, 120, 150, 90, 200], 15, size=(n_runs, 5))
    y_true = bottom_truth @ S.T  # coherent by construction
    y_raw = y_true + rng.normal(0, error_std, size=(n_runs, 8))
    return y_true, y_raw

def rmse(y_true: np.ndarray, y_hat: np.ndarray) -> np.ndarray:
    return np.sqrt(((y_true - y_hat) ** 2).mean(axis=0))

def compare(y_true: np.ndarray, y_raw: np.ndarray, **methods: np.ndarray):
    """RMSE per series: raw, bottom-up, and one column per set of weights."""
    result = {
        "raw": rmse(y_true, y_raw),
        "bottom-up": rmse(y_true, y_raw @ (S @ M_bu).T),
    }
    for name, weights in methods.items():
        y_rec = np.array([reconcile(row, S, weights) for row in y_raw])
        result[name] = rmse(y_true, y_rec)
    return pd.DataFrame(result, index=names).round(2)

# %% sim1
error_std = np.full(8, 10.0)  # all models are equally good
y_true, y_raw_sim = simulate(error_std)
result = compare(y_true, y_raw_sim, ols=np.ones(8))
print(result)
wins = (result["ols"] < result["bottom-up"]).sum()
print("OLS beats bottom-up on", wins, "of 8 series")

# %% sim2
error_std = np.array([40, 30, 30, 5, 5, 5, 5, 5.0])  # bad totals, good stations
y_true, y_raw_sim = simulate(error_std)
result = compare(y_true, y_raw_sim, ols=np.ones(8))
print(result)
wins = (result["ols"] < result["bottom-up"]).sum()
print("OLS beats bottom-up on", wins, "of 8 series")

# %% sim2_weights
# estimate the error variances on a backtest of 50 days, weight = 1 / variance
y_true_bt, y_raw_bt = simulate(error_std, n_runs=50, seed=7)
estimated_weights = 1 / (y_raw_bt - y_true_bt).var(axis=0)
print("weights:", (estimated_weights / estimated_weights[0]).round(1))

result = compare(y_true, y_raw_sim, ols=np.ones(8), wls=estimated_weights)
print(result)

# %% sim_steer
error_std = np.full(8, 10.0)
y_true, y_raw_sim = simulate(error_std)
result = compare(y_true, y_raw_sim, ols=np.ones(8), soft_top_down=soft_top_down)
print(result)

y_steered = np.array([reconcile(row, S, soft_top_down) for row in y_raw_sim])
y_plain = np.array([reconcile(row, S, np.ones(8)) for row in y_raw_sim])
change_plain = np.abs(y_plain[:, 0] - y_raw_sim[:, 0]).mean()
change_steered = np.abs(y_steered[:, 0] - y_raw_sim[:, 0]).mean()
print("mean change of the city total, ols:          ", change_plain.round(2))
print("mean change of the city total, soft top-down:", change_steered.round(2))
