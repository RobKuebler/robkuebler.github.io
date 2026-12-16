# Code for "The Mathematics of Waiting at a Green Light".
# Every cell's code and output goes into the article verbatim (run_cells.py).
# %% params
import numpy as np
from scipy import optimize

mean, sd, skew = 1.48, 0.89, 2.61  # measured start-up reaction times in seconds

# the skewness of a lognormal only depends on sigma, via w = exp(sigma^2)
w = optimize.brentq(lambda w: (w + 2) * np.sqrt(w - 1) - skew, 1.001, 10)
sigma = np.sqrt(np.log(w))
mean_ln = sd / np.sqrt(w - 1)  # mean of the lognormal part
mu = np.log(mean_ln) - sigma**2 / 2
c = mean - mean_ln  # the shift

print(f"c = {c:.2f} s, mu = {mu:.3f}, sigma = {sigma:.2f}")
# %% reaction_times
rng = np.random.default_rng(0)


def reaction_times(size):
    return c + rng.lognormal(mu, sigma, size)


R = reaction_times(1_000_000)
print(f"mean {R.mean():.2f} s, sd {R.std():.2f} s, median {np.median(R):.2f} s")
print(f"5% of drivers need less than {np.quantile(R, 0.05):.2f} s")
print(f"5% of drivers need more than {np.quantile(R, 0.95):.2f} s")


# %% start_times
def start_times(R, watches_light):
    """Start times of all cars. R and watches_light have shape (queues, cars)."""
    T = np.zeros_like(R)
    t = np.zeros(len(R))  # start time of the car in front, 0 for the first car
    for i in range(R.shape[1]):
        t = np.where(
            watches_light[:, i],
            np.maximum(t, R[:, i]),  # watches the light, but cannot overtake
            t + R[:, i],  # waits for the car in front
        )
        T[:, i] = t
    return T


# %% simulate
n_queues, n_cars = 100_000, 30
R = reaction_times((n_queues, n_cars))

T_follow = start_times(R, np.zeros_like(R, dtype=bool))  # nobody watches the light
T_watch = start_times(R, np.ones_like(R, dtype=bool))  # everybody does

print(f"Car 10, everybody follows: {T_follow[:, 9].mean():.1f} s")
print(f"Car 10, everybody watches: {T_watch[:, 9].mean():.1f} s")
# %% sum_exact
n = 10  # mean and sd are the 1.48 s and 0.89 s measured in İzmir
print(f"mean {n * mean:.1f} s, sd {np.sqrt(n) * sd:.1f} s")
print(f"simulated: {T_follow[:, 9].mean():.1f} s, {T_follow[:, 9].std():.1f} s")
# %% spread
for n in [10, 30]:
    sd_follow, sd_watch = T_follow[:, n - 1].std(), T_watch[:, n - 1].std()
    print(
        f"car {n}: sd {sd_follow:.1f} s if everybody follows, {sd_watch:.1f} s if everybody watches"
    )
# %% max_exact
from scipy import integrate, stats


def expected_max(n, sigma=sigma):
    cdf = lambda t: stats.lognorm.cdf(t - c, sigma, scale=np.exp(mu))
    # E[X] = c + integral of P(X > t) from c to infinity
    return c + integrate.quad(lambda t: 1 - cdf(t) ** n, c, np.inf, limit=200)[0]


for n in [1, 10, 30]:
    print(
        f"n = {n:2d}: exact {expected_max(n):.2f} s, simulated {T_watch[:, n - 1].mean():.2f} s"
    )


# %% asymptotic
def expected_max_gumbel(n, sigma=sigma):
    a = np.sqrt(2 * np.log(n))
    b = a - (np.log(np.log(n)) + np.log(4 * np.pi)) / (2 * a)
    return c + np.exp(mu + sigma * (b + np.euler_gamma / a))


for n in [2, 10, 30, 1000]:
    exact, gumbel = expected_max(n), expected_max_gumbel(n)
    print(
        f"n = {n:4d}: exact {exact:5.2f} s, Gumbel {gumbel:5.2f} s, off by {gumbel / exact - 1:+.0%}"
    )


# %% mixture
n_queues, n_cars = 400_000, 30
ps = np.round(np.arange(0, 1.0001, 0.1), 1)
ET = {}  # ET[p][i]: average start time of car i + 1
for p in ps:
    R = reaction_times((n_queues, n_cars))
    watches_light = rng.random((n_queues, n_cars)) < p
    ET[p] = start_times(R, watches_light).mean(axis=0)
