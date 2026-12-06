import numpy as np

from abc import ABC, abstractmethod

class Individual(ABC):
    def __init__(self, value=None, init_params=None):
        self.value = value if value is not None else self._random_init(init_params)
    @abstractmethod
    def pair(self, other, pair_params): pass
    @abstractmethod
    def mutate(self, mutate_params): pass
    @abstractmethod
    def _random_init(self, init_params): pass

class Optimization(Individual):
    def pair(self, other, pair_params):
        return Optimization(pair_params['alpha'] * self.value + (1 - pair_params['alpha']) * other.value)
    def mutate(self, mutate_params):
        self.value += np.random.normal(0, mutate_params['rate'], mutate_params['dim'])
        for i in range(len(self.value)):
            if self.value[i] < mutate_params['lower_bound']:
                self.value[i] = mutate_params['lower_bound']
            elif self.value[i] > mutate_params['upper_bound']:
                self.value[i] = mutate_params['upper_bound']
    def _random_init(self, init_params):
        return np.random.uniform(init_params['lower_bound'], init_params['upper_bound'], init_params['dim'])

class TSP(Individual):
    def pair(self, other, pair_params):
        self_head = self.value[:int(len(self.value) * pair_params['alpha'])].copy()
        self_tail = self.value[int(len(self.value) * pair_params['alpha']):].copy()
        other_tail = other.value[int(len(other.value) * pair_params['alpha']):].copy()
        mapping = {other_tail[i]: self_tail[i] for i in range(len(self_tail))}
        for i in range(len(self_head)):
            while self_head[i] in other_tail:
                self_head[i] = mapping[self_head[i]]
        return TSP(np.hstack([self_head, other_tail]))
    def mutate(self, mutate_params):
        for _ in range(mutate_params['rate']):
            i, j = np.random.choice(range(len(self.value)), 2, replace=False)
            self.value[i], self.value[j] = self.value[j], self.value[i]
    def _random_init(self, init_params):
        return np.random.choice(range(init_params['n_cities']), init_params['n_cities'], replace=False)

class Population:
    def __init__(self, size, fitness, individual_class, init_params):
        self.fitness = fitness
        self.individuals = [individual_class(init_params=init_params) for _ in range(size)]
        self.individuals.sort(key=lambda x: self.fitness(x))
    def replace(self, new_individuals):
        size = len(self.individuals)
        self.individuals.extend(new_individuals)
        self.individuals.sort(key=lambda x: self.fitness(x))
        self.individuals = self.individuals[-size:]
    def get_parents(self, n_offsprings):
        mothers = self.individuals[-2 * n_offsprings::2]
        fathers = self.individuals[-2 * n_offsprings + 1::2]
        return mothers, fathers

class Evolution:
    def __init__(self, pool_size, fitness, individual_class, n_offsprings, pair_params, mutate_params, init_params):
        self.pair_params = pair_params
        self.mutate_params = mutate_params
        self.pool = Population(pool_size, fitness, individual_class, init_params)
        self.n_offsprings = n_offsprings
    def advance(self):  # the article calls this step()
        mothers, fathers = self.pool.get_parents(self.n_offsprings)
        offsprings = []
        for mother, father in zip(mothers, fathers):
            offspring = mother.pair(father, self.pair_params)
            offspring.mutate(self.mutate_params)
            offsprings.append(offspring)
        self.pool.replace(offsprings)

from itertools import permutations
import os
from charts import *
from registry import figure
import matplotlib

# ---- the article's problem definitions -----------------------------------------------------
def f(x):
    return -x * (x - 1) * (x - 2) * (x - 3) * (x - 4)

cities = np.array([[35, 51], [113, 213], [82, 280], [322, 340], [256, 352], [160, 24], [322, 145], [12, 349], [282, 20], [241, 8],
                   [398, 153], [182, 305], [153, 257], [275, 190], [242, 75], [19, 229], [303, 352], [39, 309], [383, 79], [226, 343]])
