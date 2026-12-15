In [part 2](/writing/the-chronicles-of-chronos-part-2/) of this series, we saw how Chronos-Bolt replaces tokens with patches and sampling with a single decoder pass that outputs 9 quantiles for 64 steps. Bolt is fast, but it reads one series at a time. If you know that next week's price drops or that Monday is a holiday, it has no way to hear about it, and it cannot forecast related series jointly.

Chronos-2 [1] was built for exactly this. In this article, I will show you how it works: which tensors go in, how the patches are built, what group attention does, what comes out, and how the model is trained.

We will reuse a few ideas from part 2. A patch is a block of 16 consecutive values, which comes with a mask that marks the missing ones. A small residual block turns each patch into a vector, a learned [REG] token sits behind the last patch, and the quantile loss trains the model to output quantiles. If you read part 2, this is a refresher, and if you did not, it should be enough to follow along.

Instead of airline passengers, we now use real daily bike rentals, with the calendar and the weather as covariates. As before, the transformer at the core is a black box, and every code block in this article works on its own. Every shape and number comes from code that I ran on my laptop's CPU.

**Note:** This is part 3 of four parts on the Chronos models. [Part 1](/writing/the-chronicles-of-chronos-part-1/) covers the original Chronos, [part 2](/writing/the-chronicles-of-chronos-part-2/) Chronos-Bolt, [part 3](/writing/the-chronicles-of-chronos-part-3/) Chronos-2 and [part 4](/writing/the-chronicles-of-chronos-part-4/) Chronos-3. Each part has a short recap and its own runnable code, so you can also read it on its own.

## Chronos-2: Groups of Series

Chronos-2 [1] (October 2025) is where the family gets out of the univariate corner. It can forecast several targets jointly (**multivariate forecasting**), use **past-only covariates** (known only up to today) and **known future covariates** (like a planned price, a holiday, or a weather forecast), numeric and categorical, all zero-shot. And it can let unrelated series of a batch learn from each other, called **cross-learning**. To make this possible, Chronos-2 throws away the decoder and adds one new kind of layer to the encoder: **group attention**.

### The Input Format

Let us take real data: the daily bike rentals of Capital Bikeshare in Washington, D.C., from the [UCI Bike Sharing dataset](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) by Fanaee-T and Gama [2], licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It covers 2011 and 2012, with the calendar and the weather of every day. We cut two windows out of it, one ending on December 31, 2012, and one a year earlier. Let us load the data and the model:

@code c2_data

@table c2_data

`train` holds 120 days per window, from August 20 to December 17, and `test` the next 14 days, from December 18 to 31. Besides the window id and the day, there are six columns:

1. `rentals`: the number of bikes rented on that day.
1. `holiday` and `workingday`: 1 if the day is a public holiday, or a working day (neither a weekend nor a holiday), and 0 otherwise.
1. `weather` and `temp`: the weather, from 1 (clear) to 4 (heavy rain or snow), and the temperature in °C, divided by 41.
1. `casual`: the number of rentals by casual users, the ones without a subscription.

We want to forecast `rentals`, the **target**. The other five columns are covariates, but they differ in what we know about the next 14 days. The holidays and working days are in the calendar, and for the weather, there are forecasts. Here, we simply use the weather that actually came, which is like having a perfect weather forecast. But nobody knows how many casual users will come. In general, the columns of a forecasting problem come in three kinds:

1. The **target**: known in the past, unknown in the future. Here, `rentals`.
1. **Known future covariates**: known in the past and in the future. Here, `holiday`, `workingday`, `weather` and `temp`.
1. **Past-only covariates**: known in the past, but not in the future. Here, `casual`.

@dg cols | The three kinds of columns, for the last three days of `train` and the first two days of `test`. In the past, everything is known. In the future, only the known future covariates have values.

The pandas interface of Chronos-2 takes this table in two parts. The first one, `df`, holds the history in long format: one row per window and day, with the id, the timestamp, the target and all covariates. For us, this is `train`. The second one, `future_df`, holds the forecast window: the id, the next $H$ timestamps and the values of the known future covariates, but neither the target nor the past-only covariates. For us, this is `test` without its `rentals` and `casual` columns. We keep `rentals` to evaluate the forecast.

From these two data frames, Chronos-2 works out the role of each column. Every column of `df` that is neither the id, the timestamp nor the target is a covariate. If it also appears in `future_df`, it is a known future covariate, otherwise a past-only covariate.

Let us forecast the next 14 days of both windows twice: once with all covariates and once without any. We use the median as the point forecast and measure the mean absolute error (MAE) over both windows and all days:

@code c2_predict

@out c2_predict

@fig rentals | December 2012: the last four weeks of the context and the 14 days of `test`. Lines are medians, bands reach from the 10% to the 90% quantile.

