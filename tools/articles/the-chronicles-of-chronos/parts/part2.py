# Code for part 2 of "The Chronicles of Chronos" (Chronos-Bolt). Self-contained: runs top to bottom in a fresh session.

# %% bolt_load
import pandas as pd
import torch
from chronos import BaseChronosPipeline

url = "https://autogluon.s3.us-west-2.amazonaws.com/datasets/timeseries/misc/AirPassengers.csv"
df = pd.read_csv(url)
y = torch.tensor(df["#Passengers"].values, dtype=torch.float32)

bolt = BaseChronosPipeline.from_pretrained(
    "amazon/chronos-bolt-small", device_map="cpu", dtype=torch.float32
)
print(bolt.model.chronos_config)

# %% bolt_shapes
model = bolt.model
x = y[None]  # (batch, time)

scaled, (loc, scale) = model.instance_norm(x)  # (x - mean) / std
patches = model.patch(scaled)
patch_mask = model.patch(torch.ones_like(x))
features = torch.cat([patches, patch_mask], dim=-1)
embeds = model.input_patch_embedding(features)
print(loc, scale)
print(patches.shape, features.shape, embeds.shape)

# %% bolt_encode
hidden, _, input_embeds, att_mask = model.encode(x)  # adds the [REG] token
decoded = model.decode(input_embeds, att_mask, hidden)
head = model.output_patch_embedding(decoded)
print(hidden.shape, decoded.shape, head.shape)

# %% bolt_predict
quantiles = bolt.predict(y, prediction_length=24)
print(quantiles.shape)
print(quantiles[0, :, 0].round())  # 9 quantiles for January 1961

# %% bolt_loss
context, future = y[None, :80], y[None, 80:144]
out = model(context=context, target=future)
print(out.loss)

# %% bolt_loss_manual
loc_scale = model.instance_norm(context)[1]  # mean and std of the context
y_true = model.instance_norm(future, loc_scale)[0][:, None]  # (1, 1, 64)
pred = model.instance_norm(out.quantile_preds.view(1, -1), loc_scale)[0].view(1, 9, 64)
tau = model.quantiles.view(1, 9, 1)

pinball = 2 * ((y_true - pred) * ((y_true <= pred).float() - tau)).abs()  # (1, 9, 64)
print(pinball.mean(dim=1).sum(dim=-1).mean())  # mean over quantiles, sum over steps

# %% bolt_long
q1 = bolt.predict(y, prediction_length=64)[0]  # (9, 64): the 9 quantile paths of pass 1
contexts = torch.cat([y.repeat(9, 1), q1], dim=-1)  # (9, 208): one context per path
q2 = bolt.predict(contexts, prediction_length=64)  # (9, 9, 64): 9 quantiles per context
paths = q2.reshape(81, 64)  # 81 paths for steps 65 to 128
levels = torch.tensor(bolt.quantiles)
combined = torch.quantile(paths, levels, dim=0)  # (9, 64): 9 quantiles per step

full = bolt.predict(y, prediction_length=128)[0]  # what Bolt does internally
print(torch.allclose(full[:, 64:], combined))
print(combined[:, 0].round())  # the 9 quantiles of the 81 values for step 65
print(q2[4, :, 0].round())  # only the median path appended