D20 = np.linalg.norm(cities[:, None] - cities[None], axis=2)


def tsp_fitness(tsp):
    v = tsp.value
    return -sum(D20[v[i], v[(i + 1) % len(v)]] for i in range(len(v)))


# ---- function maximization: the walk-through of one epoch -----------------------------------
POP = np.array([0.596, 1.067, 1.184, 1.431, 1.641, 1.792, 2.068, 2.495, 3.169, 3.785])
OFFSPRING = np.array([1.488, 2.405, 2.608])
MUTATED = np.array([1.69, 2.121, 2.81])          # offspring plus Gaussian noise (sd 0.25), as in the article
SURVIVORS = np.array([v for v in np.concatenate([POP, MUTATED]) if v not in (0.596, 2.495, 2.121)])
XS = np.linspace(0, 4, 400)
LABEL = "f(x) = −x(x−1)(x−2)(x−3)(x−4)"


def base(fitness_lines=False):
    fig, ax = fig_ax(640, 400)
    lines(ax, {LABEL: (XS, f(XS))}, weight="bold")
    ref(ax, y=0, color=C.axis)
    ax.set_xlim(-0.1, 4.1); ax.set_ylim(-4.0, 5.4)
    ax.set_xticks(range(5)); ax.set_yticks([-4, -3, -2, -1, 0, 1, 2, 3, 4])
    ax.set_xlabel("x"); ax.set_ylabel("f(x)")
    ax.grid(axis="x", visible=False)
    return fig, ax


def dots(ax, xs, color, label, y=0):
    scatter(ax, [(label, (xs, np.full(len(xs), y)), color)], kind="big")


KEYS = {"curve": (LABEL, "line", C.series[0]), "fitness": ("fitness", "line", C.c3), "individuals": ("individuals", "dot", C.c1),
        "offspring": ("offspring", "dot", C.hi), "mutated": ("mutated offspring", "dot", C.hi), "new": ("new individuals", "dot", C.c1)}


def keys(ax, *names):
    legend(ax, [KEYS[n] for n in ("curve",) + names])


def fitness_sticks(ax, xs):
    ax.vlines(xs, 0, f(xs), color=C.c3, lw=2, zorder=3)  # raw: drop lines from points to the curve, no component


@figure("img/1-Q95YzaBvNTixfi38hiXlzQ.webp",
        alt="Plot of f(x) = -x(x-1)(x-2)(x-3)(x-4) on the interval 0 to 4. It has a local maximum of about 1.4 near x = 1.45 and the global maximum of about 3.6 near x = 3.6.")
def target_function():
    fig, ax = base()
    scatter(ax, [(None, ([3.6], [f(3.6)]), C.hi)], kind="big")
    ax.annotate("global maximum\nabout 3.6 at x ≈ 3.6", (3.6, f(3.6)), (-14, -6), textcoords="offset points", ha="right", va="top", color=C.ink, fontsize=13)
    return fig


@figure("img/1-QL1kKPQmXIGlOkDErE5dkw.webp",
        alt="The same curve with the ten initial individuals as dots on the x-axis, spread between 0.6 and 3.8: 0.596, 1.067, 1.184, 1.431, 1.641, 1.792, 2.068, 2.495, 3.169 and 3.785.")
def initial_population():
    fig, ax = base(); dots(ax, POP, C.c1, "individuals"); keys(ax, "individuals"); return fig


@figure("img/1-tDxXML8Inney46cKgC0K2Q.webp",
        alt="The curve with the ten individuals and vertical lines from each to its fitness, the curve height at its position. The right-most individual has the highest fitness, about 3.1.")
def fitness_of_population():
    fig, ax = base(); fitness_sticks(ax, POP); dots(ax, POP, C.c1, "individuals"); keys(ax, "fitness", "individuals"); return fig


@figure("img/1-MYTFH-d-PQ5LSlc3Ean4_A.webp",
        alt="Three offspring, the means of three pairs of parents, are added as orange dots: 1.488, 2.405 and 2.608.")
