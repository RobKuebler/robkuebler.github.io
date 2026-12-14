# Code for "The Chronicles of Chronos".
# Every cell's code and output goes into the article verbatim (run_cells.py). Cells starting with _ are hidden.
# %% data
import pandas as pd
import torch

url = "https://autogluon.s3.us-west-2.amazonaws.com/datasets/timeseries/misc/AirPassengers.csv"
df = pd.read_csv(url)
y = torch.tensor(df["#Passengers"].values, dtype=torch.float32)

print(df.tail(3))
print(y.shape)

# %% _family
family = pd.DataFrame(
    [
        ["Chronos", "Mar 2024", "T5 encoder-decoder", "8M to 710M"],
        ["Chronos-Bolt", "Nov 2024", "T5 encoder-decoder", "9M to 205M"],
        ["Chronos-2", "Oct 2025", "encoder only", "28M and 120M"],
        ["Chronos-3", "Dec 2026", "encoder only", "25M to 1.5B"],
    ],
    columns=["model", "released", "architecture", "parameters"],
).set_index("model")
print(family)

# %% c1_load
from chronos import BaseChronosPipeline

chronos = BaseChronosPipeline.from_pretrained(
    "amazon/chronos-t5-small", device_map="cpu", dtype=torch.float32
)
config = chronos.model.config
print(config.n_tokens, config.context_length, config.prediction_length)

# %% c1_tokens
tokenizer = chronos.tokenizer
token_ids, attention_mask, scale = tokenizer.context_input_transform(y[None])

print(scale)  # the mean absolute value of the context
print(token_ids.shape)
print(token_ids[0, :6])
print(token_ids[0, -3:])  # ..., EOS

# %% c1_mask
from chronos.utils import left_pad_and_stack_1D

print(attention_mask.all())  # nothing is missing in AirPassengers

a = y[:6].clone()
a[2] = float("nan")  # a missing month
b = y[12:16]  # a shorter series
batch = left_pad_and_stack_1D([a, b])  # pads b on the left with NaN
gap_ids, gap_mask, _ = tokenizer.context_input_transform(batch)
print(gap_ids)
print(gap_mask)

# %% c1_bins
centers = torch.linspace(-15, 15, 4093)
edges = (centers[1:] + centers[:-1]) / 2
my_ids = torch.bucketize(y / scale, edges) + 3  # first bin gets id 3

print(torch.equal(my_ids, token_ids[0, :-1]))
print(torch.bucketize(torch.tensor(0.0), edges) + 3)  # the token of a scaled 0
print(centers[1] - centers[0])  # bin width in scaled units

# %% c1_roundtrip
decoded = centers[my_ids - 3] * scale
print((centers[1] - centers[0]) / 2 * scale)  # worst case: half a bin, in passengers
print((decoded - y).abs().max())  # what we actually get

# %% c1_encode
embeddings, _ = chronos.embed(y)
print(embeddings.shape)

# %% c1_next
t5 = chronos.model.model
start = torch.tensor([[0]])  # T5 starts decoding with the PAD token
logits = t5(
    input_ids=token_ids, attention_mask=attention_mask, decoder_input_ids=start
).logits
probs = logits[0, -1].softmax(dim=-1)
print(logits.shape)

top = probs.topk(5)
for p, token in zip(top.values, top.indices):
    value = float(centers[token - 3] * scale)
    print(f"token {int(token)}: {value:.1f} passengers, p = {float(p):.3f}")

# %% c1_interval
order = probs.argsort(descending=True)  # most probable tokens first
mass = probs[order].cumsum(dim=0)
keep = order[: int((mass < 0.8).sum()) + 1]  # until they cover 80%
print(len(keep), float(probs[keep].sum()))

values = centers[keep - 3] * scale
print(f"{float(values.min()):.1f} to {float(values.max()):.1f} passengers")
print(keep.sort().values)

# %% _c1_dist
lo_tok, hi_tok = 2235, 2295  # window around the forecast, for the figure
c1_dist = {
    "tokens": list(range(lo_tok, hi_tok)),
    "values": (centers[lo_tok - 3 : hi_tok - 3] * scale).tolist(),
    "probs": probs[lo_tok:hi_tok].tolist(),
    "keep": keep.tolist(),
    "outside": float(1 - probs[lo_tok:hi_tok].sum()),
}

