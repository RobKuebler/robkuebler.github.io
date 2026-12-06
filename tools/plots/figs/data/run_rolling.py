# Real run of the article's rolling-regression PyMC model (pymc 5.10.4, venv: tools/plots/.venv-pymc).
# 2 chains x 500 draws (1000 tune); stores compact summaries as rolling_post.npz.
import os, warnings
warnings.filterwarnings("ignore")
import numpy as np, pandas as pd, pymc as pm, arviz as az
H = os.path.dirname(os.path.abspath(__file__))
data = pd.read_csv(os.path.join(H, "..", "..", "data", "rolling_data.csv"), index_col="t")
with pm.Model() as rolling_linear_model:
    sigma_slope = pm.Exponential("sigma_slope", lam=1)
    sigma_intercept = pm.Exponential("sigma_intercept", lam=1)
    sigma = pm.Exponential("sigma", lam=1)
    slopes = pm.GaussianRandomWalk("slopes", sigma=sigma_slope, shape=len(data))
    intercepts = pm.GaussianRandomWalk("intercepts", sigma=sigma_intercept, shape=len(data))
    y = pm.Normal("y", slopes * data["x"].values + intercepts, sigma, observed=data["y"].values)
    trace = pm.sample(draws=500, tune=1000, chains=2, cores=2, random_seed=0, progressbar=False)
    ppc = pm.sample_posterior_predictive(trace, random_seed=0, progressbar=False)
post = trace.posterior
sl = post.slopes; ic = post.intercepts
yp = ppc.posterior_predictive["y"].values.reshape(-1, len(data))
np.savez_compressed(os.path.join(H, "rolling_post.npz"),
    slope_mean=sl.mean(dim=["chain", "draw"]).values, slope_std=sl.std(dim=["chain", "draw"]).values,
    int_mean=ic.mean(dim=["chain", "draw"]).values, int_std=ic.std(dim=["chain", "draw"]).values,
    ypp=yp[np.random.RandomState(0).choice(len(yp), 100, replace=False)].astype(np.float32))
print(az.summary(trace, var_names=["sigma_slope", "sigma_intercept", "sigma"]).to_string())
print(az.r2_score(data["y"].values, ppc.posterior_predictive["y"][0].values))