def offspring():
    fig, ax = base(); fitness_sticks(ax, POP); dots(ax, POP, C.c1, "individuals"); dots(ax, OFFSPRING, C.hi, "offspring"); keys(ax, "fitness", "individuals", "offspring"); return fig


@figure("img/1-8f3zPdkwbgvNycPJx3tz0g.webp",
        alt="The offspring after mutation: each orange dot moved a little, to about 1.69, 2.12 and 2.81, replacing the unmutated offspring.")
def mutation():
    fig, ax = base(); fitness_sticks(ax, POP); dots(ax, POP, C.c1, "individuals"); dots(ax, MUTATED, C.hi, "mutated offspring"); keys(ax, "fitness", "individuals", "mutated"); return fig


@figure("img/1-pPvKMWPkQlLwreDWMwHW-Q.webp",
        alt="The population after the three least fit individuals (0.596, 2.495 and the new 2.121) died: ten individuals remain, none left of 1.0.")
def next_generation():
    fig, ax = base(); dots(ax, SURVIVORS, C.c1, "new individuals"); keys(ax, "new"); return fig


# ---- 50 epochs of the real algorithm ---------------------------------------------------------
def run_function(seed, epochs=50):
    np.random.seed(seed)
    fit = lambda o: f(o.value[0])
    evo = Evolution(10, fit, Optimization, 3, {'alpha': .5}, {'lower_bound': 0, 'upper_bound': 4, 'rate': .25, 'dim': 1},
                    {'lower_bound': 0, 'upper_bound': 4, 'dim': 1})
    hist = []
    for _ in range(epochs):
        hist.append(fit(evo.pool.individuals[-1])); evo.advance()
    return np.array(hist)


@figure("img/1-qEdFfqsUI76zZfNHPpt3cQ.webp",
        alt="Fitness of the best individual over 50 epochs. It stays flat at about 1.4 until epoch 24, then jumps in a few steps to about 3.6 as the population moves to the global maximum.")
def best_fitness_function():
    h = run_function(421)
    j = int(np.argmax(h > 3.0))
    fig, ax = fig_ax(640, 340)
    lines(ax, [(None, (np.arange(len(h)), h))], weight="bold", drawstyle="steps-post")
    scatter(ax, [(None, ([j], [h[j]]), C.hi)], kind="big")
    ax.text(j - 2, 2.75, "population escapes\nthe local maximum", ha="right", va="center", color=C.ink, fontsize=13)
    ax.set_xlim(-1, 50); ax.set_ylim(0.9, 4.0)
    ax.set_xlabel("epoch"); ax.set_ylabel("fitness of the best individual")
    ax.grid(axis="x", visible=False)
    return fig


# ---- TSP: 10 and 20 cities --------------------------------------------------------------------
def map_fig(pts, route=None, h=430):
    fig, ax = fig_ax(640, h)
    if route is not None:
        r = list(route) + [route[0]]
        ax.plot(pts[r, 0], pts[r, 1], color=C.subtle, lw=1.75, zorder=1, solid_joinstyle="round")  # raw: tour polyline on a map
    ax.scatter(pts[:, 0], pts[:, 1], s=520, color=C.primary, edgecolor=C.bg, linewidth=2, zorder=2)  # raw: numbered city nodes (large bubbles with labels)
    for i, (x, y) in enumerate(pts):
        ax.text(x, y, str(i), ha="center", va="center", color=C.bg, fontsize=13, fontweight="600", zorder=3)
    ax.set_xlim(-18, 418); ax.set_ylim(-18, 372)
    ax.axis("off")
    return fig


def brute_force(pts):
    d = np.linalg.norm(pts[:, None] - pts[None], axis=2)
    best, best_r = 1e18, None
    for p in permutations(range(1, len(pts))):
        r = (0,) + p
        if r[1] > r[-1]:
            continue
        L = sum(d[r[i], r[(i + 1) % len(r)]] for i in range(len(r)))
        if L < best:
            best, best_r = L, r
    return best_r


