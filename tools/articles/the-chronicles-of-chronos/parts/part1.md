Imagine you have to forecast the sales of a thousand products by tomorrow. Instead of fitting one model per product, you download a single model, hand it the history of each series, and get a forecast back, without any training. Models like this are called **time series foundation models**, and a popular family of them is **Chronos** from Amazon.

Chronos started in March 2024 as a plain language model that reads numbers as if they were words. Less than three years later, its fourth and newest member, Chronos-3, forecasts many series jointly, uses covariates such as prices or weather forecasts, and can even be steered with a sentence like "the traffic comes back on Thursday at noon".

@table _family | The Chronos family. Parameters as listed in the official repository.

Using any of them takes only a few lines of code. But what happens inside? In this series of four articles, I will show you how each Chronos model works, in quite some detail:

1. What data goes in, and in which format?
1. How is it processed, and what shapes do the tensors have along the way?
1. What comes out?
1. What happens during training, and what is the loss function?
1. Which features does each model support?

We will treat the transformer at the core of each model (T5 and friends) as a black box. Everything that makes the Chronos models distinct, however, we will look at closely, and we will do it with the real models and their real code from the [chronos-forecasting repository](https://github.com/amazon-science/chronos-forecasting). Every shape and number in this article comes from code that I ran on my laptop's CPU.

This is part 1. It covers the original Chronos, the one that reads numbers as if they were words. [Part 2](/writing/the-chronicles-of-chronos-part-2/) is about Chronos-Bolt, [part 3](/writing/the-chronicles-of-chronos-part-3/) about Chronos-2, and [part 4](/writing/the-chronicles-of-chronos-part-4/) about Chronos-3. Each part has a short recap and its own runnable code, so you can also jump straight to the model that interests you.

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

1. The range is limited. Everything above $15 s$ lands in the last bin. A series that is usually small and suddenly explodes cannot be represented.
1. The precision is limited. A series with a large level and tiny movements, like 1000.0, 1000.3, 999.8, ..., has $s \approx 1000$, and all its values fall into one or two bins. The movements are invisible to the model.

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

1. It reads one series at a time. It is univariate, it cannot forecast several related series jointly, and it cannot use covariates like prices or holidays.
1. It is slow. Every future step needs one decoder pass, run on all 20 sample paths at once.
1. It has a short memory. It reads at most 512 values. For hourly data, that is three weeks.
1. Quantization limits the range and the precision, as we have seen.

Each of the following models fixes some of these points. Let us start with speed.

## Conclusion

In this article, we have seen how the original **Chronos** works, from the inside. It divides the series by its mean absolute value, rounds the scaled values into 4,093 bins, and feeds the resulting tokens into an unchanged T5 language model. The model is trained with cross-entropy to predict the next token, on real series plus the synthetic KernelSynth and TSMixup series, and it forecasts by sampling one token after another.

The same design explains its limits. Chronos reads one series at a time, needs a decoder pass for every future step, remembers at most 512 values, and loses range and precision by quantization. In [part 2](/writing/the-chronicles-of-chronos-part-2/), we will look at Chronos-Bolt, which keeps T5 but replaces the tokens with patches of 16 values and the sampling with a single decoder pass that outputs 9 quantiles for 64 steps.

## References

[1] G. E. P. Box, G. M. Jenkins and G. C. Reinsel, Time Series Analysis: Forecasting and Control (1994), Prentice Hall

[2] A. F. Ansari et al., [Chronos: Learning the Language of Time Series](https://arxiv.org/abs/2403.07815) (2024), Transactions on Machine Learning Research