# %% c1_loss
context, future = y[:80], y[80:144]  # 64 = prediction_length during training
ids, mask, s = tokenizer.context_input_transform(context[None])
labels, labels_mask = tokenizer.label_input_transform(future[None], s)
labels[labels_mask == 0] = -100  # ignored by the loss

out = t5(input_ids=ids, attention_mask=mask, labels=labels)
print(labels.shape, out.logits.shape)
print(out.loss)

# %% c1_loss_manual
log_probs = out.logits[0].log_softmax(dim=-1)
print(-log_probs[torch.arange(65), labels[0]].mean())

# %% c1_predict
torch.manual_seed(0)
samples = chronos.predict(y, prediction_length=24)
print(samples.shape)

low, median, high = samples[0].quantile(torch.tensor([0.1, 0.5, 0.9]), dim=0)
print(median[:6].round())

# %% kernelsynth
import functools
import numpy as np
from sklearn.gaussian_process.kernels import (
    RBF,
    ConstantKernel,
    DotProduct,
    ExpSineSquared,
    RationalQuadratic,
    WhiteKernel,
)

LENGTH = 1024
KERNEL_BANK = [
    *[
        ExpSineSquared(periodicity=p / LENGTH)
        for p in [24, 48, 96, 168, 7, 30, 365, 12, 52]
    ],
    *[DotProduct(sigma_0=s) for s in [0.0, 1.0, 10.0]],
    *[RBF(length_scale=l) for l in [0.1, 1.0, 10.0]],
    *[RationalQuadratic(alpha=a) for a in [0.1, 1.0, 10.0]],
    *[WhiteKernel(noise_level=n) for n in [0.1, 1.0]],
    ConstantKernel(),
]


def kernel_synth(rng, max_kernels=5):
    n = rng.integers(1, max_kernels + 1)
    picked = rng.choice(KERNEL_BANK, n, replace=True)
    combine = lambda a, b: a + b if rng.random() < 0.5 else a * b
    kernel = functools.reduce(combine, picked)
    x = np.linspace(0, 1, LENGTH)[:, None]
    series = rng.multivariate_normal(np.zeros(LENGTH), kernel(x), method="eigh")
    return kernel, series


rng = np.random.default_rng(3)
kernel, series = kernel_synth(rng)
print(kernel)
print(series.shape)

# %% _kernelsynth_more
rng_more = np.random.default_rng(11)
synth_examples = [kernel_synth(rng_more) for _ in range(3)]
for k, _ in synth_examples:
    print(k)


# %% tsmixup
def ts_mixup(pool, rng, k_max=3, alpha=1.5, min_len=128, max_len=2048):
    k = rng.integers(1, k_max + 1)
    picked = [pool[i] for i in rng.integers(len(pool), size=k)]
    # the paper draws the length first, here it must also fit the shortest series
    length = rng.integers(min_len, min(max_len, *map(len, picked)) + 1)
    weights = rng.dirichlet([alpha] * k)
    mixed = np.zeros(length)
    for w, x in zip(weights, picked):
        start = rng.integers(0, len(x) - length + 1)
        x = x[start : start + length]
        mixed += w * x / np.abs(x).mean()  # mean scaling, so all series count the same
    return weights, mixed


pool = [series, *[s for _, s in synth_examples]]
weights, mixed = ts_mixup(pool, np.random.default_rng(1))
print(weights.round(2), mixed.shape)

# %% bolt_load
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

# %% _bolt_fan
bolt_q64 = bolt.predict(y, prediction_length=64)[0]  # (9, 64): all outputs of one pass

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

# %% c2_data
import io
import urllib.request
import zipfile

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


# %% _groups
bike_series = ["rentals", *known, "casual"]
lines = []
for group_id, window_id in enumerate(["2012", "2011"]):
    values = train[train["id"] == window_id][bike_series].values.T.round(2)
    for name, v in zip(bike_series, values):  # one row = one entire time series
        lines.append(
            [window_id, name, *[f"{x:g}" for x in v[:3]], "…", f"{v[-1]:g}", group_id]
        )
batch = pd.DataFrame(
    lines,
    columns=["window", "series", "day 1", "day 2", "day 3", "…", "day 120", "group id"],
).rename_axis("row")
print(batch)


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