@figure("img/1-uiu5Z0zaoX5VmIST4KX5CQ.webp",
        alt="Ten numbered cities scattered over a map; city 7 is top left, 3 top right, 9 near the bottom middle.")
def ten_cities():
    return map_fig(cities[:10])


@figure("img/1-jLmu1J8F3Popqb8m_tPE2g.webp",
        alt="The shortest round trip through the ten cities, found by brute force: 0, 1, 2, 7, 4, 3, 6, 8, 9, 5 and back to 0. It has no crossings.",
        note="Optimal tour computed by checking all 9!/2 orderings.")
def ten_cities_tour():
    return map_fig(cities[:10], brute_force(cities[:10]))


@figure("img/1-jR79xxTv8OXGnTVtggNztw.webp",
        alt="Twenty numbered cities scattered over the same map; the first ten are the ones from before.")
def twenty_cities():
    return map_fig(cities)


@figure("img/1-w_ECKu_x3cNimBd8yW1A4A.webp",
        alt="Fitness (minus the route length) of the best individual over 1000 epochs for the 20 cities: it climbs in steps from about -3500 to about -1573 and stays there from around epoch 400.",
        note="Real code run with seed 2; the original curve starts at about -3250 and ends at -1570 (the optimum is -1572.7).")
def best_fitness_tsp():
    np.random.seed(2)
    evo = Evolution(100, tsp_fitness, TSP, 30, {'alpha': .5}, {'rate': 1}, {'n_cities': 20})
    hist = []
    for _ in range(1000):
        hist.append(tsp_fitness(evo.pool.individuals[-1])); evo.advance()
    hist = np.array(hist)
    fig, ax = fig_ax(640, 340)
    lines(ax, [(None, (np.arange(len(hist)), hist))], weight="bold")
    ax.set_xlim(0, 1000)
    ax.set_xlabel("epoch"); ax.set_ylabel("fitness of the best individual")
    ax.set_yticks([-3500, -3000, -2500, -2000, -1500]); ax.set_yticklabels(["−3500", "−3000", "−2500", "−2000", "−1500"])
    ax.grid(axis="x", visible=False)
    return fig


# ---- 100 cities: look-alike, see tools/plots/figs/_cache_evo100.npz (same operators, faster implementation, 40000 epochs) ----
def big(which):
    z = np.load(os.path.join(os.path.dirname(__file__), "_cache_evo100.npz"))
    pts = z["cities"]; r = list(z[which]); L = float(z[which + "_len"])
    ep = 0 if which == "first" else int(z["epochs"])
    fig, ax = fig_ax(640, 440)
    rr = r + [r[0]]
    ax.plot(pts[rr, 0], pts[rr, 1], color=C.subtle, lw=1.25, zorder=1)  # raw: tour polyline on a map
    scatter(ax, [(None, (pts[:, 0], pts[:, 1]), C.primary)], kind="dot")
    ax.set_title(f"Epoch {ep:,} · route length {L:,.0f}".replace(",", " "), loc="left", pad=8)
    ax.set_xticks(range(0, 10001, 2000)); ax.set_yticks(range(0, 10001, 2000))
    ax.set_xticklabels([f"{v:,}".replace(",", " ") for v in range(0, 10001, 2000)]); ax.set_yticklabels([f"{v:,}".replace(",", " ") for v in range(0, 10001, 2000)])
    ax.set_xlim(-300, 10300); ax.set_ylim(-300, 10300)
    ax.grid(axis="y", visible=True)
    return fig


@figure("img/1-MsooP1NtkU9DjfIjwBDs8g.webp", origin="approx",
        alt="A random round trip through 100 cities at epoch 0: a tangle of long crossing lines with a total length of about 460,000.",
        note="100 random cities (the original coordinates are not published), generated with a fixed seed; cities are not numbered.")
def hundred_start():
    return big("first")