The covariates reduce the error by about 13%, from 1,914 to 1,674. That is less than you might hope, and the plot shows why. Around Christmas, the rentals collapse, down to 441 on December 26, a day with rain or snow. The forecast with covariates dips on Christmas Day and on December 26, because `holiday` and `weather` say so. But it has no idea that the whole week between Christmas and New Year is quiet, because no column says so, and covariates only help with what is in them. Keep this in mind, we will come back to it in the next part, on Chronos-3.

But what does the model itself get as input? It gets three tensors. Let us build them for the 2012 window.

The first one is the **context**. It stacks the six series of the 2012 window, the target and the five covariates, on top of each other: one series per row, with time running from left to right. With 120 days, this is an array of shape (6, 120). **From now on, a row always means one entire time series**, for example the rentals of 2012, or the casual users of 2012. Careful, this is not the row of a data frame: in `df`, a row is a single day of a single window.

The second one holds the **future covariates**, an array of shape (6, 14) for the next 14 days, with the same six rows as the context. The rows of the four known future covariates hold their known values. The `rentals` row is all NaN because we want to forecast it, and the `casual` row is all NaN because we do not know it.

The third one is the **group ids**, one number per row. Rows with the same group id belong together and can share information. Here, all six rows get the group id 0.

If we forecast two problems in one batch, we stack their rows, and the group ids keep them apart. Our two windows are such a pair: the same weeks of the year, one year apart. The 2012 window gets the group id 0, the 2011 window the group id 1. Here is the context of such a batch. Each row is one entire time series, with its 120 days running from left to right: row 6 is the rentals of 2011, row 11 the casual users of 2011. The last column holds the group id of each row.

@table _groups | The context of a batch with two windows, shape (12, 120), plus the group id of each row. The rows of the 2012 window share information with each other, but not with the rows of the 2011 window.

In code, for the 2012 window alone:

@code c2_tensors

@out c2_tensors

That is the whole interface of the model: a context of shape (rows, $C$), future covariates of shape (rows, $H$), and one group id per row. Univariate forecasting is a group with one row. Multivariate forecasting is a group with several target rows.

Note that the model cannot tell the target from a past-only covariate: both the `rentals` and the `casual` row are all NaN in the future. So the model simply forecasts every row, the casual users of the next days included. The difference is made outside of the model. The pipeline knows the target because we passed `target="rentals"`, and keeps only the forecasts of the target rows. In training, it is the same: only the forecasts of the target rows enter the loss, as we will see below.

### Scaling, Patches and Future Patches

Each row (= time series) is normalized on its own, with its own mean $\mu$ and standard deviation $\sigma$, followed by an $\text{arcsinh}$:

$$\tilde{x}_i = \text{arcsinh}\left(\frac{x_i - \mu}{\sigma}\right).$$

The $\text{arcsinh}$ behaves like the identity near 0 and like a logarithm for large values, positive or negative. So it tames spikes and heavy tails, which happen a lot after standardizing real data.

Then each row is cut into patches of 16 values, just like in Bolt. And just like in Bolt, each patch gets a **mask** of 16 zeros and ones: 1 where the value is observed, 0 where it is missing or padding. New in Chronos-2 is a third block of 16 numbers, the **time encoding**. You do not provide the mask or the time encoding, Chronos-2 computes both automatically. So each patch carries $3 \times 16 = 48$ numbers:

1. the 16 **values**, standardized and $\text{arcsinh}$-transformed, with missing values set to 0,
1. the 16 entries of the **mask**,
1. the 16 numbers of the **time encoding**.

The time encoding counts the steps backwards from the forecast start. The last value of the context gets $j = -1$, the one before it $j = -2$, and so on. The padding counts too, so our 120 days plus 8 padding steps get $j = -128, \ldots, -1$. Each $j$ is then divided by 8192, the longest context that Chronos-2 can read, so the time encoding of the context always lies between $-1$ and $0$. In the code, this is simply `torch.arange(-128, 0) / 8192`. The model does not know calendar time, but it knows how far each value is from now.

The figure below shows the first context patch of the rentals of 2012. Steps 1 to 8 are padding, with value 0 and mask 0, and steps 9 to 16 are the first 8 days, already standardized and $\text{arcsinh}$-transformed. At the bottom, the same patch is drawn as one cell, the way the token grids below show every patch.

@dg patch | The first context patch of the rentals of 2012. A residual block turns its 48 numbers into a vector of size 768.

The new part is the **future patches**. After the context patches and the [REG] token, Chronos-2 appends $\lceil H / 16 \rceil$ more patches for the forecast window. So [REG] gets a second job here: it separates the context patches from the future patches. Their values are the known future covariates (or 0), normalized like the context, their mask says what is known, and their time encodings are $0, 1, 2, \ldots$ divided by 8192. The residual block embeds them exactly like the context patches. Let us watch the shapes with hooks:

@code c2_shapes

@out c2_shapes

Let us go through these lines from top to bottom:

1. `input_patch_embedding` is a residual block, and it runs twice with the same weights: first on the 8 context patches of each row, then on the 1 future patch. Each patch of 48 numbers becomes a vector of size $d_\text{model} = 768$. Why 8 context patches? 120 is not a multiple of 16, so Chronos-2 pads the 120 days on the left with 8 NaNs to 128 = 8 × 16 values, and the mask marks the padding as missing.
1. Between the context patches and the future patch sits the [REG] token. It is not a patch, but a learned vector of size 768, so it does not go through the residual block. This gives 8 + 1 + 1 = 10 tokens per row, and the `encoder` turns the (6, 10, 768) tokens into new (6, 10, 768) tokens.
1. `output_patch_embedding` is a second residual block with its own weights. It only gets the last token of each row, the future patch, and turns its 768 numbers into 336 = 21 × 16 numbers. The 1 in (6, 1, 768) is the number of future patches, $\lceil H / 16 \rceil$ in general, and the output block gets one token per future patch. With $H = 24$, for example, there would be 2 future patches, 11 tokens per row, and an output of shape (6, 21, 32). Both residual blocks have the same simple form: a linear layer, an activation and another linear layer, plus a linear skip connection from the input to the output.
1. These 336 numbers are reshaped into a table of 21 quantile levels × 16 steps, and the standardization and the $\text{arcsinh}$ are undone. So the output (6, 21, 16) means: for each of the 6 rows, 21 quantiles for each of the 16 steps of the future patch, in the original units. We only asked for 14 steps and only care about the `rentals` row, so the pipeline later keeps the first 14 steps of row 0.

@dg arch | The Chronos-2 forward pass for the 2012 window, with the shapes from our hooks.

### Time Attention and Group Attention

Each of the 12 encoder blocks (of the 120M model) has three layers:

1. **Time attention**: ordinary self-attention along each row, with rotary position embeddings (RoPE). A patch of the rentals can look at all other patches of the rentals. Since it is an encoder, the future patches look at the past and vice versa.
1. **Group attention**: self-attention along the **batch axis**. At each position $t$, the token of row $i$ looks at the tokens of all rows $j$ at the same position $t$, but only if row $j$ is in the same group: $g_i = g_j$. Here, a rentals patch can look at the `holiday`, `workingday`, `weather`, `temp` and `casual` patches of the same days.
1. A **feed-forward** layer.

Let us look at real attention weights. I put both windows into one batch, 12 rows with the group ids 0 and 1, ran the model with `output_attentions=True`, and picked one token: the future patch of the rentals of 2012. Follow the steps to see its time attention and its group attention in the first encoder block.

@dg c2att | The attention weights of the rentals future patch of 2012 in the first encoder block, averaged over the 12 heads. The 2011 window is folded into one row.

In time attention, the future patch puts the most weight on [REG] (0.29) and on the last context patches. In group attention, it looks mostly at itself (0.36) and at the future patch of `casual` (0.27), which starts with exactly the same input: no values, mask 0. The 2011 window is in another group, so it gets exactly 0.

Technically, group attention is just a transpose: the hidden states of shape (rows, time, $d$) are flipped to (time, rows, $d$), so that standard attention runs over the rows, with a mask that blocks rows from other groups. Group attention uses no position encoding at all, because rows have no natural order. Swap the `holiday` and the `workingday` row, and the forecast stays the same.

I think this is the neatest part of Chronos-2: information flows from the known calendar and weather of the next days (the future patches of `holiday`, `weather` and so on) to the rentals of the next days (the `rentals` future patch) through group attention, and from past rentals to future rentals through time attention. The past-only `casual` takes a detour. Its future patch starts empty, but time attention runs first in each block and fills it with what the past casual users tell it. Then group attention passes this on to the future rentals. After 12 rounds of this, the future patches of the target have collected information from every token of their group, and nothing from the 2011 window.

@dg c2flow | How information spreads from one token, the casual users of patch $c_3$, to the future rentals. Darker cells got it earlier.

### The Output

Only the last $\lceil H / 16 \rceil$ positions of each row are used. A residual block maps each of their vectors to $21 \times 16$ numbers, 21 quantiles for each of the 16 steps of the patch. The 21 levels are 0.01, 0.05, 0.1, 0.15, ..., 0.9, 0.95, 0.99. The small 28M model uses a coarser grid of 13 levels. After undoing $\text{arcsinh}$ and the standardization, the model outputs (rows, 21, 16), so a forecast for every row, also for the covariates. The pipeline just throws away the forecasts of the covariates and cuts the steps to $H$.