# %% c3_sizes
from transformers import AutoConfig

rows = []
for size in ["tiny", "mini", "small", "base", "large"]:
    c = AutoConfig.from_pretrained(f"amazon/chronos-3-{size}")
    rows.append([size, c.d_model, c.num_layers, c.num_heads, c.d_ff])
print(
    pd.DataFrame(
        rows, columns=["size", "d_model", "layers", "heads", "d_ff"]
    ).set_index("size")
)

# %% c3_load
from chronos import Chronos3Pipeline

chronos3 = Chronos3Pipeline.from_pretrained(
    "amazon/chronos-3-mini", device_map="cpu", dtype=torch.float32
)
levels = chronos3.quantiles
print(len(levels), levels[:4], levels[-4:])

# %% c3_monotone
model3 = chronos3.model
raw = torch.randn(1, 103, 16)  # any head output at all
q = model3._monotone_quantiles(raw)
print((q.diff(dim=1) >= 0).all())

# %% c3_aggregate
# the bike data from the Chronos-2 section: the 14 days before Christmas 2012
two_weeks = day[day["timestamp"] <= "2012-12-17"].tail(134)
past, ahead = two_weeks.head(120), two_weeks.tail(14)  # Aug 6 to Dec 3, Dec 4 to 17
as_tensor = lambda s: torch.tensor(s.values, dtype=torch.float32)
bike_input = {  # Chronos-3 takes the same inputs as Chronos-2
    "target": as_tensor(past["rentals"]),
    "past_covariates": {c: as_tensor(past[c]) for c in [*known, "casual"]},
    "future_covariates": {c: as_tensor(ahead[c]) for c in known},
}
# with aggregation, the pipeline skips its inference tricks, so we skip them here too
per_step = chronos3.predict(
    [bike_input],
    prediction_length=14,
    symmetric_averaging=False,
    context_upsampling=False,
)[0]  # (1, 103, 14)
# the quantiles of the sum of the 14 days, shape (1, 103, 1)
total = chronos3.predict([bike_input], prediction_length=14, aggregation="sum")[0]
i10, i50, i90 = levels.index(0.1), levels.index(0.5), levels.index(0.9)

print(per_step.shape, total.shape)
print("sum of the medians:     ", per_step[0, i50].sum().round())
print("median of the sum:      ", total[0, i50, 0].round())
print(
    "sum of the 10% and 90%: ",
    per_step[0, i10].sum().round(),
    per_step[0, i90].sum().round(),
)
print("10% and 90% of the sum: ", total[0, i10, 0].round(), total[0, i90, 0].round())
print("actual sum:             ", ahead["rentals"].sum())


# %% c3_text_data
url = "https://autogluon.s3.amazonaws.com/chronos-3/examples/failover"
context_df = pd.read_parquet(f"{url}/context.parquet")
test_df = pd.read_parquet(f"{url}/test.parquet")
horizon = len(test_df)  # 576 steps of 5 minutes = 48 hours
print(context_df.tail(3))
print(context_df.shape, horizon)

# %% c3_statement
from chronos.chronos3.text import ForecastTexts, ItemTranslation, Statement

statement = Statement(
    "a temporary negative level shift, occurring at 1152 steps before the forecast "
    "window, returning to the previous baseline 144 steps into the forecast window, "
    "coming back steadily over 36 steps, with a height about 0.37 of the context range.",
    type="level_shift",
    episodes=((-1152, 179),),  # from step -1152 until the traffic is back
)
texts = ForecastTexts(
    freq="5min",
    prediction_length=horizon,
    text_version=1,
    items={
        "failover": ItemTranslation(
            cutoff=context_df["timestamp"].max(), statements=(statement,)
        )
    },
)

# %% c3_text_compare
with_text = chronos3.predict_df(context_df, text=texts, prediction_length=horizon)
without_text = chronos3.predict_df(context_df, prediction_length=horizon)

for name, pred in [("with text", with_text), ("without text", without_text)]:
    mae = (pred["predictions"].values - test_df["target"].values).__abs__().mean()
    print(f"{name}: MAE = {mae:.1f}")

