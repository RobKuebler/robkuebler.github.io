# Code for part 1 of "The Chronicles of Chronos" (Chronos). Self-contained: runs top to bottom in a fresh session.
# Same format as ../article.py; cells starting with _ are hidden, and hidden cells missing here come from ../cells.json.

# %% data
import pandas as pd
import torch

url = "https://autogluon.s3.us-west-2.amazonaws.com/datasets/timeseries/misc/AirPassengers.csv"
df = pd.read_csv(url)
y = torch.tensor(df["#Passengers"].values, dtype=torch.float32)

print(df.tail(3))
print(y.shape)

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


rng_more = np.random.default_rng(11)
synth_examples = [kernel_synth(rng_more) for _ in range(3)]
pool = [series, *[s for _, s in synth_examples]]
weights, mixed = ts_mixup(pool, np.random.default_rng(1))
print(weights.round(2), mixed.shape)

# %% c1_predict
torch.manual_seed(0)
samples = chronos.predict(y, prediction_length=24)
print(samples.shape)

low, median, high = samples[0].quantile(torch.tensor([0.1, 0.5, 0.9]), dim=0)
print(median[:6].round())
