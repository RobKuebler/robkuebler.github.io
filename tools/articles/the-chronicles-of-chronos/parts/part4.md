In [part 3](/writing/the-chronicles-of-chronos-part-3/) of this series, Chronos-2 learned to read groups of series: a target, covariates that are known in the future, and covariates that are known only in the past, with group attention passing information between the rows. In our bike example, the covariates reduced the error by about 13%. But they could not explain the quiet week between Christmas and New Year, because no column says so, and covariates only help with what is in them.

What if you could simply write it down? Chronos-3 lets you steer a forecast with a sentence like "the traffic comes back on Thursday at noon". In this article, I will show you how it works. We start with what changed under the hood, and then we see how a sentence becomes part of the input.

Chronos-3 builds on Chronos-2, so a short refresher helps. The input is a set of rows, one per series, with future covariates and a group id per row. Each row is cut into patches of 16 values, and the encoder blocks mix information with time attention along each row and group attention between the rows of a group. If you read part 3, you know all of this already, and if you did not, it should be enough to follow along. As before, the transformer at the core is a black box, every code block in this article works on its own, and every shape and number comes from code that I ran on my laptop's CPU.

**Note:** This is part 4 of four parts on the Chronos models. [Part 1](/writing/the-chronicles-of-chronos-part-1/) covers the original Chronos, [part 2](/writing/the-chronicles-of-chronos-part-2/) Chronos-Bolt, [part 3](/writing/the-chronicles-of-chronos-part-3/) Chronos-2 and [part 4](/writing/the-chronicles-of-chronos-part-4/) Chronos-3. Each part has a short recap and its own runnable code, so you can also read it on its own.

## Chronos-3: Steering with Text

And so we arrive at Chronos-3 (December 2026), the newest model. There is no paper yet, only a blog post [1], a website and the code, so I describe what the released code does.

The headline feature is steering the forecast with text, but quite a lot more changed under the hood. Let us first see what stays.

### What Stays the Same

Chronos-3 takes the same inputs as Chronos-2 (rows of series with group ids and future covariates), uses the same patches of 16 values with time encoding, values and mask, the same standardization plus $\text{arcsinh}$, the same [REG] token, the same layout of the encoder blocks with time attention, group attention and a feed-forward layer, and the same masked quantile loss. If you understood Chronos-2, you understand most of Chronos-3. One small difference: the time encoding is still divided by 8192, but with a context of 32,768 values, it now reaches down to $-4$.

What changed: it comes in five sizes, reads up to 32,768 values, and outputs 103 quantiles. Here are the five sizes, read from their configs:

@code c3_sizes

@table c3_sizes | The five sizes of Chronos-3, read from their configs. According to the repository, they range from 25M (tiny) to 1.5B (large) parameters.

Let's load the mini model with 46M parameters, which runs fine on a CPU:

@code c3_load

@out c3_load

### 103 Quantiles That Never Cross

Chronos-2 and Bolt output each quantile independently, so nothing in the network prevents the 60% quantile from lying below the 50% quantile. Their pipelines sort the quantiles afterwards (Bolt only in `predict_quantiles` and `predict_df`, not in `predict`). Chronos-3 makes the network itself monotone, by construction. Let us build its formula step by step.

The idea is to output the median $q_{0.5}$ directly and to reach every other quantile by walking away from it in positive steps. Above the median, for neighboring levels $\tau_k < \tau_{k+1}$, this means

$$q_{\tau_{k+1}} = q_{\tau_k} + \text{gap}_{k+1}, \quad \text{gap}_{k+1} > 0,$$

and below the median, we subtract positive gaps instead. As long as every gap is positive, the quantiles are sorted, no matter what the network does.

But a neural network outputs arbitrary real numbers $o_{k+1}$, also negative ones. To turn them into positive gaps, Chronos-3 uses $\text{softplus}(o) = \ln(1 + e^o)$. It is always positive, smooth, and behaves like $o$ itself for large $o$. The alternatives are worse: $e^o$ explodes quickly, and $\max(0, o)$ can be exactly 0, so two quantiles would collapse into one, and the gradient would vanish.