# %% _features
yes, no = "yes", "no"
features = pd.DataFrame(
    {
        "Chronos": [
            "one value",
            "mean",
            "512",
            "1",
            "20 samples",
            "cross-entropy",
            no,
            no,
            no,
            no,
            no,
        ],
        "Chronos-Bolt": [
            "patch of 16",
            "standardize",
            "2,048",
            "64",
            "9 quantiles",
            "quantile loss",
            no,
            no,
            no,
            no,
            no,
        ],
        "Chronos-2": [
            "patch of 16",
            "+ arcsinh",
            "8,192",
            "1,024",
            "21 quantiles",
            "quantile loss",
            yes,
            yes,
            yes,
            no,
            no,
        ],
        "Chronos-3": [
            "patch of 16",
            "+ arcsinh",
            "32,768",
            "1,024",
            "103 quantiles",
            "quantile loss",
            yes,
            yes,
            yes,
            yes,
            yes,
        ],
    },
    index=[
        "one token is",
        "scaling",
        "max context",
        "steps per pass",
        "output",
        "training loss",
        "multivariate",
        "covariates",
        "cross-learning",
        "sum, max, min",
        "text steering",
    ],
)
print(features)

# %% _attention
attn_in = []  # the 48 numbers of every token: time encoding, values, mask
hook = model2.input_patch_embedding.register_forward_hook(
    lambda module, args, output: attn_in.append(args[0])
)
two = [train[train["id"] == s] for s in ["2012", "2011"]]
two_future = [test[test["id"] == s] for s in ["2012", "2011"]]
ctx2 = torch.cat([torch.tensor(s[bike_series].values.T) for s in two]).float()
fut2 = torch.full((12, 14), torch.nan)
fut2[1:5] = torch.tensor(two_future[0][known].values.T)
fut2[7:11] = torch.tensor(two_future[1][known].values.T)
with torch.no_grad():
    attn_out = model2(
        context=ctx2,
        future_covariates=fut2,
        group_ids=torch.tensor([0] * 6 + [1] * 6),
        num_output_patches=1,
        output_attentions=True,
    )
hook.remove()
time_w = attn_out.enc_time_self_attn_weights[0].mean(1)  # layer 1, mean over heads
group_w = attn_out.enc_group_self_attn_weights[0].mean(1)
attention = {
    "tokens_ctx": attn_in[-2][:6].tolist(),  # (6, 8, 48), window 2012
    "tokens_fut": attn_in[-1][:6].tolist(),  # (6, 1, 48)
    "time": time_w[0, 9].tolist(),  # query: rentals of 2012, future patch (token 9)
    "group": group_w[9, 0].tolist(),  # same query, over the 12 rows
}


# %% _figdata
import json
import pathlib

for pred in [all_cov, no_cov]:  # the MAEs above compare row by row
    assert (pred[["id", "timestamp"]].values == test[["id", "timestamp"]].values).all()

patched, _, _ = model2._prepare_patched_context(
    context
)  # (6, 8, 48) for the 2012 window
first_patch = patched[0, 0]  # first patch of the rentals: time encoding, values, mask
band = ["0.1", "predictions", "0.9"]

fig = {
    "c2_patch": first_patch.tolist(),
    "c2_attention": attention,
    "air": y.tolist(),
    "c1_dist": c1_dist,
    "bolt_q64": bolt_q64.tolist(),
    "c1_samples": samples[0].tolist(),
    "bolt_q": quantiles[0].tolist(),
    "synth": [s.tolist() for _, s in synth_examples],
    "synth_kernels": [str(k) for k, _ in synth_examples],
    "kernel_series": series.tolist(),
    "mixed": mixed.tolist(),
    "bikes_hist": bikes["rentals"].tolist(),
    "bikes_test": future["rentals"].tolist(),
    "bikes_with": all_cov[all_cov["id"] == "2012"][band].values.T.tolist(),
    "bikes_without": no_cov[no_cov["id"] == "2012"][band].values.T.tolist(),
    "fail_hist": context_df["target"].tail(288 * 4).tolist(),
    "fail_test": test_df["target"].tolist(),
    "fail_with": with_text[["0.1", "predictions", "0.9"]].values.T.tolist(),
    "fail_without": without_text[["0.1", "predictions", "0.9"]].values.T.tolist(),
}
pathlib.Path("figdata.json").write_text(json.dumps(fig))
