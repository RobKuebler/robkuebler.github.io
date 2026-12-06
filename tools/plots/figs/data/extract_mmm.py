# Builds the arrays the figures need from mmm_fit.nc (fit by run_mmm.py); article-style pymc-marketing calls.
import os, warnings
warnings.filterwarnings("ignore")
import numpy as np, pandas as pd, arviz as az, pymc as pm
from pymc_marketing.mmm import DelayedSaturatedMMM
H = os.path.dirname(os.path.abspath(__file__))
data = pd.read_csv(os.path.join(H, "..", "..", "data", "mmm.csv"), parse_dates=["Date"])
mmm = DelayedSaturatedMMM(data=data, target_column="Sales", date_column="Date", channel_columns=["TV", "Radio", "Banners"])
mmm._fit_result = az.from_netcdf(os.path.join(H, "mmm_fit.nc"))
with mmm.model:
    mmm._posterior_predictive = pm.sample_posterior_predictive(mmm._fit_result, random_seed=0, progressbar=False)
post = mmm.fit_result
flat = lambda v: az.extract(post, var_names=[v]).values  # (..., sample)
alpha, lam, beta = (flat(v).T for v in ["alpha", "lam", "beta_channel"])
print(az.summary(post, var_names=["intercept", "beta_channel", "alpha", "lam", "sigma"]).to_string())
share = mmm._get_channel_contributions_share_samples()
share = az.extract(share.to_dataset(name="s"), var_names=["s"], combined=False).values if False else share.stack(s=("chain", "draw")).transpose("s", "channel").values
cc = mmm.compute_channel_contribution_original_scale().mean(["chain", "draw"]).transpose("date", "channel").values  # orig scale
sc = mmm.get_target_transformer()
pp = mmm.posterior_predictive["posterior_predictive"]
h94 = sc.inverse_transform(az.hdi(pp, hdi_prob=0.94)["likelihood"].values)
h50 = sc.inverse_transform(az.hdi(pp, hdi_prob=0.50)["likelihood"].values)
ccs = az.extract(post, var_names=["channel_contributions"], combined=False).sum("channel")
ch_mean = ccs.mean(["chain", "draw"]).values
ch_hdi = az.hdi(ccs, hdi_prob=0.94).channel_contributions.values
ic = az.extract(post, var_names=["intercept"], combined=False)
ic_hdi = az.hdi(ic).intercept.values
y_scaled = mmm.preprocessed_data[mmm.target_column].values
ic_orig = float(sc.inverse_transform(np.array([[ic.mean().item()]]))[0, 0])
print(cc.shape, h94.shape, share.shape, ch_mean.shape, ch_hdi.shape, ic_hdi, ic_orig)
np.savez_compressed(os.path.join(H, "mmm_post.npz"), alpha=alpha, lam=lam, beta=beta, share=share, contrib=cc, h94=h94, h50=h50,
    ch_mean=ch_mean, ch_hdi=ch_hdi, ic_mean=ic.mean().item(), ic_hdi=ic_hdi, y_scaled=y_scaled, ic_orig=ic_orig)
