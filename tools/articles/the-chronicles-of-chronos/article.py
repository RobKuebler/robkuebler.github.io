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

# %% c1_bins
centers = torch.linspace(-15, 15, 4093)
edges = (centers[1:] + centers[:-1]) / 2
my_ids = torch.bucketize(y / scale, edges) + 3  # first bin gets id 3

print(torch.equal(my_ids, token_ids[0, :-1]))
print(torch.bucketize(torch.tensor(0.0), edges) + 3)  # the token of a scaled 0
print(centers[1] - centers[0])  # bin width in scaled units

# %% c1_roundtrip
decoded = centers[my_ids - 3] * scale
print((centers[1] - centers[0]) * scale)  # bin width in passengers
print((decoded - y).abs().max())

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

# %% bolt_loss
context, future = y[None, :80], y[None, 80:144]
out = model(context=context, target=future)
print(out.loss)

# %% bolt_loss_manual
loc_scale = model.instance_norm(context)[1]  # mean and std of the context
z = model.instance_norm(future, loc_scale)[0][:, None]  # (1, 1, 64)
pred = model.instance_norm(out.quantile_preds.view(1, -1), loc_scale)[0].view(1, 9, 64)
tau = model.quantiles.view(1, 9, 1)

pinball = 2 * ((z - pred) * ((z <= pred).float() - tau)).abs()  # (1, 9, 64)
print(pinball.mean(dim=1).sum(dim=-1).mean())  # mean over quantiles, sum over steps

# %% c2_data
from chronos import Chronos2Pipeline

chronos2 = Chronos2Pipeline.from_pretrained(
    "amazon/chronos-2", device_map="cpu", dtype=torch.float32
)
base = "https://autogluon.s3.amazonaws.com/datasets/timeseries/electricity_price"
train = pd.read_parquet(f"{base}/train.parquet")
test = pd.read_parquet(f"{base}/test.parquet")

# %% c2_predict
kwargs = dict(prediction_length=24, id_column="id", timestamp_column="timestamp")
with_cov = chronos2.predict_df(train, future_df=test.drop(columns="target"), **kwargs)
without_cov = chronos2.predict_df(train[["id", "timestamp", "target"]], **kwargs)

for name, pred in [("with covariates", with_cov), ("without", without_cov)]:
    mae = (pred["predictions"].values - test["target"].values).__abs__().mean()
    print(f"{name}: MAE = {mae:.2f}")

# %% c2_tensors
covs = ["Ampirion Load Forecast", "PV+Wind Forecast"]
recent = train.tail(2048)  # the last 2048 hours are enough here
context = torch.tensor(recent[["target", *covs]].values.T)  # (3, 2048)

future_covariates = torch.full((3, 24), torch.nan)  # NaN: unknown, please forecast
future_covariates[1:] = torch.tensor(test[covs].values.T)
group_ids = torch.tensor([0, 0, 0])  # one group: the three rows see each other

print(context.shape, future_covariates.shape)

# %% c2_shapes
model2 = chronos2.model
seen = []


def show_shapes(module, args, kwargs, output):
    x = args[0] if args else kwargs["inputs_embeds"]
    out = output if torch.is_tensor(output) else output[0]
    seen.append(f"{type(module).__name__}: {tuple(x.shape)} -> {tuple(out.shape)}")


for module in [model2.input_patch_embedding, model2.encoder]:
    module.register_forward_hook(show_shapes, with_kwargs=True)
out = model2(
    context=context,
    future_covariates=future_covariates,
    group_ids=group_ids,
    num_output_patches=2,  # 2 x 16 >= 24 steps
)
print(*seen, sep="\n")
print(out.quantile_preds.shape)

# %% c2_loss
target = torch.full((3, 24), torch.nan)
target[0] = torch.tensor(test["target"].values)
out = model2(
    context=context,
    future_covariates=future_covariates,
    group_ids=group_ids,
    num_output_patches=2,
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
# with aggregation, the pipeline skips its inference tricks, so we skip them here too
per_step = chronos3.predict(
    [y], prediction_length=12, symmetric_averaging=False, context_upsampling=False
)[0]  # (1, 103, 12)
total = chronos3.predict([y], prediction_length=12, aggregation="sum")[0]  # (1, 103, 1)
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

# %% c3_text_data
url = "https://autogluon.s3.amazonaws.com/chronos-3/examples/failover"
context_df = pd.read_parquet(f"{url}/context.parquet")
test_df = pd.read_parquet(f"{url}/test.parquet")
horizon = len(test_df)  # 576 steps of 5 minutes = 48 hours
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

# %% c3_text_shapes
seen3 = {}
model3.encoder.register_forward_pre_hook(
    lambda m, args, kw: seen3.update(sequence=args[0].shape, text_tokens=kw["offset"]),
    with_kwargs=True,
)
text_encoder = chronos3.text_encoder


def spy(items):  # look at what the text encoder gets and returns
    seen3["texts"] = items[0].texts
    seen3["position row"] = items[0].position_rows.shape
    inputs = text_encoder(items)
    seen3["text embeds"] = inputs.embeds.shape
    seen3["row tags"] = inputs.row_tags.tolist()
    return inputs


chronos3.text_encoder = spy
with_text = chronos3.predict_df(context_df, text=texts, prediction_length=horizon)
for k, v in seen3.items():
    print(f"{k}: {v}")

# %% c3_text_compare
chronos3.text_encoder = text_encoder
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

# %% _figdata
import json
import pathlib

fig = {
    "air": y.tolist(),
    "c1_samples": samples[0].tolist(),
    "bolt_q": quantiles[0].tolist(),
    "synth": [s.tolist() for _, s in synth_examples],
    "synth_kernels": [str(k) for k, _ in synth_examples],
    "kernel_series": series.tolist(),
    "mixed": mixed.tolist(),
    "elec_hist": train["target"].tail(24 * 7).tolist(),
    "elec_test": test["target"].tolist(),
    "elec_with": with_cov[["0.1", "predictions", "0.9"]].values.T.tolist(),
    "elec_without": without_cov[["0.1", "predictions", "0.9"]].values.T.tolist(),
    "fail_hist": context_df["target"].tail(288 * 4).tolist(),
    "fail_test": test_df["target"].tolist(),
    "fail_with": with_text[["0.1", "predictions", "0.9"]].values.T.tolist(),
    "fail_without": without_text[["0.1", "predictions", "0.9"]].values.T.tolist(),
}
pathlib.Path("figdata.json").write_text(json.dumps(fig))
