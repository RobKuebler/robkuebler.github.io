import math, random
import numpy as np
from style import *
from registry import figure


def regretful_insert(distance_matrix, start, k=2):
    unvisited_cities = set(range(len(distance_matrix))) - {start}
    tour = [start, start]
    total_length = 0
    while unvisited_cities:
        regrets = []
        for city in unvisited_cities:
            insertion_data = sorted(
                (
                    (
                        total_length
                        - distance_matrix[tour[i - 1]][tour[i]]
                        + distance_matrix[tour[i - 1]][city]
                        + distance_matrix[city][tour[i]],
                        i,
                    )
                    for i in range(1, len(tour))
                ),
                key=lambda x: x[0],
            )
            if len(insertion_data) >= k:
                regret = insertion_data[k - 1][0] - insertion_data[0][0]
            else:
                regret = -insertion_data[0][0]
            length, best_i = insertion_data[0]
            regrets.append((regret, city, best_i, length))
        _, best_city, best_i, total_length = max(regrets, key=lambda x: x[0])
        tour = tour[:best_i] + [best_city] + tour[best_i:]
        unvisited_cities.remove(best_city)
    return {"tour": tour, "length": total_length}


def regretful_insert_with_best_start(distance_matrix, k):
    return min((regretful_insert(distance_matrix, s, k) for s in range(len(distance_matrix))), key=lambda x: x["length"])


@figure("img/1-aSe6fyhDdr-WQGjdkOec-A.webp", origin="code",
        alt="Thirty random cities connected by a single closed tour found with the regretful insertion heuristic, k=2; the route has no crossings and a total length shown in the title.")
def tour():
    random.seed(123)
    cities = [(random.random(), random.random()) for _ in range(30)]
    dm = [[math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) for b in cities] for a in cities]
    res = regretful_insert_with_best_start(dm, k=2)
    t = res["tour"]
    fig, ax = fig_ax(520, 400)
    ax.plot([cities[i][0] for i in t], [cities[i][1] for i in t], color=C.muted, lw=1.5, zorder=1)
    ax.scatter([c[0] for c in cities], [c[1] for c in cities], s=48, color=C.primary, zorder=3, edgecolors=C.bg, linewidths=1.5)
    ax.set_title(f"Length = {res['length']:.2f}", loc="center")
    ax.axis("off")
    return fig



# ======== animations: one frame per inserted city ========
random.seed(123)
CITIES = [(random.random(), random.random()) for _ in range(30)]
DM = [[math.dist(a, b) for b in CITIES] for a in CITIES]


def regret_steps(dm, start, k=2):
    unv = set(range(len(dm))) - {start}
    tour = [start, start]; total = 0
    snaps = [(tour[:], total)]
    while unv:
        regrets = []
        for city in unv:
            ins = sorted(((total - dm[tour[i - 1]][tour[i]] + dm[tour[i - 1]][city] + dm[city][tour[i]], i) for i in range(1, len(tour))), key=lambda x: x[0])
            regret = ins[k - 1][0] - ins[0][0] if len(ins) >= k else -ins[0][0]
            regrets.append((regret, city, ins[0][1], ins[0][0]))
        _, bc, bi, total = max(regrets, key=lambda x: x[0])
        tour = tour[:bi] + [bc] + tour[bi:]; unv.remove(bc)
        snaps.append((tour[:], total))
    return snaps


def greedy_steps(dm, start):
    unv = set(range(len(dm))) - {start}
    tour = [start, start]; total = 0
    snaps = [(tour[:], total)]
    while unv:
        total, bi, bc = min(((total - dm[tour[i - 1]][tour[i]] + dm[tour[i - 1]][c] + dm[c][tour[i]], i, c) for c in unv for i in range(1, len(tour))), key=lambda x: x[0])
        tour = tour[:bi] + [bc] + tour[bi:]; unv.remove(bc)
        snaps.append((tour[:], total))
    return snaps


def best_run(fn):
    runs = [fn(s) for s in range(len(DM))]
    return min(runs, key=lambda r: r[-1][1])


def frame_tour(tour, total):
    fig, ax = fig_ax(520, 400)
    seen = set(tour)
    ax.plot([CITIES[i][0] for i in tour], [CITIES[i][1] for i in tour], color=C.muted, lw=1.5, zorder=1)
    rest = [i for i in range(len(CITIES)) if i not in seen]
    ax.scatter([CITIES[i][0] for i in rest], [CITIES[i][1] for i in rest], s=48, color=C.subtle, zorder=3, edgecolors=C.bg, linewidths=1.5)
    ax.scatter([CITIES[i][0] for i in seen], [CITIES[i][1] for i in seen], s=48, color=C.primary, zorder=3, edgecolors=C.bg, linewidths=1.5)
    ax.set_title(f"Length = {total:.2f}", loc="center")
    ax.axis("off")
    ax.set_xlim(-0.05, 1.05); ax.set_ylim(-0.05, 1.05)
    return fig


_RS = best_run(lambda s: regret_steps(DM, s))
_GR = best_run(lambda s: greedy_steps(DM, s))
RLAB = ["Start city"] + [f"City {i} of 29" for i in range(1, 30)]


@figure("img/1-XXskYtdNStQ-YzRarM05Ng.webp", labels=RLAB,
        alt="Animation of the regretful insertion heuristic (k=2): it starts with one city and inserts the city with the highest regret each step, first placing far-away cities and then filling in, ending in the same crossing-free tour as the static figure.",
        note="Real code (regretful_insert with best start), one frame per inserted city; the final frame equals the static result.")
def anim_regret():
    return [frame_tour(t, l) for t, l in _RS]


@figure("img/0-tWsETU64_8qyUiPU.webp", labels=RLAB,
        alt="Animation of the greedy insertion heuristic on the same 30 cities: a small loop grows city by city and ends in a longer tour than the regretful heuristic.",
        note="Real code (greedy insertion, best start city), one frame per inserted city.")
def anim_greedy():
    return [frame_tour(t, l) for t, l in _GR]
