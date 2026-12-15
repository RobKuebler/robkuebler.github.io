In [part 1](/writing/the-chronicles-of-chronos-part-1/) of this series, we opened up the original Chronos [1]. It scales a series, rounds the values into 4,093 bins, and lets an unchanged T5 language model predict the next token, one token at a time. That works surprisingly well, but it comes with limits: every future step needs its own decoder pass, the model reads at most 512 values, and the rounding limits range and precision.

Chronos-Bolt is the first answer to these limits. It keeps T5, but it changes what goes in and what comes out. In this article, I will show you how it works, in the same detail as before: what data goes in, how it is processed, what comes out, and what the loss function is.

We use the same running example as in part 1: the monthly number of international airline passengers from 1949 to 1960 (in thousands). Our context consists of $C = 144$ values, and we want to forecast the next $H$ values. The first code block loads the data again, so every code block in this article works on its own. The transformer at the core is still a black box, and everything else we will look at closely. Every shape and number in this article comes from code that I ran on my laptop's CPU.

**Note:** This is part 2 of four parts on the Chronos models. [Part 1](/writing/the-chronicles-of-chronos-part-1/) covers the original Chronos, [part 2](/writing/the-chronicles-of-chronos-part-2/) Chronos-Bolt, [part 3](/writing/the-chronicles-of-chronos-part-3/) Chronos-2 and [part 4](/writing/the-chronicles-of-chronos-part-4/) Chronos-3. Each part has a short recap and its own runnable code, so you can also read it on its own.

## Chronos-Bolt: Patches and Quantiles

Chronos-Bolt arrived on Hugging Face in late November 2024. A week later came a blog post [2], but no paper, so the code [3] is our main source here. It keeps the T5 encoder-decoder but changes the input and the output completely:

1. Instead of one token per value, the encoder reads one vector per **patch** of 16 consecutive values. No more quantization.
1. Instead of sampling token by token, the decoder runs **once** and outputs **9 quantiles for all 64 future steps** in one go.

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

The encoder gets one more input: a learned **[REG] token** appended after the last patch. It carries no data, but the other tokens and the decoder can attend to it. Bolt does not document why it is there, but the Chronos-2 paper, which uses the same token, calls it an *attention sink* [4]. The idea behind this term is that the weights of an attention head sum to 1, so a head that finds nothing useful in the patches needs a harmless place to put its weight.

Then comes the trick that makes Bolt fast. The decoder does not generate anything step by step. It gets a single start token and runs exactly once, cross-attending to the encoder output. Its one output vector goes through another residual block that maps 512 numbers to $9 \times 64 = 576$ numbers: 9 quantiles for each of the 64 steps.

@dg bolt | Chronos-Bolt: 16 values plus their mask become one patch embedding, the T5 encoder reads all patches plus [REG], the decoder runs once, and a residual block outputs 9 quantiles for 64 steps.

Here are the shapes of the encoder output, the decoder output and the head:

@code bolt_encode

@out bolt_encode

The 576 numbers are reshaped to (batch, 9, 64), and finally Bolt undoes the standardization with $\mu$ and $\sigma$. Forecasting 24 months takes one forward pass:

@code bolt_predict

@out bolt_predict

For January 1961, Bolt predicts a 10% quantile of 422 thousand passengers, a median of 449 thousand, and a 90% quantile of 471 thousand. So with 80% probability, January 1961 has between 422 and 471 thousand passengers. There is no sampling involved, so running it twice gives the same numbers.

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

## Conclusion

In this article, we have seen how **Chronos-Bolt** works. It standardizes the context, cuts it into patches of 16 values, and maps each patch together with its mask to a vector with a small residual block. The T5 encoder reads the patches and a [REG] token, the decoder runs just once, and a residual block turns its output into 9 quantiles for 64 steps. Bolt is trained with the quantile loss, and for longer horizons, it appends each of its 9 quantile paths to a copy of the context, which gives 81 paths that are reduced to 9 quantiles again.

This fixes three limits of Chronos: Bolt is fast, it reads up to 2,048 values, and it is not quantized. But it still reads one series at a time and cannot use covariates. In [part 3](/writing/the-chronicles-of-chronos-part-3/), we will look at Chronos-2, which drops the decoder, appends future patches that carry known covariates, and adds group attention, so that the rows of a group can exchange information.

## References

[1] A. F. Ansari et al., [Chronos: Learning the Language of Time Series](https://arxiv.org/abs/2403.07815) (2024), Transactions on Machine Learning Research

[2] A. F. Ansari et al., [Fast and accurate zero-shot forecasting with Chronos-Bolt and AutoGluon](https://aws.amazon.com/blogs/machine-learning/fast-and-accurate-zero-shot-forecasting-with-chronos-bolt-and-autogluon/) (2024), AWS Machine Learning Blog

[3] Amazon Science, [chronos-forecasting](https://github.com/amazon-science/chronos-forecasting) (2024), GitHub, and the [Chronos website](https://chronos-ts.ai/)

[4] A. F. Ansari et al., [Chronos-2: From Univariate to Universal Forecasting](https://arxiv.org/abs/2510.15821) (2025), arXiv:2510.15821