Now we could set $\text{gap}_{k+1} = \text{softplus}(o_{k+1})$, but there is one more problem. The gaps between neighboring quantiles have very different sizes. The 103 levels are 0.001, 0.005, 0.01, 0.02, ..., 0.98, 0.99, 0.995, 0.999, so mostly steps of 1%. But even for a normal distribution, the gap between the 98% and the 99% quantile is about 11 times larger than the one between the 50% and the 51% quantile, and the last gap, from 99.5% to 99.9%, is about 20 times larger. If the network had to produce all these gaps from scratch, it would have to learn very different output scales for different levels.

So Chronos-3 gives the network a template: the gaps of the standard normal distribution, $\Phi^{-1}(\tau_{k+1}) - \Phi^{-1}(\tau_k)$, where $\Phi^{-1}$ is the quantile function of the standard normal distribution. The network only outputs a factor that stretches or shrinks this template gap:

$$q_{\tau_{k+1}} = q_{\tau_k} + \text{softplus}(o_{k+1}) \cdot \frac{\Phi^{-1}(\tau_{k+1}) - \Phi^{-1}(\tau_k)}{\ln 2}.$$

The $\ln 2$ is there because $\text{softplus}(0) = \ln 2$. So a head that outputs all zeros yields exactly the quantiles of a normal distribution around the median, with standard deviation 1. That is a sensible starting point, because the model works in the normalized space, where the series were standardized and $\text{arcsinh}$-transformed. From there, positive outputs make the forecast distribution wider at a level, negative outputs narrower, and the tails can become heavier or lighter than normal. Whatever the head outputs, the quantiles are sorted:

@code c3_monotone

@out c3_monotone

The 103 levels reach from 0.001 to 0.999, so you can also ask for very extreme quantiles, for example for capacity planning.

### Attention Changes

The layers were modernized: SiLU instead of ReLU as the activation, normalized queries and keys (QK-norm), and attention logits that are scaled with a learned multiple of the logarithm of the number of keys a query sees, so that attention does not get flatter in long sequences or large groups. And group attention got a position encoding after all, a learned one: from the context of each series, the model computes a set of angles per attention head, and it rotates the queries and keys of group attention by it, like RoPE does over time. The attention between two series then depends on the difference of their angles. So in Chronos-3, group attention can also tell series apart by what their history looks like.

**Note:** These architecture details come from reading the released code. As long as there is no paper, take my interpretation of their purpose with a grain of salt.

### Forecasting Sums, Maxima and Minima

Imagine a product that sells about one unit per week, on a random day. The median of each day is 0, so the sum of the daily medians is 0, but the median weekly sum is 1. Quantiles do not add up. Chronos-3 has an **aggregation head** that directly forecasts the quantiles of the sum, the maximum or the minimum over any set of forecast steps. It starts from the aggregates of the per-step quantiles and adds a correction that it computes with two attention layers over the forecast tokens. It is trained with the same quantile loss against the true mean (the sum is just the mean times the number of steps), maximum and minimum, and this loss is added to the per-step loss.

Let us go back to the bike data from the previous part and forecast the total rentals of the two weeks before Christmas 2012, December 4 to 17, from the 120 days before them and with the same covariates. I leave out the Christmas weeks on purpose: as we saw, nothing in the covariates explains them, and that is a different problem. Here is the code:

@code c3_aggregate

@out c3_aggregate

Let us read this output line by line. The question is: how many bikes will be rented in these 14 days in total?

Let us start with the medians. Adding up the 14 daily medians gives 72,759, and the aggregation head says the median of the total is 71,508. The two are close here, and both are close to the true total of 72,079.

Now the 80% intervals, which is where it gets interesting. The naive way is to add up the 14 lower ends (the 10% quantiles of each day) and the 14 upper ends (the 90% quantiles). This gives 50,676 to 86,673. But to get down to this lower end, many days would have to be weak at the same time. That is much less likely than 10%, because a weak day is usually made up for by a strong one. The same goes for the upper end. So the 80% interval of the total is usually narrower, and the aggregation head gives exactly that: 56,673 to 81,624, about 30% narrower. Only if all days always moved up and down together would the naive sum be right.

### Tricks During Inference

Next to the model, the Chronos-3 pipeline applies a few heuristics by default. They are not part of the network, but they affect what you get:

1. **Symmetric averaging**: forecast the series and its negative, and average the two (with mirrored quantiles). This tends to improve accuracy, at up to twice the compute. It is skipped for series with a minimum of exactly 0.
1. **Context upsampling**: if the longest series of a group (with cross-learning, the whole batch) has at most 1,024 values of history and the horizon is at most 256 steps, the series are stretched by repeating every value four times, forecast, and averaged back. Short histories turned out to be forecast better this way.
1. **Trend differencing**: in `predict_df` and for daily or coarser data, series whose context is close to a line or a running total are also forecast from their differences, and the two forecasts are averaged.
1. **Clipping and rounding**: non-negative series get non-negative forecasts, and integer series get integer forecasts.
1. **Cross-learning**: on by default now, unlike in Chronos-2.

### Forecasting with Text

Now, let us get to the fun part: text. Often, you know something about the future that is not in any covariate: the quiet week between Christmas and New Year in the bike data, a store opening on Saturday, a planned migration of servers. One-off events have no history to learn from. Chronos-3 lets you write them down.

The example from the official notebook: the CPU demand of a cloud deployment, every 5 minutes. The series comes from the [Microsoft Azure Public Dataset V2](https://github.com/Azure/AzurePublicDataset/blob/master/AzurePublicDatasetV2.md) [2], licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and the Chronos team added a simulated failover to it: on January 27, 2019, the traffic moves to another region and drops to almost zero. A note says that the traffic will come back on January 31 at 12:00, over about three hours. Let us load it:

@code c3_text_data

@table c3_text_data

The context holds a single series, `failover`, with the CPU demand (`target`) every 5 minutes from January 10 to January 30, 2019. That is 21 days with 288 steps each, so 6,048 rows, and 3 columns: the id, the timestamp and the target. The last values are around 1.4, because the traffic has been gone since the failover. We forecast the next 576 steps, which are 48 hours: January 31 and February 1.

The text goes through two steps. First, an LLM (in the examples, Claude on Amazon Bedrock) reads the free text together with the timestamps and some statistics of the series, and translates it into **statements**. A statement has a type out of 11 (`spike`, `jump`, `level_shift`, `mean_trend`, `seasonality`, `volatility_burst`, `censor`, and so on), a sentence in a fixed style that the model was trained on, and the steps where it happens, counted from the forecast start. It can also carry values the series will reach, a period, or a floor and a ceiling. Because this step needs AWS credentials, let us write the statement by hand. I copied it verbatim from the official notebook, so the sentence was generated by the LLM there, not written by me:

@code c3_statement

The traffic drops 1,152 steps (4 days) before the forecast starts and comes back 144 steps (12 hours) into the forecast window, over 36 steps (3 hours).

Then the statement enters the model in two ways:

1. The text tokens say what happens. A frozen text embedding model (Qwen3-Embedding-0.6B [3]) turns the sentence into a handful of vectors (at most 41). They are put in front of the patches of the series as extra tokens, so time attention can read them.
1. A position row says when it happens. The statement also becomes a new row in the group: a known covariate over the context and the forecast window. For most statement types, like our level shift, it is 1 where the statement applies and 0 elsewhere. A seasonality gets a wave instead, and a jump only marks its first step. Group attention connects it with the series, just like the `holiday` row and the rentals in Chronos-2. To tell the model which row is which, both rows get a short text with placeholders: the series reads "This is variate <variate_0>." in front of the sentence, and the position row reads "This is <marker_0> of <variate_0>.", the marker text in the figure. With several series and statements, the numbers in the placeholders keep them apart.

@dg c3 | The statement becomes text tokens in front of the series (what) and a position row in the same group (when). Group attention connects the two rows.

There are a few smaller helpers. A frame token tells the model the scale of the series, because statements describe sizes relatively, like "0.37 of the context range". If the text says that the series will go far outside its usual range, the normalization is widened so that the forecast can get there. And stated floors and ceilings clip the final forecast.

Now let us compare with and without text:

@code c3_text_compare

@out c3_text_compare

@fig failover 3000 | The failover example in four steps. First, Chronos-3 forecasts without text and continues the near-zero load. Then the note comes in, and the forecast ramps up at noon and returns to the daily pattern. The last step shows what actually happened.

Without text, the model has no reason to expect the traffic back, and continues the flat line. With the statement, it brings the load back at noon. The error drops from 55.6 to 5.2. Wow!

When you pass text, the pipeline changes a few of its defaults:

1. The horizon can be at most 1,024 steps.
1. Cross-learning is switched off. Remember that it puts all series of a batch into one group so that they can look at each other. With text, every series only sees its own rows, so a statement about one series cannot leak into the forecast of another.
1. Symmetric averaging, context upsampling and trend differencing from the list above are switched off. All three feed the model a modified series: negated, stretched or differenced. The statement describes the original series, so for the modified ones it would be wrong. "A drop at noon" is a rise at noon in the negated series.
1. Clipping and rounding still apply, since they only touch the final forecast.

### Training Chronos-3

The per-step loss is the same masked quantile loss as in Chronos-2, now summed over 103 levels, plus the aggregation loss. The real training data comes from 77 public sources [4], from cloud traces and energy markets to official statistics and weather, with a cutoff on January 15, 2025, and the series of the fev-bench [5] and TIME [6] benchmarks removed.

But where do you get millions of time series with *accurate text descriptions*? You do not, so the Chronos team made them up again. Their generators inject events like spikes, level shifts and trends into series and describe each event with a text template. Since the text is generated from the same record as the event, it is true by construction. Training steps, batch sizes and the share of synthetic data are not published yet, and fine-tuning is not supported so far.

How well does it work? According to the blog, Chronos-3 Large ranks first on the fev-bench, GIFT-Eval and TIME benchmarks, Chronos-3 Base beats Chronos-2 on 90% of the tasks, and the text reduces the error by about 30% on average on the fev-text benchmark.

## The Chronos Family Side by Side

Let's put everything together:

@table _features | What each Chronos model reads, outputs and supports. For Chronos-2, the output is that of the 120M model.

## Conclusion

In this article, we have seen what is new in **Chronos-3**. The network outputs 103 quantiles that never cross, because every quantile is the median plus or minus positive steps, scaled from the gaps of a normal distribution. An aggregation head forecasts the quantiles of sums, maxima and minima directly, and the pipeline adds a few inference tricks. With text steering, a sentence becomes a statement that enters the model as text tokens and as a position row, which cut the error in our failover example from 55.6 to 5.2.

With this, we have walked through the whole family. Over these four parts, we have seen how the Chronos models work, from the inside. The original **Chronos** turns values into tokens with mean scaling and 4,093 bins, and trains an unchanged T5 language model with cross-entropy to predict the next token. **Chronos-Bolt** replaces tokens with patches of 16 values and sampling with a single decoder pass that outputs 9 quantiles for 64 steps, trained with the quantile loss. **Chronos-2** drops the decoder, appends future patches that carry known covariates, and adds group attention, which lets the rows of a group, targets and covariates, exchange information. And **Chronos-3** grows this design into 103 non-crossing quantiles, forecasts of sums, maxima and minima, and text steering, where statements enter the model as text tokens and as position rows.

All four models have two things in common. First, the core is always a standard transformer. What changes from model to model is how the data goes in and comes out. Second, the real data is never enough, so the models rely on synthetic data: TSMixup and KernelSynth for Chronos, multivariatizers for Chronos-2, and text-annotated synthetic events for Chronos-3.

This also means that all four models share the same limit: they learn general patterns from a mix of real and synthetic series, and they know nothing about the quirks of your data. So a pretrained model is not automatically better than a simple model that you fit yourself, especially for short histories. But if you have many series, covariates, or knowledge that only exists as text, the Chronos models are worth a try. Just compare them with a simple baseline on your own data first.

## References

[1] The Chronos team, [Introducing Chronos-3: Steering forecasts with natural language](https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language) (2026), Amazon Science

[2] E. Cortez et al., [Resource Central: Understanding and Predicting Workloads for Improved Resource Management in Large Cloud Platforms](https://dl.acm.org/doi/10.1145/3132747.3132772) (2017), SOSP

[3] Y. Zhang et al., [Qwen3 Embedding: Advancing Text Embedding and Reranking Through Foundation Models](https://arxiv.org/abs/2506.05176) (2025), arXiv:2506.05176

[4] Amazon, [Chronos-3 training data](https://huggingface.co/amazon/chronos-3-mini/blob/main/TRAINING_DATA.md) (2026), Hugging Face

[5] O. Shchur et al., [fev-bench: A Realistic Benchmark for Time Series Forecasting](https://arxiv.org/abs/2509.26468) (2026), NeurIPS

[6] Z. Qiao et al., [It's TIME: Towards the Next Generation of Time Series Forecasting Benchmarks](https://arxiv.org/abs/2602.12147) (2026), ICML
