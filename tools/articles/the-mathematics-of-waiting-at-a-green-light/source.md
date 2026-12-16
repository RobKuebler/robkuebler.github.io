Imagine you are waiting at a red light, tenth in line. The light turns green, and then... nothing happens. You watch the first car start to roll. Then the second one. Then the third one. When the car right in front of you finally moves, it feels like half a minute has passed.

I see this all the time, and I always have the same thought: most drivers in front of me do not look at the light at all. They look at the car in front of them, or at their phone, and only start once the car ahead moves. If everybody had watched the light and gone as soon as it turned green, I would be moving much earlier.

@gif queues | One simulated queue, three times. All three lanes use the same reaction times, only the behavior differs. Dark green drivers watch the light, orange drivers wait for the car in front.

> When do I start moving, and how much earlier would it be if everybody paid attention?

In this article, I will show you that the answer is a nice story about **sums** and **maxima** of random variables. If everybody waits for the car in front, the waiting times add up, and your start time grows linearly with your position in the queue. If everybody watches the light, your start time is the maximum of all reaction times in front of you, and maxima grow incredibly slowly. We will simulate both cases in Python, look at what probability theory knows about them (including an appearance of the Gumbel distribution), and then simulate the realistic case where only some drivers watch the light.

## The Problem

Let us number the cars from the front: car 1 is next to the stop line, car $n$ is you. When the light turns green at time 0, every driver needs some time to react. There are two kinds of drivers:

1. **Light watchers** look at the traffic light. As soon as it turns green, they react and go, but of course, they cannot drive through the car in front of them if that one is still standing.
1. **Followers** look at the car in front of them, maybe because they are not paying attention or because they are busy with their phone. They only start reacting once the car in front moves.

@fig queue | Light watchers react to the light, followers react to the car in front of them.

We are interested in one number: the time $T_n$ at which car $n$ starts rolling. Note that this is not the time when you cross the stop line. We will come back to this difference in the caveats, because it matters quite a bit.

## A Model for Reaction Times

Before we can compute anything, we need a model for the reaction time $R$ of a single driver. What do we know about it? First, it is never zero. Even a very alert driver needs a few hundred milliseconds to see the light change and move their foot. Second, it is right-skewed. Most drivers react within a second or two, but every now and then someone needs five seconds, because they were looking at something else.

A popular choice for such data is a **shifted lognormal distribution**:

$$R = c + e^{\mu + \sigma Z}, \quad Z \sim \mathcal{N}(0, 1).$$

Here, $c$ is the shift, the minimum time that nobody can beat, and $\mu$ and $\sigma$ control the location and the spread of the lognormal part. Traffic data backs this choice up. Çalişkanelli and Tanyel [1] observed drivers at nine signalized intersections in İzmir and measured the time between the green light and the first car moving. They compared the exponential, gamma, lognormal and Weibull distributions, and only the lognormal passed the goodness-of-fit test in every group of drivers. For drivers going straight, they report a mean of 1.48 seconds, a standard deviation of 0.89 seconds and a skewness of 2.61.

Three numbers, three parameters. If we choose $c$, $\mu$ and $\sigma$ such that our shifted lognormal has exactly this mean, standard deviation and skewness, we get $c = 0.27$ seconds, $\mu = -0.028$ and $\sigma = 0.66$. Let us sample from this distribution and check that everything worked out:

@code reaction_times

@out reaction_times

The mean and standard deviation match the measurements, so the fit worked. Here is what the distribution looks like:

@fig reaction-times | The shifted lognormal reaction time distribution we will use. Nobody reacts faster than the shift of 0.27 seconds, and the long right tail contains the drivers who took a while.

For now, we assume that every driver has a reaction time from this distribution, independent of the others, and that it does not matter whether a driver reacts to the light or to the car in front. Both assumptions are not quite right, and we will discuss them later.

## Sum Versus Max

Now, let us write down when each car starts. Car 1 starts at $T_1 = R_1$, since there is nobody in front of it. For the next cars, it depends on the type of driver.

A **follower** waits until the car in front starts and only then begins reacting:

$$T_i = T_{i-1} + R_i.$$

A **light watcher** starts reacting at time 0, so they would be ready at time $R_i$. But if the car in front has not moved yet, they have to wait for it:

$$T_i = \max(T_{i-1}, R_i).$$

If every driver is a follower, we can unroll the first rule and get

$$T_n = R_1 + R_2 + \ldots + R_n,$$

the **sum** of all reaction times. If every driver watches the light, unrolling the second rule gives

$$T_n = \max(R_1, R_2, \ldots, R_n),$$

the **maximum** of all reaction times. So, our traffic light problem boils down to the question of how sums and maxima of random variables behave. Before we do the math, let us take the lazy route and simulate it. The following function handles both kinds of drivers, and even a mix of them, which we will need later:

@code start_times

Let us simulate 100,000 queues with 30 cars each and see when car 10 starts rolling:

@code simulate

@out simulate

Wow! If everybody watched the light, car 10 would start after 3.2 seconds on average, instead of 14.8 seconds. That is more than 11 seconds saved, on every single red light. Here are the full distributions of both start times:

@fig car-10 | The start time of car 10 in 100,000 simulated queues.

The two distributions barely overlap. Also note the different shapes: the sum looks like a bell curve, while the maximum is right-skewed, just like the reaction times themselves.

### A Reality Check

The 14.8 seconds rest on one assumption of the follower model: each follower starts one full reaction time after the car in front of them, on average the 1.48 seconds that the drivers in İzmir needed. Do real queues look like this? Greenshields and his colleagues [2] timed queues at intersections in the 1940s. They found that each car started on average about 1.25 seconds after the car in front of it, so our model is in the right ballpark, if a bit slow. They also noticed that the second car sometimes started at the same time as the first one. A follower cannot do that, so some drivers really do watch the light, and both kinds of drivers exist in real queues.

## What the Formulas Say

Simulations are great, but let us see how much we can get out of theory.

### The Sum

The sum is the easy case. The expected value of a sum is the sum of the expected values, so car $n$ starts after $n \cdot 1.48$ seconds on average. Since the reaction times are independent, the variances add up as well, which gives a standard deviation of $\sqrt{n} \cdot 0.89$ seconds. This holds for any distribution, not only the lognormal. Let us compare it with the simulation for car 10:

@code sum_exact

@out sum_exact

The full distribution of a sum of lognormals has no closed form, unfortunately. But by the **central limit theorem**, it gets closer and closer to a normal distribution as $n$ grows, which is why the histogram above already looks like a bell curve for $n = 10$.

### The Max

For the maximum, it is the other way around: the distribution is easy, but the expected value is not. The maximum of $n$ reaction times is at most $t$ exactly if all of them are at most $t$, and since they are independent,

$$P(\max(R_1, \ldots, R_n) \le t) = P(R_1 \le t) \cdots P(R_n \le t) = F(t)^n,$$

where $F$ is the cumulative distribution function of a single reaction time. That's it already. To get the expected value, we can integrate the probability that the maximum is larger than $t$, which we do numerically:

@code max_exact

@out max_exact

Our simulation agrees. Let us put the start times of all 30 cars into one plot:

@fig mean-vs-n | Average start time by position in the queue, with bands from the 10% to the 90% quantile.

The followers' line goes up by 1.48 seconds with every car, forever. The light watchers' line is almost flat: car 30 starts after 4.2 seconds, only one second later than car 10. Each additional car in front of you can only delay you if its driver is slower than all the drivers in front of it, and that gets less and less likely the longer the queue is.

The spread behaves differently as well. Here are the simulated standard deviations for cars 10 and 30:

@code spread

@out spread

The spread of the sum grows like $\sqrt{n}$, while the spread of the maximum barely grows at all.

### When the Queue Gets Long

For large $n$, there is beautiful theory for maxima, called **extreme value theory**. Its central result says that, after the right shifting and scaling, the maximum of $n$ independent random variables can only converge to one of three distributions: Gumbel, Fréchet or Weibull. Which one you get depends on the tail of the distribution you started with.

For us, the trick is to write the maximum as

$$\max(R_1, \ldots, R_n) = c + e^{\mu + \sigma \max(Z_1, \ldots, Z_n)},$$

which works because $x \mapsto c + e^{\mu + \sigma x}$ is increasing. So we only need to understand the maximum of $n$ standard normal variables. This one converges to a **Gumbel distribution**: with

$$a_n = \sqrt{2 \ln n} \quad \text{and} \quad b_n = a_n - \frac{\ln \ln n + \ln 4\pi}{2 a_n},$$

the distribution of $a_n (\max(Z_1, \ldots, Z_n) - b_n)$ approaches the standard Gumbel distribution. Here is how close we get:

@fig gumbel | The normalized maximum of n standard normal variables versus the Gumbel density.

For 1000 cars, it looks great. For 10 cars, it is a bit off. The convergence for normal variables is known to be quite slow.

What does this tell us about the expected start time? Let us solve the Gumbel statement for the maximum itself. If $G$ denotes a Gumbel random variable, then for large $n$,

$$\max(Z_1, \ldots, Z_n) \approx b_n + \frac{G}{a_n}.$$

Plugging this into our formula for the maximum of the reaction times and replacing $G$ with its mean, the Euler-Mascheroni constant $\gamma \approx 0.577$, gives

$$E[T_n] \approx c + e^{\mu + \sigma (b_n + \gamma / a_n)}.$$

Strictly speaking, this is a heuristic. The mean of an exponential is not the exponential of the mean, and averaging over $G$ properly would overshoot by about 7% for 10 cars. It works so well here because this error and the slow convergence to the Gumbel distribution roughly cancel. Since $a_n$ and $b_n$ both grow roughly like $\sqrt{2 \ln n}$, the approximation grows slower than any power of $n$, even slower than $\sqrt[100]{n}$ eventually, which explains the flat curve. How good is it for actual numbers?

@code asymptotic

@out asymptotic

Luckily, there are rarely 1000 cars in front of a traffic light, but even for 2 cars, we are only 3% off.

## The Realistic Middle

