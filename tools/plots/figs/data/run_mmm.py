# Real run of the article code with pymc-marketing 0.1.0 / pymc 5.10.4 (venv: tools/plots/.venv-pymc).
# Fits the model with 2 chains x 1000 draws and stores the fitted model object as mmm_obj.pkl.
import os, warnings, pickle
warnings.filterwarnings("ignore")
import numpy as np, pandas as pd, arviz as az
from pymc_marketing.mmm import DelayedSaturatedMMM
H = os.path.dirname(os.path.abspath(__file__))
data = pd.read_csv(os.path.join(H, "..", "..", "data", "mmm.csv"), parse_dates=["Date"])
mmm = DelayedSaturatedMMM(data=data, target_column="Sales", date_column="Date", channel_columns=["TV", "Radio", "Banners"])
mmm.fit(draws=1000, tune=1000, chains=2, cores=2, random_seed=0, progressbar=False)
mmm.fit_result.to_netcdf(os.path.join(H, "mmm_fit.nc"))
try:
    pickle.dump(mmm, open(os.path.join(H, "mmm_obj.pkl"), "wb"))
except Exception as e:
    print("pickle fail", repr(e)[:200])