The horizon is flexible: by default, Chronos-2 attaches up to 64 future patches, which makes 1,024 steps in one forward pass. For longer horizons, the pipeline uses the same trick as Bolt, with a few twists:

1. It makes 9 copies of every row and appends the 10%, 20%, ..., 90% quantile path of the first forecast to them, one path per copy. This happens for all rows, the covariates included, because the model forecasts every row. Where a known future covariate has its true values, they replace the forecast.
1. The group ids are shifted so that each quantile level forms its own group: the 10% copy of the target only sees the 10% copies of the covariates, not the 20% ones.
1. Each of the 9 contexts outputs 21 quantiles, so there are $9 \times 21 = 189$ values per step. Bolt treated its 81 values as equally likely. Chronos-2 gives each value a weight instead: the probability mass of its context's level times the probability mass of its own level, where the mass of a level is about the width of the interval around it ($(q_{i+1} - q_{i-1}) / 2$, with $q_0 = 0$ and $q_{n+1} = 1$). From these weighted values, it computes the 21 output quantiles of each step.

After each round, the context is cut to its last 8,192 values, the longest context that Chronos-2 can read. This repeats until the horizon is covered.

### Training Chronos-2

Remember that the model always works on entire rows. In training, just like in inference, every row of the batch gets its future patches, and the model forecasts all of them: the targets, the known future covariates and the past-only covariates. But only the forecasts of the targets enter the loss. The other forecasts are computed and then simply ignored.

The loss is the quantile loss from Chronos-Bolt, in the normalized space, summed over the 21 levels, averaged over the forecast steps (masked steps count as zero), and averaged over all rows of the batch. One important detail: the loss only counts steps where the true future value is given and was not known to the model. Known future covariates are masked out, because their future is part of the input. The future patch of the `holiday` row already holds the holidays of the next days, so the model could just copy them to the output and learn nothing. In the training code of the repository, which is also what fine-tuning uses, the true future of every covariate row is set to NaN, so past-only covariates like `casual` are masked out as well. We only learn to forecast the targets. Here is the loss for our 2012 window:

@code c2_loss

@out c2_loss

So, what about the training data? The real data is a selection of the Chronos and GIFT-Eval [3] pretraining corpora, all **univariate**. Real data with useful covariates is rare, so multivariate and covariate tasks were trained **entirely on synthetic data** [1]. For univariate training, the authors generate series with TSI, which combines random trend, seasonality and irregularity components, and with TCM, which samples series from random temporal causal graphs. For the multivariate tasks, they start from series drawn from AR models, ETS models, TSI and KernelSynth, and apply **multivariatizers** that introduce dependencies between them: either at the same time step (one series is a transformation of others) or over time (one series leads the other, or they are cointegrated). A random subset of the resulting series is then declared to be known covariates.

Training ran in two stages, first with a context of 2,048 values and few output patches, then with a context of 8,192 values and more output patches. The number of output patches is sampled per batch. Optimizer settings, steps and batch sizes are not published.

### Cross-Learning

The group ids give us one more option. What if we put **all** series of a batch into one group, even unrelated ones? Then a new product with three weeks of history can look at the sales of 100 similar products in the same batch. That is cross-learning, a bit like few-shot prompting for language models. In Chronos-2, it is opt-in with `cross_learning=True` and off by default, since it makes the forecast of one series depend on what else is in its batch.

## Conclusion

In this article, we have seen how **Chronos-2** works. Its input is a context of rows, one per series, plus future covariates of the same rows and one group id per row. Each row is standardized, transformed with $\text{arcsinh}$ and cut into patches that carry values, a mask and a time encoding. The model keeps only the encoder, appends future patches for the forecast window, and mixes information with time attention along each row and group attention between the rows of a group. The output is 21 quantiles (in the 120M model) for each step and each row, and only the targets enter the quantile loss.

Our bike example also showed a limit. The covariates reduced the error by about 13%, but no column tells the model that the week between Christmas and New Year is quiet. In [part 4](/writing/the-chronicles-of-chronos-part-4/), we will look at Chronos-3, where you can simply write this down as a sentence.

## References

[1] A. F. Ansari et al., [Chronos-2: From Univariate to Universal Forecasting](https://arxiv.org/abs/2510.15821) (2025), arXiv:2510.15821

[2] H. Fanaee-T and J. Gama, [Event labeling combining ensemble detectors and background knowledge](https://doi.org/10.1007/s13748-013-0040-3) (2013), Progress in Artificial Intelligence 2(2–3):113–127

[3] T. Aksu et al., [GIFT-Eval: A Benchmark For General Time Series Forecasting Model Evaluation](https://arxiv.org/abs/2410.10393) (2024), arXiv:2410.10393