@figure("img/1-4u4gl0CAonHCzVoifd1UzQ.webp", origin="approx",
        alt="The best round trip through the same 100 cities after 40,000 epochs: a much shorter route of about 133,000 with only a few crossings.",
        note="Same 100 look-alike cities after 40000 epochs of the same operators (original: 438 894 to 125 105).")
def hundred_end():
    return big("last")



# ======== animations (re-run of the real algorithm, one frame per epoch / per selected epoch) ========
def run_pop(seed, epochs, init=None):
    np.random.seed(seed)
    fit = lambda o: f(o.value[0])
    evo = Evolution(10, fit, Optimization, 3, {'alpha': .5}, {'lower_bound': 0, 'upper_bound': 4, 'rate': .25, 'dim': 1},
                    {'lower_bound': 0, 'upper_bound': 4, 'dim': 1})
    if init is not None:
        evo.pool.individuals = [Optimization(np.array([v])) for v in init]
        evo.pool.individuals.sort(key=fit)
    pops = []
    for _ in range(epochs):
        pops.append(np.array([o.value[0] for o in evo.pool.individuals])); evo.advance()
    return pops


def pop_frames(pops):
    out = []
    for p in pops:
        fig, ax = base()
        ax.set_xlim(-0.1, 4.1)
        dots(ax, p, C.c1, "individuals")
        legend(ax)
        out.append(fig)
    return out


EPOCHS50 = [f"Epoch {i}" for i in range(1, 51)]


@figure("img/1-lNTHolf65dZRG0ccJ7csHA.webp", labels=EPOCHS50,
        alt="Animation of 50 epochs of the evolutionary algorithm on the function with two maxima: the ten individuals start spread over the interval and gradually gather at the global maximum near x = 3.6.",
        note="Real code, seed 421 (same run as the best-fitness figure): one frame per epoch.")
def anim_function_global():
    return pop_frames(run_pop(421, 50))


def _stuck_seed():
    init = np.random.RandomState(7).uniform(1.0, 1.85, 10)
    for s in range(200):
        pops = run_pop(s, 50, init)
        if max(p.max() for p in pops) < 2.0:
            return s, init
    return 0, init


@figure("img/1-7csB3nPHD95FYf6PMD6nOQ.webp", labels=EPOCHS50,
        alt="Animation of 50 epochs of the evolutionary algorithm when all ten individuals start near the left peak: they cluster at the local maximum near x = 1.45 and never reach the global maximum.",
        note="Real code; initial population drawn between 1.0 and 1.85 (as in the original) and a seed where it stays at the local maximum.")
def anim_function_local():
    s, init = _stuck_seed()
    return pop_frames(run_pop(s, 50, init))


def run_tsp_hist(seed=2, epochs=500):
    np.random.seed(seed)
    evo = Evolution(100, tsp_fitness, TSP, 30, {'alpha': .5}, {'rate': 1}, {'n_cities': 20})
    hist = []
    for _ in range(epochs):
        b = evo.pool.individuals[-1]
        hist.append((list(b.value), -tsp_fitness(b))); evo.advance()
    return hist


TSP_HIST = run_tsp_hist()
TSP_EPOCHS = sorted(set(int(round(e)) for e in np.geomspace(1, 500, 40)))
TSP_LABELS = [f"Epoch {e}, length {TSP_HIST[e - 1][1]:.1f}" for e in TSP_EPOCHS]


@figure("img/1-pN3WVbHI4WECZd-aKIgh3Q.webp", labels=TSP_LABELS,
        alt="Animation of the best tour of the evolutionary algorithm on the 20 cities over 500 epochs: the first tour is a tangle of crossing lines with length about 3500, and it untangles to the shortest tour, about 1573.",
        note="Real code, seed 2, population 100; frames at epochs spaced on a log scale (the original has one frame per epoch).")
def anim_tsp():
    return [map_fig(cities, TSP_HIST[e - 1][0]) for e in TSP_EPOCHS]
