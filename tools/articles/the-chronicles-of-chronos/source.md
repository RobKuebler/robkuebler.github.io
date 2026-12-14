Download a model, hand it the history of your time series, get a forecast. No training, no feature engineering, no hyperparameter tuning. That is the promise of **time series foundation models**, and one of the most popular families of them is **Chronos** from Amazon.

Chronos started in March 2024 as a plain language model that reads numbers as if they were words. Less than three years and four models later, its newest member Chronos-3 forecasts many series jointly, uses covariates such as prices or weather forecasts, and can even be steered with a sentence like "the traffic comes back on Thursday at noon".

@table _family | The Chronos family. Parameters as listed in the official repository.

Using any of them takes three lines of code. But what happens inside? In this article, I will show you how each Chronos model works, in quite some detail:

1. What data goes in, and in which format?
1. How is it processed, and what shapes do the tensors have along the way?
1. What comes out?
1. What happens during training, and what is the loss function?
1. Which features does each model support?

We will treat the transformer at the core of each model (T5 and friends) as a black box. Everything that makes the Chronos models distinct, however, we will look at closely, and we will do it with the real models and their real code from the [chronos-forecasting repository](https://github.com/amazon-science/chronos-forecasting). Every shape and number in this article comes from code that I ran on my laptop's CPU.

**Note:** You do not need to know much about transformers to follow along. If you know that a transformer turns a sequence of vectors into another sequence of vectors of the same length, you are good to go.

## The Running Example

For the first models, we use an old friend of every forecaster: the monthly number of airline passengers from 1949 to 1960 (in thousands). It is short, it has a trend and a yearly pattern, and the values are all positive.

@code data

@out data

So, our context consists of $C = 144$ values $x_1, \ldots, x_C$, and we want to forecast the next $H$ values $x_{C+1}, \ldots, x_{C+H}$. Keep $C$ and $H$ in mind, they will appear everywhere.

## Chronos: A Language Model for Numbers

The original Chronos [1] is built on a simple observation: a language model reads a sequence of tokens and predicts the next token. A forecaster reads a sequence of numbers and predicts the next number. So if we can turn numbers into tokens, we can just train a language model on time series and are done.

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

Why not standardize, i.e., subtract the mean and divide by the standard deviation? Because mean scaling keeps zeros at zero. For many series, zero has a meaning: no sales, no solar power at night. The authors wanted the model to see this.

### Step 2: Quantization

Now comes the language part. Chronos chops the interval $[-15, 15]$ into small bins of equal width and replaces each scaled value by the number of its bin. That number is the token. In code, the tokenizer does all of this for us:

@code c1_tokens

@out c1_tokens

The scale $s$ is 280.3 thousand passengers. Our 144 values became 145 tokens, because Chronos appends an end-of-sequence token (EOS, id 1) as a T5 encoder expects it. The other special token is PAD (id 0), which also stands for missing values.

The tokenizer is no magic. Let us rebuild it in a few lines:

@code c1_bins

@out c1_bins

That's it already. There are 4,093 bin centers $c_1, \ldots, c_{4093}$, evenly spaced from $-15$ to $15$. The bin edges lie halfway between neighboring centers, and $\tilde{x}_i$ gets the token $2 + k$ if $c_k$ is the closest center. A scaled value of 0 becomes token 2049, and since our values are positive and around $\tilde{x}_i \approx 1$, our tokens all sit a bit above that, between about 2100 and 2350.

**Note:** The paper speaks of 4,094 bins. In the code, ordinary values use 4,093 centers and the first possible token is 3, so token 2 is never produced. This does not matter in practice, but it is the kind of thing you only find in the code.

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

**Note:** The model is a classifier. It has no idea that token 2262 is close to token 2263, it has to learn from data that neighboring tokens behave alike. The authors call this "regression via classification".

### Training

Training is ordinary language model training. A training example is a window of a series: $C$ values of context, followed by $H = 64$ values that the model should forecast. Both are scaled with the same $s$ from the context and turned into tokens: $z_1, \ldots, z_C$ for the context and $z_{C+1}, \ldots, z_{C+H}$ for the future, each followed by an EOS token. We call the future EOS $z_{C+H+1}$. The loss is the **cross-entropy** of the future tokens:

$$\mathcal{L} = -\frac{1}{H+1} \sum_{h=1}^{H+1} \log p_\theta\left(z_{C+h} \mid z_{1:C},\, z_{C+1:C+h-1}\right).$$

In words: for every future step $h$, take the probability that the model assigns to the true token, given the whole context and all true future tokens before step $h$ (this is called *teacher forcing*), take the log, and average over the $H + 1 = 65$ future tokens. Here, $p_\theta$ is the model with its parameters $\theta$. Missing values get the label $-100$, which the loss skips.

Let us compute it for one window of our series, with the first 80 months as context and the next 64 months as labels:

@code c1_loss

@out c1_loss

If you do not trust the library, here is the same number by hand:

@code c1_loss_manual

@out c1_loss_manual

Nice! A loss of 3.6 means that the model gives the true token a probability of around $e^{-3.6} \approx 3\%$ on average. That sounds low, but remember that there are 4,096 tokens, and neighboring tokens are almost equally good.

#### The Training Data

The more interesting part is the data. Text language models are trained on the internet, but there is no internet of time series. The authors collected 28 public datasets with about 890,000 series and 84 billion observations from energy, transport, retail, weather and more [1]. That is a lot, but far from internet scale. So they made up more, in two ways.

**KernelSynth** creates series from scratch with Gaussian processes. It picks up to five kernels from a bank of periodic, linear, smooth, constant and noise kernels, glues them together with random $+$ or $\times$, and draws one random function from the resulting Gaussian process. Adding a periodic kernel to a linear one gives a trend plus seasonality, multiplying them gives a seasonality that grows with the trend. My condensed version of the [official script](https://github.com/amazon-science/chronos-forecasting/blob/main/scripts/kernel-synth.py) (which has a larger kernel bank):

@code kernelsynth

@out kernelsynth

**TSMixup** takes up to three random series from randomly chosen datasets, scales each one by its mean absolute value, and adds them up with random weights. The weights come from a Dirichlet distribution, so they are positive and sum to 1. Here is my condensed version of Algorithm 1 from the paper, with a small pool of KernelSynth series:

@code tsmixup

@out tsmixup

This one mixed two series with weights 0.39 and 0.61, over a length of 980 steps. Mixing creates new patterns, like a seasonal series on top of a trend, that no single dataset contained.

@fig synth | Three series from KernelSynth and one from TSMixup, which mixed series from the same pool. None of them was ever measured anywhere.

The final mix was 10 million TSMixup series and 1 million KernelSynth series, sampled 9:1. The ablations in the paper show that about 10% synthetic data worked best, while more tended to make the models worse. The models were trained for 200,000 steps with batches of 256 windows, using AdamW with a learning rate of 0.001 that decays linearly to zero, starting from random weights, not from a pretrained text T5.

### Inference

To forecast, Chronos does what every language model does: it **samples**. It draws a token from the distribution above (by default only among the 50 most likely tokens, so-called top-k sampling), appends it, runs the decoder again, draws the next token, and so on, $H$ times. Then it maps each token $2 + k$ back to the value $c_k \cdot s$. One such run gives one possible future, a *sample path*. Chronos draws 20 of them by default:

@code c1_predict

@out c1_predict

The output has the shape (batch, samples, $H$) = (1, 20, 24). The median over the 20 paths is the point forecast, and other quantiles, like the 10% and 90% quantiles, give the prediction interval.

@fig c1_forecast | 20 sample paths of Chronos for the 24 months after 1960, their median and the band between their 10% and 90% quantiles.

What about forecasts longer than the 64 steps the model was trained for? Chronos then appends the median of the first 64 steps to the context and forecasts the next 64 steps from there.

### What Chronos Cannot Do

Chronos works surprisingly well for a model that has no idea what time is. But its design has some clear limits:

1. **One series at a time.** It is univariate, it cannot forecast several related series jointly, and it cannot use covariates like prices or holidays.
1. **Slow.** Every future step needs one decoder pass, run on all 20 sample paths at once.
1. **Short memory.** It reads at most 512 values. For hourly data, that is three weeks.
1. **Quantization.** Range and precision are limited, as we have seen.

Each of the following models fixes some of these points. Let us start with speed.

## Chronos-Bolt: Patches and Quantiles

Chronos-Bolt arrived in November 2024 with only a [blog post](https://aws.amazon.com/blogs/machine-learning/fast-and-accurate-zero-shot-forecasting-with-chronos-bolt-and-autogluon/) [2] and no paper, so the code is our main source here. It keeps the T5 encoder-decoder but changes the input and the output completely:

1. **Input:** instead of one token per value, the encoder reads one vector per **patch** of 16 consecutive values. No more quantization.
1. **Output:** instead of sampling token by token, the decoder runs **once** and outputs **9 quantiles for all 64 future steps** in one go.

According to the authors, this makes it up to 250 times faster and 20 times more memory-efficient than Chronos of the same size, and more accurate on top.

@code bolt_load

@out bolt_load

### From Values to Patch Embeddings

Bolt does not use mean scaling but **standardization** with the mean $\mu$ and the standard deviation $\sigma$ of the context:

$$\tilde{x}_i = \frac{x_i - \mu}{\sigma}.$$

Then it cuts the context into $N = \lceil C / P \rceil$ patches of $P = 16$ values. If $C$ is not a multiple of 16, it pads on the left with missing values. Next to each patch goes a **mask** of 16 zeros and ones that says which values were observed, and missing values are set to 0. Patch and mask are concatenated into one vector of length $2P = 32$, which a small **residual block** maps to $d_\text{model} = 512$:

$$e = W_2\, \text{ReLU}(W_1 u) + W_r u.$$

Here, $u \in \mathbb{R}^{32}$ is the concatenated patch and mask, $W_1$ and $W_2$ form a little MLP with one hidden layer of size $d_\text{ff} = 2048$, and $W_r$ is the linear residual connection (biases omitted). Let us do it step by step on our 144 values, which are exactly 9 patches:

@code bolt_shapes

@out bolt_shapes

So, the patch tensor has the shape (batch, patches, 16), the features (batch, patches, 32), and the embeddings (batch, patches, 512). Compared to Chronos, the sequence the transformer has to read shrank from 145 tokens to 9 vectors. Attention costs grow quadratically with the sequence length, so this, together with the single decoder pass we see next, explains the speed-up, and it is also why Bolt can read a context of 2,048 values instead of 512.

### Encoder, Decoder and the Quantile Head

The encoder gets one more input: a learned **[REG] token** appended after the last patch, a summary slot the model can write into. Then comes the trick that makes Bolt fast. The decoder does not generate anything step by step. It gets a single start token and runs exactly once, cross-attending to the encoder output. Its one output vector goes through another residual block that maps 512 numbers to $9 \times 64 = 576$ numbers: 9 quantiles for each of the 64 steps.

@dg bolt | Chronos-Bolt: 16 values plus their mask become one patch embedding, the T5 encoder reads all patches plus [REG], the decoder runs once, and a residual block outputs 9 quantiles for 64 steps.

@code bolt_encode

@out bolt_encode

The 576 numbers are reshaped to (batch, 9, 64), and finally Bolt undoes the standardization with $\mu$ and $\sigma$. Forecasting 24 months takes one forward pass:

@code bolt_predict

@out bolt_predict

Bolt says that January 1961 has 422 thousand passengers with 10% probability or fewer, 449 thousand as the median, and 471 thousand or fewer with 90% probability. No sampling, no randomness: run it twice, you get the same numbers.

### Training With the Quantile Loss

How do you train a model to output quantiles? With the **quantile loss**, also known as the pinball loss. For a true value $z$, a predicted quantile $q$, and a quantile level $\tau \in (0, 1)$:

$$\rho_\tau(z, q) = 2\, \big| (z - q) \, (\mathbb{1}[z \le q] - \tau) \big|.$$

Here, $\mathbb{1}[z \le q]$ is 1 if the true value is below the prediction and 0 otherwise. Let us unpack it. If $z > q$ (we predicted too low), the loss is $2\tau (z - q)$. If $z \le q$ (too high), it is $2(1 - \tau)(q - z)$. For $\tau = 0.9$, predicting too low costs nine times more than predicting too high. So the best $q$ is high enough that only 10% of true values lie above it, which is exactly the 90% quantile. For $\tau = 0.5$, both errors cost the same, and you get the median.

Bolt computes this loss in the standardized space, for each of the 9 levels $\tau_1 = 0.1, \ldots, \tau_9 = 0.9$ and each of the 64 future steps, and the code combines them like this:

@code bolt_loss

@out bolt_loss

@code bolt_loss_manual

@out bolt_loss_manual

**Note:** The comments in the code say "mean over prediction horizon" and "sum over quantile levels", but the code does it the other way around: it averages over the 9 quantiles and sums over the 64 steps. My manual computation reproduces what the code does. Since this only multiplies the loss by the constant $64/9$, it does not change what the model learns.

What was Bolt trained on? The blog only says "nearly 100 billion time series observations", without more details.

### Forecasting Further Than 64 Steps

Bolt outputs 64 steps per forward pass. For longer horizons, it uses a neat trick: it appends each of the 9 quantile paths to the context separately and forecasts the next 64 steps for each. That gives $9 \times 9 = 81$ paths, from which it computes 9 empirical quantiles again. So, instead of only the median, as in Chronos, the uncertainty of the first 64 steps flows into the next ones.

Bolt is fast and accurate. But it is still blind to everything except the one series you give it. Time for Chronos-2.

## Chronos-2: Groups of Series

Chronos-2 [3] (October 2025) is where the family gets out of the univariate corner. It can forecast several targets jointly (**multivariate forecasting**), use **past covariates** (known until today) and **known future covariates** (like a planned price, a holiday, or a weather forecast), numeric and categorical, all zero-shot. And it can let unrelated series of a batch learn from each other, called **cross-learning**.

To make this possible, Chronos-2 throws away the decoder and adds one new kind of layer to the encoder: **group attention**.

### The Input Format

Let us take a real example from the Chronos-2 quickstart: hourly electricity prices in Germany, plus two covariates, the forecasted grid load and the forecasted solar and wind production.

@code c2_data

The covariates are forecasts themselves, so we also know their values for the next 24 hours. That is exactly what we want to use. With the pandas interface, you pass the history in a long-format `df` with one row per series and timestamp, and the known future values of the covariates in `future_df`. Every column that is neither the id, the timestamp nor the target is a covariate. If it also appears in `future_df`, it is a known future covariate, otherwise a past-only covariate.

@code c2_predict

@out c2_predict

@fig elec | The last three days and the next 24 hours of the electricity price. Lines are medians, bands reach from the 10% to the 90% quantile.

The covariates cut the error by more than half. But how does the model see a table with three columns?

**Every series becomes one row of the batch.** The target is a row, each covariate is a row. Rows that belong together get the same **group id**. For the future, every row gets $H$ more values: the known values for known covariates, and missing values (NaN) for all other rows: the targets that the model should forecast and the past-only covariates. Categorical covariates are turned into numbers before this, by target encoding if there is one target and by ordinal encoding otherwise. Let us build these tensors by hand:

@code c2_tensors

@out c2_tensors

That is the whole interface of the model: a context of shape (rows, $C$), future covariates of shape (rows, $H$), and one group id per row. Multivariate forecasting is a group with several NaN rows. Univariate forecasting is a group with one row. And nothing tells the model which row is the target, besides the NaNs in the future.

### Scaling, Patches and Future Patches

Each row is normalized on its own, with its own mean $\mu$ and standard deviation $\sigma$, followed by an $\text{arcsinh}$:

$$\tilde{x}_i = \text{arcsinh}\left(\frac{x_i - \mu}{\sigma}\right).$$

The $\text{arcsinh}$ behaves like the identity near 0 and like a logarithm for large values, positive or negative. So it tames spikes and heavy tails, which happen a lot after standardizing real data.

Then come patches of 16 values, as in Bolt, but each patch now carries $3 \times 16 = 48$ features: the 16 values, their 16-entry observed mask, and a **time encoding** of 16 numbers, $j / 8192$ for every step $j$ of the patch, counted from the forecast start ($j = -C, \ldots, -1$ in the context). The model does not know calendar time, but it knows how far each value is from now.

The new part are **future patches**. After the context patches and the [REG] token, Chronos-2 appends $\lceil H / 16 \rceil$ more patches for the forecast window. Their values are the known future covariates (or 0), their mask says what is known, and their time encodings are $0, 1, 2, \ldots$ divided by 8192. The residual block embeds them exactly like the context patches. Let us watch the shapes with hooks:

@code c2_shapes

@out c2_shapes

Our 2,048 hours become 128 context patches. Add one [REG] token and 2 future patches (32 steps, enough for 24), and we have a sequence of 131 tokens per row, each a vector of size $d_\text{model} = 768$.

### Time Attention and Group Attention

Each of the 12 encoder blocks (of the 120M model) has three layers:

1. **Time attention**: ordinary self-attention along each row, with rotary position embeddings (RoPE). A patch of the price can look at all other patches of the price. Since it is an encoder, the future patches look at the past and vice versa.
1. **Group attention**: self-attention along the **batch axis**. At each position $t$, the token of row $i$ looks at the tokens of all rows $j$ at the same position $t$, but only if row $j$ is in the same group: $g_i = g_j$. Here, the price patch can look at the load and the wind patch of the same hours.
1. A **feed-forward** layer.

@dg c2 | Each row is a series, each column a patch. Time attention mixes along a row, group attention mixes along a column, within a group. The future patches of the target are empty, and those of known covariates carry their known values.

Technically, group attention is just a transpose: the hidden states of shape (rows, time, $d$) are flipped to (time, rows, $d$), so that standard attention runs over the rows, with a mask that blocks rows from other groups. Group attention uses no position encoding at all, because rows have no natural order. Swap the two covariates, and the forecast stays the same.

The design is neat: information flows from the known wind forecast of tomorrow (row 3, future patch) to the price of tomorrow (row 1, future patch) through group attention, and from today's price to tomorrow's price through time attention. After 12 rounds of this, the future patches of the target know everything they need.

### The Output

Only the last $\lceil H / 16 \rceil$ positions of each row are used. A residual block maps each of their vectors to $21 \times 16$ numbers, 21 quantiles for each of the 16 steps of the patch. The 21 levels are 0.01, 0.05, 0.1, 0.15, ..., 0.9, 0.95, 0.99. The small 28M model uses a coarser grid of 13 levels. After undoing $\text{arcsinh}$ and the standardization, the model outputs (rows, 21, 32), so a forecast for every row, also for the covariates. The pipeline just throws away the forecasts of the covariates and cuts the steps to $H$.

The horizon is flexible: by default, Chronos-2 attaches up to 64 future patches, which makes 1,024 steps in one forward pass. Longer horizons are rolled out autoregressively, by appending forecast quantiles to the context. The context can be up to 8,192 values long.

### Training Chronos-2

The loss is the quantile loss from before, in the normalized space, summed over the 21 levels, averaged over the forecast steps (masked steps count as zero), and averaged over all rows of the batch. One important detail: steps where a row has a known value (a known covariate) or a missing target are masked out. We only learn to forecast what we do not know.

@code c2_loss

@out c2_loss

The training data is where it gets interesting again. The real data is a selection of the Chronos and GIFT-Eval pretraining corpora, all **univariate**. Real data with useful covariates is rare, so multivariate and covariate tasks were trained **entirely on synthetic data** [3]. The authors generate univariate series with AR models, ETS models, KernelSynth and TSI, which combines random trend, seasonality and irregularity components, and then apply **multivariatizers** that introduce dependencies between them: either at the same time step (one series is a transformation of others) or over time (one series leads the other, or they are cointegrated). A random subset of the resulting series is then declared to be known covariates.

Training ran in two stages, first with a context of 2,048 values and few output patches, then with a context of 8,192 values and more output patches. The number of output patches is sampled per batch. Optimizer settings, steps and batch sizes are not published.

### Cross-Learning

The group ids give us one more option. What if we put **all** series of a batch into one group, even unrelated ones? Then a new product with three weeks of history can look at the sales of 100 similar products in the same batch. That is cross-learning, a bit like few-shot prompting for language models. In Chronos-2, it is opt-in with `cross_learning=True` and off by default, since it makes the forecast of one series depend on what else is in its batch.

## Chronos-3: Steering With Text

And so we arrive at Chronos-3 (December 2026), the newest model. There is no paper yet, only a blog post [4], a website and the code, so I describe what the released code does.

The big news is that you can steer the forecast with text. But under the hood, a lot more changed. Let us first see what stays.

### What Stays the Same

Chronos-3 takes the same inputs as Chronos-2 (rows of series with group ids and future covariates), uses the same patches of 16 values with time encoding, values and mask, the same standardization plus $\text{arcsinh}$, the same [REG] token, the same layout of the encoder blocks with time attention, group attention and a feed-forward layer, and the same masked quantile loss. If you understood Chronos-2, you understand 80% of Chronos-3.

What changed: it comes in five sizes, reads up to 32,768 values, and outputs 103 quantiles.

@code c3_sizes

@table c3_sizes | The five sizes of Chronos-3, read from their configs. According to the repository, they range from 25M (tiny) to 1.5B (large) parameters.

### What Changes Inside the Model

Let us load the mini model with 46M parameters, which runs fine on a CPU:

@code c3_load

@out c3_load

**103 quantiles that never cross.** Chronos-2 and Bolt output each quantile independently, so nothing prevents the 60% quantile from lying below the 50% quantile. Chronos-3 outputs the median $q_{0.5}$ directly and builds all other quantiles from it with positive steps. For neighboring levels $\tau_k < \tau_{k+1}$ above the median,

$$q_{\tau_{k+1}} = q_{\tau_k} + \text{softplus}(o_{k+1}) \cdot \frac{\Phi^{-1}(\tau_{k+1}) - \Phi^{-1}(\tau_k)}{\ln 2},$$

and symmetrically below the median. Here, $o_{k+1}$ is the raw output of the head for level $\tau_{k+1}$, $\text{softplus}(o) = \ln(1 + e^o)$ is always positive, and $\Phi^{-1}$ is the quantile function of the standard normal distribution. Since $\text{softplus}(0) = \ln 2$, a head that outputs all zeros yields exactly the gaps between the quantiles of a normal distribution, a sensible starting point. Whatever the head outputs, the quantiles are sorted:

@code c3_monotone

@out c3_monotone

The 103 levels reach from 0.001 to 0.999, so you can also ask for very extreme quantiles, for example for capacity planning.

**A more careful attention.** The layers were modernized: SiLU instead of ReLU as the activation, normalized queries and keys (QK-norm), and attention logits that are scaled with a learned multiple of the logarithm of the number of keys a query sees, so that attention does not get flatter in long sequences or large groups. And group attention got a position encoding after all, a learned one: from the context of each series, the model computes a set of angles per attention head, and it rotates the queries and keys of group attention by it, like RoPE does over time. The attention between two series then depends on the difference of their angles. So in Chronos-3, group attention can tell series apart by what their history looks like, not only by their current patch.

**Note:** These architecture details come from reading the released code. As long as there is no paper, take my interpretation of their purpose with a grain of salt.

**Forecasting sums, maxima and minima.** Imagine a product that sells about one unit per week, on a random day. The median of each day is 0, so the sum of the daily medians is 0, but the median weekly sum is 1. Quantiles do not add up. Chronos-3 has an **aggregation head** that directly forecasts the quantiles of the sum, the maximum or the minimum over any set of forecast steps. It starts from the aggregates of the per-step quantiles and adds a correction that it computes with two attention layers over the forecast tokens. It is trained with the same quantile loss against the true mean (the sum is just the mean times the number of steps), maximum and minimum, and this loss is added to the per-step loss. Let us forecast the total number of passengers in 1961:

@code c3_aggregate

@out c3_aggregate

Look at the intervals. Adding up the 10% and 90% quantiles of the 12 months gives an interval from 5580 to 6811, but the 10% and 90% quantiles of the sum are 5699 and 6691. The interval is narrower, as it should be: not all twelve months will be unlucky at the same time.

### Tricks During Inference

Next to the model, the Chronos-3 pipeline applies a few heuristics by default. They are not part of the network, but they affect what you get:

1. **Symmetric averaging**: forecast the series and its negative, and average the two (with mirrored quantiles). This tends to improve accuracy, at up to twice the compute. It is skipped for series with a minimum of exactly 0.
1. **Context upsampling**: if the longest series of a group (with cross-learning, the whole batch) has at most 1,024 values of history and the horizon is at most 256 steps, the series are stretched by repeating every value four times, forecast, and averaged back. Short histories turned out to be forecast better this way.
1. **Trend differencing**: in `predict_df` and for daily or coarser data, series whose context is close to a line or a running total are also forecast from their differences, and the two forecasts are averaged.
1. **Clipping and rounding**: non-negative series get non-negative forecasts, and integer series get integer forecasts.
1. **Cross-learning**: on by default now, unlike in Chronos-2.

### Forecasting With Text

Now the headline feature. Often, you know something about the future that is not in any covariate: a store opening on Saturday, a holiday, a planned migration of servers. One-off events have no history to learn from. Chronos-3 lets you write them down.

The example from the official notebook: the CPU demand of a cloud deployment, every 5 minutes. On January 27, 2019, its traffic failed over to another region and dropped to almost zero. A note says that the traffic will come back on January 31 at 12:00, over about three hours.

@code c3_text_data

@out c3_text_data

The text goes through two steps.

**Step 1: translate.** An LLM (in the examples, Claude on Amazon Bedrock) reads the free text together with the timestamps and some statistics of the series, and translates it into **statements**. A statement has a type out of 11 (`spike`, `jump`, `level_shift`, `mean_trend`, `seasonality`, `volatility_burst`, `censor`, and so on), a sentence in a fixed style that the model was trained on, and the steps where it happens, counted from the forecast start. It can also carry values the series will reach, a period, or a floor and a ceiling. Because this step needs AWS credentials, let us write the statement by hand. I copied it from the translation in the official notebook:

@code c3_statement

The traffic drops 1,152 steps (4 days) before the forecast starts and comes back 144 steps (12 hours) into the forecast window, over 36 steps (3 hours).

**Step 2: forecast.** How does a statement get into the model? Along four routes:

1. **Text tokens.** Each series gets a short text: "This is variate <variate_0>." plus the sentences of its statements. A frozen embedding model, Qwen3-Embedding-0.6B, turns it into up to 41 vectors of size 1,024 (pooled over parts of the sentence). A residual block projects them to $d_\text{model}$, and they are placed in front of the series' patches as extra tokens.
1. **Position rows.** Each statement also becomes a new row in the group, a known covariate that is 1 where the statement happens and 0 elsewhere (a seasonality gets a wave instead), over the whole context and forecast window. This row is not normalized, reads "This is <marker_0> of <variate_0>.", and gets a learned tag token for its statement type. The text says *what* happens, the position row says *when*.
1. **A frame token** per series, computed from its mean, its scale, and the spread of its recent history. Statements describe sizes relative to the series ("0.37 of the context range"), and the frame token tells the model what the units are.
1. **Scale hints, floors and ceilings.** If the text says that the series will reach a value far outside its usual range, the normalization is widened so that the forecast can get there. Stated floors and ceilings clip the final forecast.

So, every row of a text-enabled forecast is the sequence [task token, text tokens, frame token, context patches, [REG], future patches].

@dg c3 | Chronos-3 with text: the statement becomes text tokens in front of the series and a position row next to it, which group attention connects.

Let us check all of this with a few hooks:

@code c3_text_shapes

@out c3_text_shapes

There they are: our series reads the sentence, and the position row reads its marker sentence. The position row has $6048 + 576 = 6624$ values, and its tag is 2, the index of `level_shift` among the statement types. Both rows are padded to 41 text slots of size 1,024. The series fills all of them. The short marker sentence fills only two: one for the sentence itself and one for the closing token of the embedding model. Empty slots are masked. In total, each row has 44 text tokens: one task token, 41 text slots, one tag token, and one frame token. Add $6048 / 16 = 378$ context patches, one [REG] token and $576 / 16 = 36$ future patches, and you get the sequence length of 459. Each of these tokens is a vector of size 512 for the mini model.

Now let us compare with and without text:

@code c3_text_compare

@out c3_text_compare

@fig failover | The failover example: without text, Chronos-3 continues the near-zero load. With the statement, it ramps up at noon and returns to the daily pattern.

Without text, the model has no reason to expect the traffic back, and continues the flat line. With the statement, it brings the load back at noon. The error drops from 55.6 to 5.2. Wow!

A few rules apply when you use text: the horizon is at most 1,024 steps, items do not learn from each other (no cross-learning), and symmetric averaging, upsampling and differencing are switched off, because the text describes the series as it is, not negated, differenced or upsampled. Clipping and rounding still apply.

### Training Chronos-3

The per-step loss is the same masked quantile loss as in Chronos-2, now summed over 103 levels, plus the aggregation loss. The real training data comes from 77 public sources [6], from cloud traces and energy markets to official statistics and weather, with a cutoff on January 15, 2025, and the series of the fev-bench and TIME benchmarks removed.

But where do you get millions of time series with *accurate text descriptions*? You do not, so the Chronos team made them up again. Their generators inject events like spikes, level shifts and trends into series and describe each event with a text template. Since the text is generated from the same record as the event, it is true by construction. Training steps, batch sizes and the share of synthetic data are not published yet, and fine-tuning is not supported so far.

How well does it work? According to the blog, Chronos-3 Large ranks first on the fev-bench, GIFT-Eval and TIME benchmarks, Chronos-3 Base beats Chronos-2 on 90% of the tasks, and the text reduces the error by about 30% on average on their text benchmark.

## The Chronos Family Side by Side

Let us put everything together:

@table _features | What each Chronos model reads, outputs and supports. For Chronos-2, the output is that of the 120M model.

## Conclusion

In this article, we have seen how the Chronos models work, from the inside. The original **Chronos** turns values into tokens with mean scaling and 4,093 bins, and trains an unchanged T5 language model with cross-entropy to predict the next token. **Chronos-Bolt** replaces tokens with patches of 16 values and sampling with a single decoder pass that outputs 9 quantiles for 64 steps, trained with the quantile loss. **Chronos-2** drops the decoder, appends future patches that carry known covariates, and adds group attention, which lets the rows of a group, targets and covariates, exchange information. And **Chronos-3** grows this design into 103 non-crossing quantiles, forecasts of sums, maxima and minima, and text steering, where statements enter the model as text tokens and as position rows.

Two threads run through all four models. First, the core is always a standard transformer. What changes from model to model is how the data goes in and comes out. Second, the real data is never enough, so the models rely on synthetic data: TSMixup and KernelSynth for Chronos, multivariatizers for Chronos-2, and text-annotated synthetic events for Chronos-3.

Keep in mind that a pretrained model is not automatically better than a simple model that you fit yourself, especially for short histories. But if you have many series, covariates, or knowledge that only exists as text, the Chronos models are worth a try, and now you know what they do with your data.

As homework, take the failover example and change the statement: let the traffic come back at 18:00 instead of 12:00, or make it come back only halfway. Does the forecast follow?

## References

[1] A. F. Ansari et al., [Chronos: Learning the Language of Time Series](https://arxiv.org/abs/2403.07815) (2024), Transactions on Machine Learning Research

[2] AWS Machine Learning Blog, [Fast and accurate zero-shot forecasting with Chronos-Bolt and AutoGluon](https://aws.amazon.com/blogs/machine-learning/fast-and-accurate-zero-shot-forecasting-with-chronos-bolt-and-autogluon/) (2024)

[3] A. F. Ansari et al., [Chronos-2: From Univariate to Universal Forecasting](https://arxiv.org/abs/2510.15821) (2025), arXiv:2510.15821

[4] The Chronos team, [Introducing Chronos-3: Steering forecasts with natural language](https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language) (2026), Amazon Science

[5] Amazon Science, [chronos-forecasting](https://github.com/amazon-science/chronos-forecasting), GitHub, and the [Chronos website](https://chronos-ts.ai/)

[6] Amazon, [Chronos-3 training data](https://huggingface.co/amazon/chronos-3-mini/blob/main/TRAINING_DATA.md), Hugging Face model card
