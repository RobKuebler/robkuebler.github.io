# Code for part 3 of "The Chronicles of Chronos" (Chronos-2). Self-contained: runs top to bottom in a fresh session.

# %% c2_data
import io
import urllib.request
import zipfile

import pandas as pd
import torch
from chronos import Chronos2Pipeline

chronos2 = Chronos2Pipeline.from_pretrained(
    "amazon/chronos-2", device_map="cpu", dtype=torch.float32
)
url = "https://archive.ics.uci.edu/static/public/275/bike+sharing+dataset.zip"
with zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(url).read())) as z:
    day = pd.read_csv(z.open("day.csv"), parse_dates=["dteday"])
day = day.rename(
    columns={"dteday": "timestamp", "cnt": "rentals", "weathersit": "weather"}
)

# two windows of 120 + 14 days, one ending on December 31, 2012, one a year earlier
columns = [
    "id",
    "timestamp",
    "rentals",
    "holiday",
    "workingday",
    "weather",
    "temp",
    "casual",
]
windows = [
    day[day["timestamp"].dt.year == y].tail(134).assign(id=str(y)) for y in [2012, 2011]
]
data = pd.concat(windows, ignore_index=True)[columns]
train = data.groupby("id", sort=False).head(120)  # August 20 to December 17
test = data.groupby("id", sort=False).tail(14)  # December 18 to 31
with pd.option_context("display.precision", 2):
    print(train.head())

# %% c2_predict
kwargs = {
    "prediction_length": 14,
    "id_column": "id",
    "timestamp_column": "timestamp",
    "target": "rentals",
}
future_df = test.drop(columns=["rentals", "casual"])  # only the known future
all_cov = chronos2.predict_df(train, future_df=future_df, **kwargs)
no_cov = chronos2.predict_df(train[["id", "timestamp", "rentals"]], **kwargs)

for name, pred in [("all covariates", all_cov), ("no covariates", no_cov)]:
    mae = abs(pred["predictions"].values - test["rentals"].values).mean()
    print(f"{name}: MAE = {mae:.0f}")

# %% c2_tensors
known = ["holiday", "workingday", "weather", "temp"]
bikes = train[train["id"] == "2012"]  # 120 days up to December 17, 2012
future = test[test["id"] == "2012"]  # the next 14 days

context = torch.tensor(bikes[["rentals", *known, "casual"]].values.T)  # (6, 120)
future_covariates = torch.full((6, 14), torch.nan)  # NaN: unknown
future_covariates[1:5] = torch.tensor(future[known].values.T)  # the known future
group_ids = torch.zeros(6, dtype=torch.long)  # one group: the six rows see each other

print(context.shape, future_covariates.shape)
print(future_covariates[:, :3])  # the first 3 days

# %% c2_shapes
model2 = chronos2.model
seen = []


def show_shapes(name):
    def hook(module, args, kwargs, output):
        x = args[0] if args else kwargs["inputs_embeds"]
        out = output if torch.is_tensor(output) else output[0]
        seen.append(f"{name}: {tuple(x.shape)} -> {tuple(out.shape)}")

    return hook


for name in ["input_patch_embedding", "encoder", "output_patch_embedding"]:
    getattr(model2, name).register_forward_hook(show_shapes(name), with_kwargs=True)
out = model2(
    context=context,
    future_covariates=future_covariates,
    group_ids=group_ids,
    num_output_patches=1,  # 1 x 16 >= 14 steps
)
print(*seen, sep="\n")
print(out.quantile_preds.shape)

# %% c2_loss
target = torch.full((6, 14), torch.nan)  # NaN: does not count in the loss
target[0] = torch.tensor(future["rentals"].values)  # only the rentals row counts
out = model2(
    context=context,
    future_covariates=future_covariates,
    group_ids=group_ids,
    num_output_patches=1,
    future_target=target,
)
print(out.loss)
