Imagine you are the data scientist of a small bike-sharing company. The city has five stations, grouped into two districts: **Cathedral** and **Market Square** are in the Old Town, **Harbor**, **Park**, and **University** are in Riverside. Every evening, you have to forecast the number of rentals for the next days, for each station, each district, and the whole city. That makes eight time series.

@fig history | The city total and the two districts over the last six weeks, followed by the raw 7-day forecasts (dashed).

You are a responsible data scientist, so you train one model per time series, eight models in total. For tomorrow, they say the following:

@code intro

@out intro

The numbers do not add up. The models for the Old Town and the two Old Town stations disagree by more than 10 rentals, and the city total does not match the two districts either. Your operations team, who moves bikes between stations by truck, will ask you which number to believe. So will your finance team, who only cares about the city total.

> How do you change these eight numbers as little as possible, so that they add up again?

This is the problem of **forecast reconciliation**. In [my previous article about hierarchical time series](https://towardsdatascience.com/how-to-forecast-hierarchical-time-series-75f223f79793/), I explained why you need it and showed two simple fixes: bottom-up and top-down. So, just use bottom-up again and call it a day. Right? Not so fast. Both fixes work, but they have something wasteful about them. Bottom-up throws away the forecasts of the totals, top-down throws away the forecasts of the stations. Why should we trust only one level, if we have spent the effort of training eight models?

In this article, I will show you a reconciliation method that uses all eight forecasts. And the best part: it is just **linear regression**, something you know already.

## A Quick Recap of Reconciliation

Let us call the vector with our eight raw forecasts $y_\text{raw}$, with the city total first, then the two districts, then the five stations, just as in the code above.

The structure of the hierarchy goes into the **summation matrix** $S$. It has one row per time series and one column per station. Row $i$ tells you which stations you have to add up to get series $i$.

@code S

If you multiply $S$ with a vector $w$ of five station forecasts, you get eight forecasts that add up, no matter which $w$ you choose. We call such forecasts **coherent**. For example, $S$ turns $w = (1, 2, 3, 4, 5)$ into $(15, 3, 12, 1, 2, 3, 4, 5)$, and indeed $1 + 2 = 3$, $3 + 4 + 5 = 12$, and $3 + 12 = 15$.

So, reconciliation boils down to choosing a good $w$. In the previous article, we wrote this as

$$y_\text{rec} = S \cdot M \cdot y_\text{raw},$$

where $M$ is a $5 \times 8$ matrix that turns the eight raw forecasts into the five station forecasts $w = M y_\text{raw}$, and $S$ adds them up again. Bottom-up is the choice of $M$ that ignores the first three entries and keeps the station forecasts as they are:

@code bu

@table bu | Bottom-up keeps the station forecasts and overwrites the totals.

The Old Town forecast moves by 10.7 rentals, while the stations do not move at all. Top-down works the same way, just with another hand-picked $M$ that distributes the city total by historical proportions.

And that is the point: in both cases, **you pick $M$ by hand**. But why should any of these hand-picked matrices be a good choice?

## Just Search for the Best w

Here is a more direct idea. We want coherent forecasts $S w$ that are as close to our raw forecasts as possible. So let us just search for the $w$ that minimizes the distance between them:

$$\min_{w} \lVert y_\text{raw} - S w \rVert_2^2 = \min_{w} \sum_{i=1}^{8} \left(y_{\text{raw},i} - (S w)_i\right)^2.$$

In words: nudge the raw forecasts as little as possible (measured by the sum of squared changes) until they add up.

Does this ring a bell? This is exactly the problem of **linear regression**. The summation matrix $S$ plays the role of the feature matrix, the raw forecasts $y_\text{raw}$ are the targets, and the station forecasts $w$ are the coefficients. We have 8 "observations" and 5 "features". So we can just use the old formula for the ordinary least squares (OLS) solution, which I derived in my [theoretical deep dive into linear regression](https://towardsdatascience.com/theoretical-deep-dive-into-linear-regression-e53c579aef5b/):

$$w^* = (S^\top S)^{-1} S^\top y_\text{raw}.$$

That's it already. In the language from before, OLS reconciliation does not pick $M$ by hand but computes it:

$$M_\text{OLS} = (S^\top S)^{-1} S^\top, \qquad y_\text{rec} = S (S^\top S)^{-1} S^\top y_\text{raw}.$$

There is also a nice geometric picture of this. All coherent forecasts $S w$ form a flat subspace, a 5-dimensional plane in the 8-dimensional space of all forecasts. Our raw forecast floats somewhere off this plane, and OLS drops it straight down onto the closest point. Bottom-up also lands on the plane, but somewhere else.

@fig projection | OLS reconciliation is the orthogonal projection of the raw forecast onto the plane of coherent forecasts. Bottom-up also produces coherent forecasts, but not the closest ones.

#### A tiny example

Before we throw the formula at the bike data, let us look at the smallest hierarchy possible: a total that is the sum of two series $A$ and $B$. Let us say that the raw forecasts are 100 for the total, 45 for $A$, and 50 for $B$. They do not add up, since $45 + 50 = 95$, so we are off by $d = 100 - 95 = 5$.

This translates to the following Python code:

@code mini

@out mini

OLS takes the discrepancy $d = 5$ and splits it evenly among the three forecasts: $A$ and $B$ go up by $d / 3 \approx 1.67$ each, and the total goes down by $d / 3$. Beautiful. Nobody has to carry the full blame, everyone moves a little. And you can check that this is true for any numbers, not only for this example.

#### Back to the bikes

For our bike hierarchy, it is the same two lines of code:

@code ols

@table ols | OLS spreads the changes over all eight forecasts. The largest change is 5.1 rentals, compared to 10.7 for bottom-up.

Now, every forecast moves a bit, but no forecast moves a lot. The Old Town forecast was the biggest troublemaker, and it also gets the biggest correction.

**Note:** Computing the inverse explicitly is fine for small hierarchies like ours. For larger ones, it is numerically more stable to let NumPy solve the least squares problem directly:

@code lstsq

@out lstsq

## Adding Weights

Plain OLS treats all eight forecasts the same. But in practice, you often care about some of them more than about others. Maybe your finance team has already put the city total into their plan, and you do not want to move it anymore. Or maybe the operations team plans the trucks per station, so the station forecasts should stay as they are, while the district totals are only nice to have.

The fix is simple: give every forecast a weight $\lambda_i > 0$ that says how much it hurts to move it.

$$\min_{w} \sum_{i=1}^{8} \lambda_i \left(y_{\text{raw},i} - (S w)_i\right)^2.$$

A forecast with a large weight is expensive to change, so the optimizer leaves it (almost) alone and moves the cheap ones instead. This is a **weighted least squares** problem, and it also has a closed form solution. With $W = \operatorname{diag}(\lambda_1, \ldots, \lambda_8)$ being the diagonal matrix with the weights, we get

$$w^* = (S^\top W S)^{-1} S^\top W y_\text{raw}.$$

You can find this result in the [linear regression article](https://towardsdatascience.com/theoretical-deep-dive-into-linear-regression-e53c579aef5b/) as well (just set the regularization there to zero). If all weights are 1, then $W$ is the identity matrix, and we are back at plain OLS.

Here is how you could do it in Python. Let us try two extreme settings: a **soft top-down**, where the city total gets a weight of 100 and everything else a weight of 1, and a **soft bottom-up**, where the five stations get a weight of 100.

@code weighted

@table weighted | Changes compared to the raw forecasts. Soft top-down keeps the city total, soft bottom-up keeps the stations.

@fig steering | The weights decide who moves. Plain OLS spreads the changes, soft top-down protects the city total, soft bottom-up protects the stations.

Look at the first row: with soft top-down, the city total moves by only 0.04 rentals, and the others pick up the difference. With soft bottom-up, the stations move by at most 0.10 rentals, and the result is almost exactly bottom-up. And if you let the weight go to infinity, soft bottom-up becomes exactly bottom-up.

**Important:** Soft top-down is **not** the classic top-down approach from the previous article. Classic top-down distributes the city total by historical proportions. Soft top-down only makes sure that the city total stays (almost) where it is, and spreads the remaining changes over the other forecasts the same way OLS would do it.

#### Where do the weights come from?

You can set the weights by hand, based on what your stakeholders care about, as we did above. But there is also a statistical answer. If you know how good each raw forecast is, you should trust the good ones more. A natural choice is

$$\lambda_i = \frac{1}{\sigma_i^2},$$

where $\sigma_i^2$ is the variance of the forecast errors of series $i$. Then, a forecast with a small error gets a large weight. You can estimate $\sigma_i^2$ on a backtest, as we will do later. sktime's `wls_var` method uses the same idea, but estimates $\sigma_i^2$ from the in-sample residuals of the fitted models. Another variant, `wls_str`, sets $\lambda_i$ to one over the number of stations that series $i$ sums up, so the city total gets the smallest weight. If you go one step further and also use the correlations between the forecast errors, you end up with the famous **MinT** method by Wickramasuriya et al. [1], which replaces $W$ with the inverse of the full error covariance matrix.

## Reconciliation in sktime

So far, we did everything by hand with NumPy. In practice, you can let [sktime](https://www.sktime.net/) do the work. Let us first generate some bike data. I made it up, of course: each station has its own level and weekday profile, and a shared weather effect hits all stations at once.

@code data

@table data | The first rows of the station data.

sktime expects hierarchical data in a pandas DataFrame with a MultiIndex, one level per hierarchy level plus the time index. The `Aggregator` adds the district and city totals for us, marked with `__total`:

@code aggregate

@out aggregate

Now we can produce the raw forecasts. Any sktime forecaster works, and sktime automatically fits one copy per time series. I use exponential smoothing with a weekly seasonality here. These are the raw forecasts from the beginning of the article, by the way.

@code raw

@table raw | Raw forecasts for the first three days. The first column is the one we have been working with.

To reconcile, wrap the forecaster into a `ReconcilerForecaster` and choose a method:

@code sk_ols

@table sk_ols | OLS-reconciled forecasts from sktime.

The first column looks familiar: these are the same numbers as in our NumPy table from before, up to rounding (we typed in the raw forecasts with one decimal). Let us check this properly for all seven days:

@code sk_check

@out sk_check

Looking good! Besides `"ols"`, the `method` parameter accepts `"bu"`, `"td_fcst"`, `"wls_str"`, `"wls_var"`, `"mint_cov"`, and `"mint_shrink"` (the default), among others.

What about our own weights? `ReconcilerForecaster` does not take them, but its building block `OptimalReconciler` does. It expects an error covariance matrix $\Sigma$ instead of weights, and it computes the same thing as our formula with $W = \Sigma^{-1}$. For a diagonal matrix, this just means that the weights become variances: $\Sigma = \operatorname{diag}(1 / \lambda_1, \ldots, 1 / \lambda_8)$. Combined with a forecaster via `*`, we get a forecaster that predicts and reconciles in one go:

@code sk_weights

@table sk_weights | Soft top-down in sktime: the city total stays at the raw forecast of 619.1.

And again, we get the same numbers as with our own function:

@code sk_weights_check

@out sk_weights_check

## When Does OLS Beat Bottom-Up?

Making forecasts coherent is nice, but does it make them better? As so often, the answer is: it depends. Let us find out with a simulation. In each run, we draw true station rentals, add them up to get the true values of all eight series, and create raw forecasts by adding noise. The size of the noise per series tells us how good the model for this series is. This way, we control exactly which forecasts are good and which are bad. We repeat this 10,000 times and measure the root mean squared error (RMSE) of each series.

@code sim

#### All models are equally good

First, let us assume that all eight models make errors of the same size, with a standard deviation of 10 rentals.

@code sim1

@table sim1 | RMSE per series when all raw forecasts are equally good (lower is better).

OLS wins everywhere, even on the stations, where bottom-up just keeps the raw forecasts. Why? Each station appears in several sums, in its district and in the city total. The forecasts of these totals carry extra information about the station, and OLS uses it. It is like averaging several noisy measurements of the same thing: the average is less noisy than each measurement. Bottom-up, on the other hand, adds up the errors of the stations. The city total is the sum of five noisy forecasts, so its RMSE more than doubles.

#### The aggregate models are bad

Now the other way around. Let us assume that the station models are very good (error of 5 rentals), but the models for the districts and the city total are bad (errors of 30 and 40). Maybe the aggregate series have some structure that the simple model cannot capture.

@code sim2

@table sim2 | RMSE per series when the aggregate forecasts are bad (lower is better).

Ouch. Now bottom-up wins everywhere, and OLS even makes the station forecasts **worse** than they were. Plain OLS trusts all forecasts equally, so it happily pulls the good station forecasts towards the bad totals.

But we know how to fix this. Let us estimate the error variances on a backtest of 50 days and weight each series by one over its variance, as described above:

@code sim2_weights

@table sim2_weights | RMSE per series with weights estimated on a backtest (lower is better).

The weights show that the station forecasts are about 60 times more trustworthy than the city total. With these weights, weighted least squares beats bottom-up on all eight series. It keeps the good station forecasts (almost) as they are, but still squeezes a bit of information out of the bad totals.

#### Steering with weights

Let us go back to the first scenario, where all models are equally good, but now with the soft top-down weights from before. Your finance team wants a city total that does not move after reconciliation.

@code sim_steer

@table sim_steer | RMSE per series for plain OLS and soft top-down (lower is better).

With plain OLS, the city total moves by 5.13 rentals on average. With soft top-down, it moves by only 0.09 rentals. Of course, this has a price: the RMSE of the city total goes back to about 10, the level of the raw forecast, since we told the optimizer not to touch it. But all the other series still improve compared to the raw forecasts, so you get coherent forecasts that keep your finance team happy.

## Conclusion

In this article, we have seen that forecast reconciliation can be written as a least squares problem. Instead of picking forecasts by hand and throwing away the rest, as bottom-up and top-down do, we search for the coherent forecasts that are closest to all raw forecasts. The solution is the good old OLS formula with the summation matrix $S$ as the feature matrix, so you can compute it in a single line of NumPy.

With weights, you can decide which forecasts may move and which should stay where they are. Large weights on the city total give you a soft top-down, large weights on the stations a soft bottom-up, and weights based on the error variances let the data decide. In our simulations, plain OLS won when all models were equally good, bottom-up won when the aggregate models were bad, and weighted least squares with estimated weights beat bottom-up even then.

In sktime, `ReconcilerForecaster` gives you OLS and its weighted variants out of the box, and `OptimalReconciler` lets you plug in your own weights.

## Homework

1. In the tiny example with a total and the two series $A$ and $B$, OLS split the discrepancy $d$ into three equal parts. Give the three forecasts the weights $\lambda_\text{total}$, $\lambda_A$, and $\lambda_B$, and find out how $d$ is split now. Hint: it has to do with $1 / \lambda$.
2. Reconciled forecasts can become negative, which makes no sense for rentals. Try `method="ols:nonneg"` in sktime on a hierarchy with stations that rent out only a few bikes per day.

## References

[1] Wickramasuriya, S. L., Athanasopoulos, G., & Hyndman, R. J. (2019). [Optimal forecast reconciliation for hierarchical and grouped time series through trace minimization](https://robjhyndman.com/papers/MinT.pdf). *Journal of the American Statistical Association*, *114*(526), 804–819.

[2] Hyndman, R. J., & Athanasopoulos, G. (2021). [Forecasting: Principles and Practice](https://otexts.com/fpp3/hierarchical.html), 3rd edition, Chapter 11: Forecasting hierarchical and grouped time series.
