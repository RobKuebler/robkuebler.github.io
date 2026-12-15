# Code for part 4 of "The Chronicles of Chronos" (Chronos-3). Self-contained: runs top to bottom in a fresh session.

# %% c3_sizes
import chronos  # registers the Chronos-3 config with transformers
import pandas as pd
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
import torch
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
import io
import urllib.request
import zipfile

url = "https://archive.ics.uci.edu/static/public/275/bike+sharing+dataset.zip"
with zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(url).read())) as z:
    day = pd.read_csv(z.open("day.csv"), parse_dates=["dteday"])
day = day.rename(
    columns={"dteday": "timestamp", "cnt": "rentals", "weathersit": "weather"}
)
known = ["holiday", "workingday", "weather", "temp"]

# the 14 days before Christmas 2012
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
    mae = abs(pred["predictions"].values - test_df["target"].values).mean()
    print(f"{name}: MAE = {mae:.1f}")