Alright, so far we have looked at two extremes: everybody follows, or everybody watches the light. Reality is somewhere in between. Gjorgjievski et al. [3] observed 1,008 drivers at a red light and found that 60% of them were distracted in some way. Most of the drivers who were slow to go when the light turned green were among them. So let us see what happens if only some of the drivers watch the light.

Let us say that each driver watches the light with probability $p$ and is a follower otherwise. There is one exception: the first car can never be a follower, since there is no car in front of it. It always reacts to the light. Our `start_times` function can already handle this, we just have to pass a random mix of drivers:

@code mixture

@fig heatmap | Average start time by position in the queue (x-axis) and share p of light watchers (y-axis). Every cell shows the average start time in seconds.

Even if 80% of the drivers watch the light, car 10 needs 5.2 seconds instead of 3.2 seconds. Why do a few followers hurt that much? Think about what a single follower does. They wait until the car in front moves and then add a full reaction time on top. All the light watchers behind them were ready long ago, so they just start right after the follower. The delay of the follower is passed on to everybody behind them. You can see this in the following animation, where all three queues share the same reaction times:

@gif blocks | Followers at fixed positions. The light watchers behind a follower start together with it and move as one block, so every follower adds one gap.

Apart from the first car, every car is a follower with probability $1 - p$, and every follower adds one reaction time, 1.48 seconds on average. So the followers alone cost car $n$ about $(1 - p)(n - 1) \cdot 1.48$ seconds. On top of that comes the wait for the slowest light watcher in each block, which is between 1.5 and 3.2 seconds for car 10. For $p = 0.8$, that is 2.7 seconds from the followers plus 2.5 seconds on top.

## Caveats

### Starting Is Not Arriving

We computed when you start rolling, not when you cross the stop line. Cars need space to accelerate, and Greenshields [2] found that from the sixth car on, a car crosses the line every 2.1 seconds. Ahmadi et al. [4] even lined up ten cars with gaps between 1.25 and 50 feet. For gaps up to 25 feet, all of them passed the light after about 23 seconds, give or take a second, no matter the gap, because the drivers first had to rebuild a safe distance. So a good part of the 11 seconds is lost before the stop line.

### Other Simplifications

Besides the stop line, our model of the drivers themselves cuts a few corners:

- **Followers are a bit too slow.** In real queues, a car starts on average about 1.25 seconds after the car in front [2], not 1.48, although that average includes some light watchers.
- **Light watchers are a bit too fast.** Even an attentive driver needs a tiny moment after the car in front moves. A minimum lag $\delta$ with $T_i = \max(T_{i-1} + \delta, R_i)$ would bring back a bit of linear growth.
- **The tail might be heavier.** Distracted drivers are sometimes a lot slower, until someone honks. If the tail of the reaction times is heavy enough, the maximum converges to a Fréchet distribution instead of a Gumbel and grows like a power of $n$, so even a queue of light watchers would get slow.
- **Drivers are not independent.** A slow driver in front might make you less alert.

## Conclusion

In this article, we have seen how a daily annoyance at the traffic light comes down to the difference between sums and maxima. If every driver waits for the car in front, the reaction times add up, and your start time grows linearly with your position in the queue: 1.48 seconds for every car in front of you. If every driver watches the light, your start time is the maximum of the reaction times in front of you, which barely grows with the length of the queue. In our simulation, car 10 starts after 3.2 instead of 14.8 seconds.

For the sum, simple rules about expectations and variances already give us everything we need. For the maximum, we got the exact distribution $F(t)^n$ and a Gumbel limit that is only a few percent off, even for short queues. In the realistic middle, both effects show up at once: every follower in front of you costs you about one reaction time, while the light watchers cost you almost nothing.

The caveats tell us not to expect 11 extra seconds of green light, because cars need space to accelerate, and a good part of the gain is lost before the stop line. Still, every follower in front of you adds about 1.5 seconds before you even start to roll. So, next time you are waiting at a red light, put the phone away and watch the light. The drivers behind you will thank you.

**Homework:** Assume that *you* always watch the light, while the drivers in front of you are light watchers with probability $p$. How much time do you save? Change the simulation and find out.

## References

[1] P. Çalişkanelli and S. Tanyel, [Investigating the Driver's Response Time at Signalized Intersections](https://doi.org/10.3846/16484142.2016.1250106) (2018), Transport

[2] B. D. Greenshields, D. Schapiro and E. Ericksen, Traffic Performance at Urban Street Intersections (1947), Yale Bureau of Highway Traffic, Technical Report No. 1, summarized in [Efstathiadis and Machemehl (1995)](https://library.ctr.utexas.edu/digitized/swutc/60019-2.pdf)

[3] M. Gjorgjievski et al., [Roadside Evaluation of Distracted Driving: Driver Limitations in Recognizing Traffic Light Transitions (REDD-LIGHT)](https://doi.org/10.1016/j.jth.2021.101059) (2021), Journal of Transport & Health

[4] S. F. Ahmadi et al., [Latent Heat of Traffic Moving from Rest](https://doi.org/10.1088/1367-2630/aa95f0) (2017), New Journal of Physics
