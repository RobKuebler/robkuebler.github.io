Imagine you have to forecast the sales of a thousand products by tomorrow. Instead of fitting one model per product, you download a single model, hand it the history of each series, and get a forecast back, without any training. Models like this are called **time series foundation models**, and a popular family of them is **Chronos** from Amazon.

Chronos started in March 2024 as a plain language model that reads numbers as if they were words. Less than three years later, its fourth and newest member, Chronos-3, forecasts many series jointly, uses covariates such as prices or weather forecasts, and can even be steered with a sentence like "the traffic comes back on Thursday at noon".

@table _family | The Chronos family. Parameters as listed in the official repository.

Using any of them takes only a few lines of code. But what happens inside? In this article, I will show you how each Chronos model works, in quite some detail:

1. What data goes in, and in which format?
1. How is it processed, and what shapes do the tensors have along the way?
1. What comes out?
1. What happens during training, and what is the loss function?
1. Which features does each model support?

We will treat the transformer at the core of each model (T5 and friends) as a black box. Everything that makes the Chronos models distinct, however, we will look at closely, and we will do it with the real models and their real code from the [chronos-forecasting repository](https://github.com/amazon-science/chronos-forecasting). Every shape and number in this article comes from code that I ran on my laptop's CPU.

**Note:** You do not need to know much about transformers to follow along. If you know that a transformer turns a sequence of vectors into another sequence of vectors of the same length, you are good to go.

## The Running Example

For the first models, we use an old friend of every forecaster: the monthly number of international airline passengers from 1949 to 1960 (in thousands), Series G from the classic textbook by Box and Jenkins [1]. It is short, it has a trend and a yearly pattern, and the values are all positive.

@code data

@table data

@fig air | AirPassengers, 144 monthly values from 1949 to 1960. The trend goes up, and the yearly swings grow with it.

So, our context consists of $C = 144$ values $x_1, \ldots, x_C$, and we want to forecast the next $H$ values $x_{C+1}, \ldots, x_{C+H}$. Keep $C$ and $H$ in mind, they will appear everywhere.

## Chronos: A Language Model for Numbers

The original Chronos [2] is built on a simple observation: a language model reads a sequence of tokens and predicts the next token. A forecaster reads a sequence of numbers and predicts the next number. So if we can turn numbers into tokens, we can just train a language model on time series and are done.

> Turn numbers into tokens, then train a language model on them.

That is the whole idea, and the authors take it literally: they use the **T5** architecture from Google without any changes except for the size of its vocabulary. The only time-series-specific parts are the two steps before the model and the step after it.

@dg c1 | Chronos turns the context into tokens, lets T5 predict a probability for each of the 4,096 tokens, samples a token, and turns it back into a number.

Let us load the small model with 46 million parameters:

@code c1_load

@out c1_load

The vocabulary has 4,096 tokens, the model reads at most 512 values, and it was trained to forecast 64 steps. Let us go through the steps.

### Step 1: Scaling

The model should work for passengers in the hundreds and for kilowatt-hours in the millions. So first, Chronos divides the context by its **mean absolute value**:

$$s = \frac{1}{C} \sum_{i=1}^{C} |x_i|, \qquad \tilde{x}_i = \frac{x_i}{s}.$$

Here, $i$ runs over all $C$ observed values of the context (missing values are skipped), and $\tilde{x}_i$ is the scaled value. After scaling, the typical value is around 1, no matter what the units were.

@fig scaling | Three series in very different units. After mean scaling, they all live around 1.

Why not standardize, i.e., subtract the mean and divide by the standard deviation? Because mean scaling keeps zeros at zero. For many series, zero has a meaning: no sales, no solar power at night. The authors wanted the model to see this.

### Step 2: Quantization

Now comes the language part. Chronos chops the interval $[-15, 15]$ into small bins of equal width and replaces each scaled value by the number of its bin. That number is the token. In code, the tokenizer does all of this for us:

@code c1_tokens

@out c1_tokens

The scale $s$ is 280.3 thousand passengers. Our 144 values became 145 tokens, because Chronos appends an end-of-sequence token (EOS, id 1). The paper says that this is not strictly necessary, but it makes the model easy to use with language-model tooling. The other special token is PAD (id 0), which also stands for missing values.

The tokenizer also returns an **attention mask**, one entry per token. True means "this is a real token, look at it", False means "there is nothing here, ignore it". For AirPassengers, all 145 entries are True, so the mask changes nothing. It matters in two situations: missing values, and batches of series with different lengths. Here is a small batch with both:

@code c1_mask

@out c1_mask

@dg mask | The missing value in series 1 and the left padding of the shorter series 2 become PAD tokens with mask 0. Everything else, including EOS, has mask 1.

Inside T5, every False entry adds a huge negative number to the attention scores of its position before the softmax, so its attention weight becomes 0. No token of the encoder and no step of the decoder ever looks at a PAD token. The PAD token still keeps its slot, though: in series 1, the value after the gap is still two steps away from the one before it. The scale ignores missing values as well: it is the mean absolute value of the five observed values of series 1.

The tokenizer is no magic. Let's rebuild it in a few lines:

@code c1_bins

@out c1_bins

That's it already. There are 4,093 bin centers $c_1, \ldots, c_{4093}$, evenly spaced from $-15$ to $15$. The bin edges lie halfway between neighboring centers, and $\tilde{x}_i$ gets the token $z_i = 2 + k$ if $c_k$ is the closest center. A scaled value of 0 becomes token 2049, and since our values are positive and around $\tilde{x}_i \approx 1$, our tokens all sit a bit above that, between about 2100 and 2350.

**Note:** The paper speaks of 4,094 bins. In the code, ordinary values use 4,093 centers and the first possible token is 3, so the tokenizer never produces token 2. This does not matter in practice, but it is the kind of thing you only find in the code.

How much do we lose by rounding to bin centers? One bin is 0.0073 wide in scaled units, so the worst rounding error is half of that, times $s$:

@code c1_roundtrip

@out c1_roundtrip

About one thousand passengers at most, out of several hundred thousand. Fine for this series. But you can already see two weaknesses of quantization:

1. **Range.** Everything above $15 s$ lands in the last bin. A series that is usually small and suddenly explodes cannot be represented.
1. **Precision.** A series with a large level and tiny movements, like 1000.0, 1000.3, 999.8, ..., has $s \approx 1000$, and all its values fall into one or two bins. The movements are invisible to the model.

### Step 3: The Language Model

From now on, T5 sees nothing but integers between 0 and 4095. It does not know that they came from a time series at all. The **encoder** turns the 145 tokens into 145 vectors of size $d_\text{model} = 512$:

@code c1_encode

@out c1_encode

The **decoder** then produces the forecast token by token. Given the encoder output and the tokens forecast so far, it outputs one score (a logit) per token in the vocabulary, and a softmax turns them into probabilities. Let us look at the very first forecast step, January 1961:

@code c1_next

@out c1_next

So, the output of one decoder step has the shape (batch, steps, vocabulary) = (1, 1, 4096): a full probability distribution over all 4,096 bins. The model believes that January 1961 brings about 436 to 444 thousand passengers, with roughly 10% probability for each of the five most likely bins. This is a forecast distribution for free, we did not have to ask for it.

We can also turn it into an interval. Collect the most probable tokens until they cover 80% of the probability:

@code c1_interval

@out c1_interval

@fig c1_dist | The probabilities of Chronos for January 1961, bin by bin. The highlighted bins are the most probable ones and hold 81% of the probability.

Eleven tokens are enough, and they are neighbors, from 2258 to 2268. So Chronos says that January 1961 has between about 430 and 450 thousand passengers with 80% probability. For this first step, we need no sampling: the decoder gives us the exact distribution. Later steps depend on the tokens chosen before, and that is where sampling comes in.

**Note:** The model is a classifier. It has no idea that token 2262 is close to token 2263, it has to learn from data that neighboring tokens behave alike. The authors call this "regression via classification".

### Training

Training is ordinary language model training. A training example is a window of a series: $C$ values of context, followed by $H = 64$ values that the model should forecast. Both are scaled with the same $s$ from the context and turned into tokens: $z_1, \ldots, z_C$ for the context and $z_{C+1}, \ldots, z_{C+H}$ for the future, each followed by an EOS token. We call the future EOS $z_{C+H+1}$. The loss is the **cross-entropy** of the future tokens:

$$\mathcal{L} = -\frac{1}{H+1} \sum_{h=1}^{H+1} \log p_\theta\left(z_{C+h} \mid z_{1:C},\, z_{C+1:C+h-1}\right).$$

In words: for every future step $h$, take the probability that the model assigns to the true token, given the whole context and all true future tokens before step $h$ (this is called *teacher forcing*), take the log, and average over the $H + 1 = 65$ future tokens. Here, $p_\theta$ is the model with its parameters $\theta$. Missing values get the label $-100$, which the loss skips.

Let us compute it for one window of our series, with the first 80 months as context and the next 64 months as labels:

@code c1_loss

@out c1_loss

The labels hold one token per future step: 64 values plus the EOS, so 65. The logits hold, for each of these 65 steps, a score for every one of the 4,096 tokens. Think of them as a table:

@dg logits | The logits as a table of future steps and token ids. The labels pick one cell per row, the true token. The marked numbers are its probabilities after the softmax.

If you do not trust the library, here is the same number by hand:

@code c1_loss_manual

@out c1_loss_manual

Nice! A loss of 3.6 means that the model gives the true token a probability of around $e^{-3.6} \approx 3\%$ on average. That sounds low, but remember that there are 4,096 tokens, and neighboring tokens are almost equally good.

### The Training Data

Now, let us talk about the data. Text language models are trained on the internet, but there is no internet of time series. The authors collected 28 public datasets with about 890,000 series and 84 billion observations from energy, transport, retail, weather and more [2]. That is a lot, but far from internet scale. So they made up more, in two ways.

**KernelSynth** creates series from scratch with Gaussian processes. It picks up to five kernels from a bank of periodic, linear, smooth, constant and noise kernels, glues them together with random $+$ or $\times$, and draws one random function from the resulting Gaussian process. Adding a periodic kernel to a linear one gives a trend plus seasonality, multiplying them gives a seasonality that grows with the trend. My condensed version of the [official script](https://github.com/amazon-science/chronos-forecasting/blob/main/scripts/kernel-synth.py) (which has a larger kernel bank):

@code kernelsynth

@out kernelsynth

**TSMixup** takes up to three random series from randomly chosen datasets, scales each one by its mean absolute value, and adds them up with random weights. The weights come from a Dirichlet distribution, so they are positive and sum to 1. Here is my condensed version of Algorithm 1 from the paper, with a small pool of KernelSynth series:

@code tsmixup

@out tsmixup

This one mixed two series with weights 0.39 and 0.61, over a length of 980 steps. Mixing creates new patterns, like a seasonal series on top of a trend, that no single dataset contained.

@fig synth | Three series from KernelSynth and one from TSMixup, which mixed series from the same pool. None of them are real data.

The final mix was 10 million TSMixup series and 1 million KernelSynth series, sampled 9:1. The ablations in the paper show that about 10% synthetic data worked best, while more tended to make the models worse. The models were trained for 200,000 steps with batches of 256 windows, using AdamW with a learning rate of 0.001 that decays linearly to zero, starting from random weights, not from a pretrained text T5.

### Inference

To forecast, Chronos does what every language model does: it **samples**. It draws a token from the distribution above (by default only among the 50 most likely tokens, so-called top-k sampling), appends it, runs the decoder again, draws the next token, and so on, $H$ times. Then it maps each token $2 + k$ back to the value $c_k \cdot s$. One such run gives one possible future, a *sample path*. Chronos draws 20 of them by default:

@code c1_predict

@out c1_predict

The output has the shape (batch, samples, $H$) = (1, 20, 24). We take the median over the 20 paths as the point forecast, as the paper does (the library's `predict_df` reports their mean instead), and other quantiles, like the 10% and 90% quantiles, give the prediction interval.

@fig c1_forecast | 20 sample paths of Chronos for the 24 months after 1960, their median and the band between their 10% and 90% quantiles.

What about forecasts longer than the 64 steps the model was trained for? Chronos then appends the median of the first 64 steps to the context and forecasts the next 64 steps from there.

@dg longh | Chronos forecasts beyond 64 steps in blocks: the median of the 20 sample paths becomes part of the context for the next block.

### What Chronos Cannot Do

Chronos works surprisingly well for a model that has no idea what time is. But its design has some clear limits:

1. **One series at a time.** It is univariate, it cannot forecast several related series jointly, and it cannot use covariates like prices or holidays.
1. **Slow.** Every future step needs one decoder pass, run on all 20 sample paths at once.
1. **Short memory.** It reads at most 512 values. For hourly data, that is three weeks.
1. **Quantization.** Range and precision are limited, as we have seen.

Each of the following models fixes some of these points. Let us start with speed.

## Chronos-Bolt: Patches and Quantiles

Chronos-Bolt arrived in late November 2024 with only a blog post [3], a week later, and no paper, so the code [4] is our main source here. It keeps the T5 encoder-decoder but changes the input and the output completely:

1. **Input:** instead of one token per value, the encoder reads one vector per **patch** of 16 consecutive values. No more quantization.
1. **Output:** instead of sampling token by token, the decoder runs **once** and outputs **9 quantiles for all 64 future steps** in one go.

According to the authors, this makes it up to 250 times faster and 20 times more memory-efficient than Chronos of the same size, and more accurate on top. Let us load the small Bolt model:

@code bolt_load

@out bolt_load

### From Values to Patch Embeddings

Bolt does not use mean scaling but **standardization** with the mean $\mu$ and the standard deviation $\sigma$ of the context:

$$\tilde{x}_i = \frac{x_i - \mu}{\sigma}.$$

Then it cuts the context into $N = \lceil C / P \rceil$ patches of $P = 16$ values. If $C$ is not a multiple of 16, it pads on the left with missing values.

@fig patches | The same 144 months as tokens. Chronos reads one token per value, Bolt one token per patch of 16 values.

Next to each patch goes a **mask** of 16 zeros and ones that says which values were observed, and missing values are set to 0. Patch and mask are concatenated into one vector of length $2P = 32$, which a small **residual block** maps to $d_\text{model} = 512$:

$$e = W_2\, \text{ReLU}(W_1 u) + W_r u.$$

Here, $u \in \mathbb{R}^{32}$ is the concatenated patch and mask, $W_1 \in \mathbb{R}^{2048 \times 32}$ and $W_2 \in \mathbb{R}^{512 \times 2048}$ form a little MLP with one hidden layer of size $d_\text{ff} = 2048$, and $W_r \in \mathbb{R}^{512 \times 32}$ is the linear residual connection (biases omitted).

@dg resblock | Patch and mask become one vector u of 32 numbers. The residual block sends it through a small MLP and a linear shortcut and adds the results.

Let's do it step by step on our 144 values, which are exactly 9 patches:

@code bolt_shapes

@out bolt_shapes

So, the patch tensor has the shape (batch, patches, 16), the features (batch, patches, 32), and the embeddings (batch, patches, 512). Compared to Chronos, the sequence the transformer has to read shrank from 145 tokens to 9 vectors. Attention costs grow quadratically with the sequence length, so this, together with the single decoder pass we see next, explains the speed-up, and it is also why Bolt can read a context of 2,048 values instead of 512.

### Encoder, Decoder and the Quantile Head

The encoder gets one more input: a learned **[REG] token** appended after the last patch. It carries no data, but the other tokens and the decoder can attend to it. Bolt does not document why it is there, but the Chronos-2 paper gives a reason [5]: the weights of an attention head sum to 1, so a head that finds nothing useful in the patches needs a harmless place to put its weight, an *attention sink*.

Then comes the trick that makes Bolt fast. The decoder does not generate anything step by step. It gets a single start token and runs exactly once, cross-attending to the encoder output. Its one output vector goes through another residual block that maps 512 numbers to $9 \times 64 = 576$ numbers: 9 quantiles for each of the 64 steps.

@dg bolt | Chronos-Bolt: 16 values plus their mask become one patch embedding, the T5 encoder reads all patches plus [REG], the decoder runs once, and a residual block outputs 9 quantiles for 64 steps.

Here are the shapes of the encoder output, the decoder output and the head:

@code bolt_encode

@out bolt_encode

The 576 numbers are reshaped to (batch, 9, 64), and finally Bolt undoes the standardization with $\mu$ and $\sigma$. Forecasting 24 months takes one forward pass:

@code bolt_predict

@out bolt_predict

For January 1961, Bolt predicts a 10% quantile of 422 thousand passengers, a median of 449 thousand, and a 90% quantile of 471 thousand. So with 80% probability, January 1961 has between 422 and 471 thousand passengers. No sampling, no randomness: run it twice, you get the same numbers.

One pass gives 64 steps. As a table, its output has one row per quantile level and one column per step, back in passengers:

@dg boltgrid | The output of one Bolt pass: 9 quantile levels times 64 steps. Column h = 1 holds the 9 numbers for January 1961 from above.

Each cell is a statement about one future month. The cell in row 0.9 and column h = 1 says: with 90% probability, January 1961 has at most 471 thousand passengers. Read the rows over time, and they become 9 lines:

@fig bolt_fan | All outputs of one Bolt pass: 9 quantile lines for 64 months. Each column holds the 9 quantiles of one month, each line one quantile level.

### Training with the Quantile Loss

How do you train a model to output quantiles? With the **quantile loss**, also known as the pinball loss. For a true value $y$, a predicted quantile $q$, and a quantile level $\tau \in (0, 1)$:

$$\rho_\tau(y, q) = 2\, \big| (y - q) \, (\mathbb{1}[y \le q] - \tau) \big|.$$

Here, $\mathbb{1}[y \le q]$ is 1 if the true value is below the prediction and 0 otherwise. The factor 2 is a convention from the Bolt code. It does not change the best $q$, but it makes the loss for $\tau = 0.5$ the plain absolute error $|y - q|$. Without the absolute value, the loss reads:

$$\rho_\tau(y, q) = \begin{cases} 2\tau\,(y - q) & \text{if } y > q, \\ 2(1 - \tau)\,(q - y) & \text{if } y \le q. \end{cases}$$

The first case is a prediction that is too low, the second one that is too high. For $\tau = 0.9$, predicting too low costs nine times more than predicting too high. So the best $q$ is high enough that only 10% of true values lie above it, which is exactly the 90% quantile. For $\tau = 0.5$, both errors cost the same, and you get the median.

For Bolt, every cell of its $9 \times 64$ output table is one such prediction $q$ with its own $\tau$, and it gets its loss against the true value of its column. Over many training windows, a row-0.9 cell is pushed up whenever the truth lies above it, nine times as hard as it is pushed down when the truth lies below it, until about 90% of the truths fall below it. That is how a row learns to be the 90% quantile.

Bolt computes this loss in the standardized space, for each of the 9 levels $\tau_1 = 0.1, \ldots, \tau_9 = 0.9$ and each of the 64 future steps, and the code combines them like this:

@code bolt_loss

@out bolt_loss

And here is the same number by hand:

@code bolt_loss_manual

@out bolt_loss_manual

**Note:** The comments in the code say "mean over prediction horizon" and "sum over quantile levels", but the code does it the other way around: it averages over the 9 quantiles and sums over the 64 steps. My manual computation reproduces what the code does. Since this only multiplies the loss by the constant $64/9$, it does not change what the model learns.

What was Bolt trained on? The blog only says "nearly 100 billion time series observations", without more details.

### Forecasting Further Than 64 Steps

Bolt outputs 64 steps per forward pass. For longer horizons, the pipeline has to call the model again. Chronos appended only the median to the context. Bolt keeps all 9 quantile paths:

1. The first pass outputs 9 quantile paths for steps 1 to 64, one per level $0.1, \ldots, 0.9$.
1. Bolt makes 9 copies of the context and appends a different path to each copy: the first copy gets the 10% path, the second the 20% path, and so on.
1. It forecasts steps 65 to 128 for all 9 contexts in one batch. Each context gives 9 quantile paths again, so there are $9 \times 9 = 81$ paths.
1. For each step separately, it takes the 81 values of this step and computes their empirical 10%, 20%, ..., 90% quantiles. These are the 9 outputs for this step.

The code calls this a heuristic: the 81 values are treated as if they were samples, although they are quantiles of 9 different forecasts. Beyond 128 steps, this repeats: each of the 9 contexts gets its quantile of the 81 paths appended, and so on.

@dg boltlong | Bolt forecasts beyond 64 steps by appending each of its 9 quantile paths to the context separately. The 9 forecasts give 81 paths, which are reduced to 9 quantiles again.

We can rebuild steps 65 to 128 by hand and compare with what `predict` returns for a horizon of 128:

@code bolt_long

@out bolt_long

Same numbers. For step 65 (May 1966), the 9 quantiles of the 81 paths range from 534 to 846. If we only append the median path, as Chronos would, they range from 670 to 713 only. The 9 contexts disagree about the first 64 months, and Bolt carries this disagreement into the next ones.

### What Bolt Cannot Do

Let us go back to the list of Chronos limits. Bolt fixes three of them:

1. It is fast. The decoder runs once and outputs all 64 steps, instead of once per step and sample path.
1. It remembers more. It reads up to 2,048 values instead of 512. For hourly data, that is almost three months.
1. It is not quantized. It reads and outputs real numbers, so there are no bins that limit range and precision.

But the first point is still there: Bolt reads **one series at a time**. It cannot forecast related series jointly, and it cannot use covariates. If you know that next week's price drops or that Monday is a holiday, Bolt has no way to hear about it. This is what Chronos-2 fixes.

## Chronos-2: Groups of Series

Chronos-2 [5] (October 2025) is where the family gets out of the univariate corner. It can forecast several targets jointly (**multivariate forecasting**), use **past-only covariates** (known only up to today) and **known future covariates** (like a planned price, a holiday, or a weather forecast), numeric and categorical, all zero-shot. And it can let unrelated series of a batch learn from each other, called **cross-learning**.

To make this possible, Chronos-2 throws away the decoder and adds one new kind of layer to the encoder: **group attention**.

### The Input Format

Let us take real data: the daily bike rentals of Capital Bikeshare in Washington, D.C., from the [UCI Bike Sharing dataset](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) by Fanaee-T and Gama [6], licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It covers 2011 and 2012, with the calendar and the weather of every day. We cut two windows out of it, one ending on December 31, 2012, and one a year earlier. Let us load the data and the model:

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

The covariates reduce the error by about 13%, from 1,914 to 1,674. That is less than you might hope, and the plot shows why. Around Christmas, the rentals collapse, down to 441 on December 26, a day with rain or snow. The forecast with covariates dips on Christmas Day and on December 26, because `holiday` and `weather` say so. But it has no idea that the whole week between Christmas and New Year is quiet, because no column says so. Covariates only help with what is in them. Keep this in mind, we will come back to it in Chronos-3.

But what does the model itself get as input? Three tensors. Let us build them for the 2012 window.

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

@dg patch | The first context patch of the rentals of 2012. The 120 days are padded on the left to 128, so steps 1 to 8 are padding: value 0 and mask 0. Steps 9 to 16 are the first 8 days, already standardized and arcsinh-transformed. A residual block turns the 48 numbers into a vector of size 768. At the bottom, the same patch is drawn as one cell, the way the token grids below show every patch.

The new part are **future patches**. After the context patches and the [REG] token, Chronos-2 appends $\lceil H / 16 \rceil$ more patches for the forecast window. So [REG] gets a second job here: it separates the context patches from the future patches. Their values are the known future covariates (or 0), normalized like the context, their mask says what is known, and their time encodings are $0, 1, 2, \ldots$ divided by 8192. The residual block embeds them exactly like the context patches. Let us watch the shapes with hooks:

@code c2_shapes

@out c2_shapes

Let us go through these lines from top to bottom:

1. `input_patch_embedding` is a residual block, and it runs twice with the same weights: first on the 8 context patches of each row, then on the 1 future patch. Each patch of 48 numbers becomes a vector of size $d_\text{model} = 768$. Why 8 context patches? 120 is not a multiple of 16, so Chronos-2 pads the 120 days on the left with 8 NaNs to 128 = 8 × 16 values, and the mask marks the padding as missing.
1. Between the context patches and the future patch sits the [REG] token. It is not a patch, but a learned vector of size 768, so it does not go through the residual block. This gives 8 + 1 + 1 = 10 tokens per row, and the `encoder` turns the (6, 10, 768) tokens into new (6, 10, 768) tokens.
1. `output_patch_embedding` is a second residual block with its own weights. It only gets the last token of each row, the future patch, and turns its 768 numbers into 336 = 21 × 16 numbers. The 1 in (6, 1, 768) is the number of future patches, $\lceil H / 16 \rceil$ in general, and the output block gets one token per future patch. With $H = 24$, for example, there would be 2 future patches, 11 tokens per row, and an output of shape (6, 21, 32).
1. These 336 numbers are reshaped into a table of 21 quantile levels × 16 steps, and the standardization and the $\text{arcsinh}$ are undone. So the output (6, 21, 16) means: for each of the 6 rows, 21 quantiles for each of the 16 steps of the future patch, in the original units. We only asked for 14 steps and only care about the `rentals` row, so the pipeline later keeps the first 14 steps of row 0.

Both residual blocks have the same simple form: a linear layer, an activation and another linear layer, plus a linear skip connection from the input to the output.

@dg arch | The Chronos-2 forward pass for the 2012 window, with the shapes from our hooks. The same input residual block embeds the context patches and the future patch, the [REG] token is a learned vector. The output residual block only sees the last token of each row.

### Time Attention and Group Attention

Each of the 12 encoder blocks (of the 120M model) has three layers:

1. **Time attention**: ordinary self-attention along each row, with rotary position embeddings (RoPE). A patch of the rentals can look at all other patches of the rentals. Since it is an encoder, the future patches look at the past and vice versa.
1. **Group attention**: self-attention along the **batch axis**. At each position $t$, the token of row $i$ looks at the tokens of all rows $j$ at the same position $t$, but only if row $j$ is in the same group: $g_i = g_j$. Here, a rentals patch can look at the `holiday`, `workingday`, `weather`, `temp` and `casual` patches of the same days.
1. A **feed-forward** layer.

Let us look at real attention weights. I put both windows into one batch, 12 rows with the group ids 0 and 1, ran the model with `output_attentions=True`, and picked one token: the future patch of the rentals of 2012. Click through the steps to see its time attention and its group attention in the first encoder block.

@dg c2att | The tokens of the 2012 window and the attention weights of its rentals future patch in the first encoder block, averaged over the 12 heads. The 2011 window is folded into one row. In time attention, the future patch puts the most weight on [REG] (0.29) and on the last context patches. In group attention, it looks mostly at itself (0.36) and at the future patch of `casual` (0.27), which starts with exactly the same input: no values, mask 0. The 2011 window gets exactly 0.

Technically, group attention is just a transpose: the hidden states of shape (rows, time, $d$) are flipped to (time, rows, $d$), so that standard attention runs over the rows, with a mask that blocks rows from other groups. Group attention uses no position encoding at all, because rows have no natural order. Swap the `holiday` and the `workingday` row, and the forecast stays the same.

I think this is the neatest part of Chronos-2: information flows from the known calendar and weather of the next days (the future patches of `holiday`, `weather` and so on) to the rentals of the next days (the `rentals` future patch) through group attention, and from past rentals to future rentals through time attention. The past-only `casual` takes a detour. Its future patch starts empty, but time attention runs first in each block and fills it with what the past casual users tell it. Then group attention passes this on to the future rentals. After 12 rounds of this, the future patches of the target have collected information from every token of their group.

@dg c2flow | How information spreads through the tokens, starting from one token: the casual users of patch $c_3$. Darker cells got it earlier. Each encoder block runs time attention first, then group attention. We follow only the path to the future rentals; the information also spreads to the other cells of the 2012 window. The 2011 window never gets anything.

### The Output

Only the last $\lceil H / 16 \rceil$ positions of each row are used. A residual block maps each of their vectors to $21 \times 16$ numbers, 21 quantiles for each of the 16 steps of the patch. The 21 levels are 0.01, 0.05, 0.1, 0.15, ..., 0.9, 0.95, 0.99. The small 28M model uses a coarser grid of 13 levels. After undoing $\text{arcsinh}$ and the standardization, the model outputs (rows, 21, 16), so a forecast for every row, also for the covariates. The pipeline just throws away the forecasts of the covariates and cuts the steps to $H$.

The horizon is flexible: by default, Chronos-2 attaches up to 64 future patches, which makes 1,024 steps in one forward pass. For longer horizons, the pipeline uses the same trick as Bolt, with a few twists:

1. It makes 9 copies of every row and appends the 10%, 20%, ..., 90% quantile path of the first forecast to them, one path per copy. This happens for all rows, the covariates included, because the model forecasts every row. Where a known future covariate has its true values, they replace the forecast.
1. The group ids are shifted so that each quantile level forms its own group: the 10% copy of the target only sees the 10% copies of the covariates, not the 20% ones.
1. Each of the 9 contexts outputs 21 quantiles, so there are $9 \times 21 = 189$ values per step. Bolt treated its 81 values as equally likely. Chronos-2 gives each value a weight instead: the probability mass of its context's level times the probability mass of its own level, where the mass of a level is about the width of the interval around it ($(q_{i+1} - q_{i-1}) / 2$, with $q_0 = 0$ and $q_{n+1} = 1$). From these weighted values, it computes the 21 output quantiles of each step.

After each round, the context is cut to its last 8,192 values, the longest context that Chronos-2 can read. This repeats until the horizon is covered.

### Training Chronos-2

Remember that the model always works on entire rows. In training, just like in inference, every row of the batch gets its future patches, and the model forecasts all of them: the targets, the known future covariates and the past-only covariates. But only the forecasts of the targets enter the loss. The other forecasts are computed and then simply ignored.

The loss is the quantile loss from before, in the normalized space, summed over the 21 levels, averaged over the forecast steps (masked steps count as zero), and averaged over all rows of the batch.

One important detail: the loss only counts steps where the true future value is given and was not known to the model. Known future covariates are masked out, because their future is part of the input. The future patch of the `holiday` row already holds the holidays of the next days, so the model could just copy them to the output and learn nothing. In the training code of the repository, which is also what fine-tuning uses, the true future of every covariate row is set to NaN, so past-only covariates like `casual` are masked out as well. We only learn to forecast the targets. Here is the loss for our 2012 window:

@code c2_loss

@out c2_loss

So, what about the training data? The real data is a selection of the Chronos and GIFT-Eval [7] pretraining corpora, all **univariate**. Real data with useful covariates is rare, so multivariate and covariate tasks were trained **entirely on synthetic data** [5]. The authors generate univariate series with AR models, ETS models, KernelSynth and TSI, which combines random trend, seasonality and irregularity components. For univariate training, they add TCM, which samples series from random temporal causal graphs. For the multivariate tasks, they apply **multivariatizers** that introduce dependencies between them: either at the same time step (one series is a transformation of others) or over time (one series leads the other, or they are cointegrated). A random subset of the resulting series is then declared to be known covariates.

Training ran in two stages, first with a context of 2,048 values and few output patches, then with a context of 8,192 values and more output patches. The number of output patches is sampled per batch. Optimizer settings, steps and batch sizes are not published.

### Cross-Learning

The group ids give us one more option. What if we put **all** series of a batch into one group, even unrelated ones? Then a new product with three weeks of history can look at the sales of 100 similar products in the same batch. That is cross-learning, a bit like few-shot prompting for language models. In Chronos-2, it is opt-in with `cross_learning=True` and off by default, since it makes the forecast of one series depend on what else is in its batch.

## Chronos-3: Steering with Text

And so we arrive at Chronos-3 (December 2026), the newest model. There is no paper yet, only a blog post [8], a website and the code, so I describe what the released code does.

The headline feature is steering the forecast with text, but quite a lot more changed under the hood. Let us first see what stays.

### What Stays the Same

Chronos-3 takes the same inputs as Chronos-2 (rows of series with group ids and future covariates), uses the same patches of 16 values with time encoding, values and mask, the same standardization plus $\text{arcsinh}$, the same [REG] token, the same layout of the encoder blocks with time attention, group attention and a feed-forward layer, and the same masked quantile loss. If you understood Chronos-2, you understand most of Chronos-3. One small difference: the time encoding is still divided by 8192, but with a context of 32,768 values, it now reaches down to $-4$.

What changed: it comes in five sizes, reads up to 32,768 values, and outputs 103 quantiles. Here are the five sizes, read from their configs:

@code c3_sizes

@table c3_sizes | The five sizes of Chronos-3, read from their configs. According to the repository, they range from 25M (tiny) to 1.5B (large) parameters.

### What Changes Inside the Model

Let's load the mini model with 46M parameters, which runs fine on a CPU:

@code c3_load

@out c3_load

#### 103 Quantiles That Never Cross

Chronos-2 and Bolt output each quantile independently, so nothing in the network prevents the 60% quantile from lying below the 50% quantile. Their pipelines simply sort the quantiles afterwards. Chronos-3 makes the network itself monotone, by construction. Let us build its formula step by step.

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

#### Attention Changes

The layers were modernized: SiLU instead of ReLU as the activation, normalized queries and keys (QK-norm), and attention logits that are scaled with a learned multiple of the logarithm of the number of keys a query sees, so that attention does not get flatter in long sequences or large groups.

And group attention got a position encoding after all, a learned one: from the context of each series, the model computes a set of angles per attention head, and it rotates the queries and keys of group attention by it, like RoPE does over time. The attention between two series then depends on the difference of their angles. So in Chronos-3, group attention can tell series apart by what their history looks like, not only by their current patch.

**Note:** These architecture details come from reading the released code. As long as there is no paper, take my interpretation of their purpose with a grain of salt.

#### Forecasting Sums, Maxima and Minima

Imagine a product that sells about one unit per week, on a random day. The median of each day is 0, so the sum of the daily medians is 0, but the median weekly sum is 1. Quantiles do not add up. Chronos-3 has an **aggregation head** that directly forecasts the quantiles of the sum, the maximum or the minimum over any set of forecast steps. It starts from the aggregates of the per-step quantiles and adds a correction that it computes with two attention layers over the forecast tokens. It is trained with the same quantile loss against the true mean (the sum is just the mean times the number of steps), maximum and minimum, and this loss is added to the per-step loss.

Let us go back to the bike data from the Chronos-2 section and forecast the total rentals of the two weeks before Christmas 2012, December 4 to 17, from the 120 days before them and with the same covariates. I leave out the Christmas weeks on purpose: as we saw, nothing in the covariates explains them, and that is a different problem. Here is the code:

@code c3_aggregate

@out c3_aggregate

Let us read this output line by line. The question is: how many bikes will be rented in these 14 days in total?

The medians first. Adding up the 14 daily medians gives 72,759, and the aggregation head says the median of the total is 71,508. The two are close here, and both are close to the true total of 72,079.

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

The example from the official notebook: the CPU demand of a cloud deployment, every 5 minutes. The series comes from the [Microsoft Azure Public Dataset V2](https://github.com/Azure/AzurePublicDataset/blob/master/AzurePublicDatasetV2.md) [9], licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and the Chronos team added a simulated failover to it: on January 27, 2019, the traffic moves to another region and drops to almost zero. A note says that the traffic will come back on January 31 at 12:00, over about three hours. Let us load it:

@code c3_text_data

@table c3_text_data

The context holds a single series, `failover`, with the CPU demand (`target`) every 5 minutes from January 10 to January 30, 2019. That is 21 days with 288 steps each, so 6,048 rows, and 3 columns: the id, the timestamp and the target. The last values are around 1.4, because the traffic is gone since the failover. We forecast the next 576 steps, which are 48 hours: January 31 and February 1.

The text goes through two steps.

First, an LLM (in the examples, Claude on Amazon Bedrock) reads the free text together with the timestamps and some statistics of the series, and translates it into **statements**. A statement has a type out of 11 (`spike`, `jump`, `level_shift`, `mean_trend`, `seasonality`, `volatility_burst`, `censor`, and so on), a sentence in a fixed style that the model was trained on, and the steps where it happens, counted from the forecast start. It can also carry values the series will reach, a period, or a floor and a ceiling. Because this step needs AWS credentials, let us write the statement by hand. I copied it verbatim from the official notebook, so the sentence was generated by the LLM there, not written by me:

@code c3_statement

The traffic drops 1,152 steps (4 days) before the forecast starts and comes back 144 steps (12 hours) into the forecast window, over 36 steps (3 hours).

Then the statement enters the model in two ways:

1. The text tokens say what happens. A frozen text embedding model (Qwen3-Embedding-0.6B [10]) turns the sentence into a handful of vectors (at most 41). They are put in front of the patches of the series as extra tokens, so time attention can read them.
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

The per-step loss is the same masked quantile loss as in Chronos-2, now summed over 103 levels, plus the aggregation loss. The real training data comes from 77 public sources [11], from cloud traces and energy markets to official statistics and weather, with a cutoff on January 15, 2025, and the series of the fev-bench [12] and TIME [13] benchmarks removed.

But where do you get millions of time series with *accurate text descriptions*? You do not, so the Chronos team made them up again. Their generators inject events like spikes, level shifts and trends into series and describe each event with a text template. Since the text is generated from the same record as the event, it is true by construction. Training steps, batch sizes and the share of synthetic data are not published yet, and fine-tuning is not supported so far.

How well does it work? According to the blog, Chronos-3 Large ranks first on the fev-bench, GIFT-Eval and TIME benchmarks, Chronos-3 Base beats Chronos-2 on 90% of the tasks, and the text reduces the error by about 30% on average on their text benchmark.

## The Chronos Family Side by Side

Let's put everything together:

@table _features | What each Chronos model reads, outputs and supports. For Chronos-2, the output is that of the 120M model.

## Conclusion

In this article, we have seen how the Chronos models work, from the inside. The original **Chronos** turns values into tokens with mean scaling and 4,093 bins, and trains an unchanged T5 language model with cross-entropy to predict the next token. **Chronos-Bolt** replaces tokens with patches of 16 values and sampling with a single decoder pass that outputs 9 quantiles for 64 steps, trained with the quantile loss. **Chronos-2** drops the decoder, appends future patches that carry known covariates, and adds group attention, which lets the rows of a group, targets and covariates, exchange information. And **Chronos-3** grows this design into 103 non-crossing quantiles, forecasts of sums, maxima and minima, and text steering, where statements enter the model as text tokens and as position rows.

All four models have two things in common. First, the core is always a standard transformer. What changes from model to model is how the data goes in and comes out. Second, the real data is never enough, so the models rely on synthetic data: TSMixup and KernelSynth for Chronos, multivariatizers for Chronos-2, and text-annotated synthetic events for Chronos-3.

The synthetic data also shows the limits. The models learn general patterns from a mix of real and synthetic series, not the quirks of your data. So a pretrained model is not automatically better than a simple model that you fit yourself, especially for short histories. But if you have many series, covariates, or knowledge that only exists as text, the Chronos models are worth a try. Just compare them with a simple baseline on your own data first.

## References

[1] G. E. P. Box, G. M. Jenkins and G. C. Reinsel, Time Series Analysis: Forecasting and Control (1994), Prentice Hall

[2] A. F. Ansari et al., [Chronos: Learning the Language of Time Series](https://arxiv.org/abs/2403.07815) (2024), Transactions on Machine Learning Research

[3] A. F. Ansari et al., [Fast and accurate zero-shot forecasting with Chronos-Bolt and AutoGluon](https://aws.amazon.com/blogs/machine-learning/fast-and-accurate-zero-shot-forecasting-with-chronos-bolt-and-autogluon/) (2024), AWS Machine Learning Blog

[4] Amazon Science, [chronos-forecasting](https://github.com/amazon-science/chronos-forecasting) (2024), GitHub, and the [Chronos website](https://chronos-ts.ai/)

[5] A. F. Ansari et al., [Chronos-2: From Univariate to Universal Forecasting](https://arxiv.org/abs/2510.15821) (2025), arXiv:2510.15821

[6] H. Fanaee-T and J. Gama, [Event labeling combining ensemble detectors and background knowledge](https://doi.org/10.1007/s13748-013-0040-3) (2013), Progress in Artificial Intelligence

[7] T. Aksu et al., [GIFT-Eval: A Benchmark For General Time Series Forecasting Model Evaluation](https://arxiv.org/abs/2410.10393) (2024), arXiv:2410.10393

[8] The Chronos team, [Introducing Chronos-3: Steering forecasts with natural language](https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language) (2026), Amazon Science

[9] E. Cortez et al., [Resource Central: Understanding and Predicting Workloads for Improved Resource Management in Large Cloud Platforms](https://dl.acm.org/doi/10.1145/3132747.3132772) (2017), SOSP

[10] Y. Zhang et al., [Qwen3 Embedding: Advancing Text Embedding and Reranking Through Foundation Models](https://arxiv.org/abs/2506.05176) (2025), arXiv:2506.05176

[11] Amazon, [Chronos-3 training data](https://huggingface.co/amazon/chronos-3-mini/blob/main/TRAINING_DATA.md) (2026), Hugging Face

[12] O. Shchur et al., [fev-bench: A Realistic Benchmark for Time Series Forecasting](https://arxiv.org/abs/2509.26468) (2026), NeurIPS

[13] Z. Qiao et al., [It's TIME: Towards the Next Generation of Time Series Forecasting Benchmarks](https://arxiv.org/abs/2602.12147) (2026), ICML
