import random, math
import numpy as np
from style import *
from registry import figure

random.seed(123)
cities = [(random.random(), random.random()) for _ in range(30)]
distance_matrix = [[math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) for b in cities] for a in cities]


def nearest_city(distance_matrix, start):
    tour = [start]
    total_length = 0
    unvisited_cities = set(range(len(distance_matrix))) - {start}
    while unvisited_cities:
        closest_city, min_distance = min(
            ((city, distance_matrix[tour[-1]][city]) for city in unvisited_cities), key=lambda x: x[1]
        )
        tour.append(closest_city)
        total_length += min_distance
        unvisited_cities.remove(closest_city)
    return {"tour": tour + [start], "length": total_length + distance_matrix[tour[-1]][start]}


def greedy_insert(distance_matrix, start):
    unvisited_cities = set(range(len(distance_matrix))) - {start}
    tour = [start, start]
    total_length = 0
    while unvisited_cities:
        total_length, best_i, best_city = min(
            (
                (
                    total_length - distance_matrix[tour[i - 1]][tour[i]] + distance_matrix[tour[i - 1]][city] + distance_matrix[city][tour[i]],
                    i,
                    city,
                )
                for city in unvisited_cities
                for i in range(1, len(tour))
            ),
            key=lambda x: x[0],
        )
        tour = tour[:best_i] + [best_city] + tour[best_i:]
        unvisited_cities.remove(best_city)
    return {"tour": tour, "length": total_length}


def random_walk(distance_matrix):
    n = len(distance_matrix)
    tour = list(range(n))
    random.shuffle(tour)
    tour.append(tour[0])
    return {"tour": tour, "length": sum([distance_matrix[tour[i]][tour[i + 1]] for i in range(n)])}


# the article draws three random tours after the cities; they are the 15th, 16th and 17th shuffle of the seeded stream
_walks = [random_walk(distance_matrix) for _ in range(17)]


def plot(result=None, lw=1.5):
    fig, ax = fig_ax(790, 540)
    xs = [c[0] for c in cities]; ys = [c[1] for c in cities]
    if result:
        t = result["tour"]
        ax.plot([cities[i][0] for i in t], [cities[i][1] for i in t], color=C.c4 if lw < 1.2 else C.primary, lw=lw, zorder=1, alpha=1 if lw > 1.2 else 0.8)
        ax.set_title(f"Length = {result['length']:.2f}", loc="center")
    ax.scatter(xs, ys, s=70, color=C.primary if not result or lw < 1.2 else C.hi if False else C.primary, zorder=3, edgecolor=C.bg, linewidth=1.2)
    ax.axis("off")
    ax.margins(0.04)
    return fig


@figure("img/1-bKsvvHZz_ganEk9pAFln7Q.webp", alt="Thirty randomly placed cities as dots on a square map, with no route drawn yet.", origin="code")
def cities_plot():
    return plot()


@figure("img/1-Ja7o_nM4hTbSnQHeLkw72w.webp", alt="Nearest city tour starting at city 0, length 5.17. It contains a loop in the bottom right and one long edge that crosses another.", origin="code")
def nearest0():
    return plot(nearest_city(distance_matrix, 0))


@figure("img/1-tpw4Ad0nAenRCrKt8vF2KQ.webp", alt="Nearest city tour with the best starting city, length 4.86: a shorter, cleaner tour than the first one.", origin="code")
def nearest_best():
    return plot(min((nearest_city(distance_matrix, s) for s in range(30)), key=lambda x: x["length"]))


@figure("img/1-482znPdo5OzINNUQW8QA2g.webp", alt="Greedy insertion tour with the best starting city, length 4.95: similar in quality to the nearest city tour.", origin="code")
def greedy_best():
    return plot(min((greedy_insert(distance_matrix, s) for s in range(30)), key=lambda x: x["length"]))


@figure("img/1-dqi3veKr_EF5vbluA7NVww.webp", alt="A random tour through the same 30 cities with many crossing edges, length 15.86.", origin="code")
def rand_a():
    return plot(_walks[16], lw=1.0)


@figure("img/1-9QjIa_4i3xtEP6nGZ-poBQ.webp", alt="A random tour through the same 30 cities with many crossing edges, length 16.66.", origin="code")
def rand_b():
    return plot(_walks[15], lw=1.0)


@figure("img/1-ZeDDbnkWbh5q3b0MquuE6Q.webp", alt="A random tour through the same 30 cities with many crossing edges, length 12.97.", origin="code")
def rand_c():
    return plot(_walks[14], lw=1.0)


# --- animations ---------------------------------------------------------------------------
def _aframe(partial_tour, length, label_fn=None):
    fig, ax = fig_ax(640, 470)
    if partial_tour:
        ax.plot([cities[i][0] for i in partial_tour], [cities[i][1] for i in partial_tour], color=C.primary, lw=1.75, zorder=1)
        ax.set_title(f"Length = {length:.2f}", loc="left", pad=10)
    ax.scatter([c[0] for c in cities], [c[1] for c in cities], s=46, color=C.primary, edgecolor=C.bg, linewidth=1.5, zorder=2)
    if partial_tour:
        last = partial_tour[-1] if label_fn is None else label_fn
        ax.scatter([cities[last][0]], [cities[last][1]], s=110, color=C.hi, edgecolor=C.bg, linewidth=2, zorder=3)
    ax.axis("off")
    ax.set_xlim(-0.04, 1.04); ax.set_ylim(-0.04, 1.04)
    return fig


def _plen(t):
    return sum(distance_matrix[t[i]][t[i + 1]] for i in range(len(t) - 1))


_nn_tour = nearest_city(distance_matrix, 0)["tour"]
_NN_LABELS = ["Start"] + [f"Step {i} of {len(_nn_tour) - 1}" for i in range(1, len(_nn_tour))]


@figure("img/1-5O_0y-3B7n_1eEI833H8MA.webp",
        alt="Animation of the nearest city heuristic starting at city 0: each step walks to the closest unvisited city (the newest city is marked in orange), finally returning to the start.",
        origin="code", labels=_NN_LABELS)
def anim_nearest():
    figs = [_aframe(None, 0)]
    for i in range(2, len(_nn_tour) + 1):
        t = _nn_tour[:i]
        figs.append(_aframe(t, _plen(t)))
    return figs


_gi = min((greedy_insert(distance_matrix, s) for s in range(30)), key=lambda x: x["length"])


def _greedy_states(start):
    unvisited = set(range(30)) - {start}
    tour = [start, start]
    states = [list(tour)]
    new = [None]
    while unvisited:
        best = min(((_plen(tour[:i] + [c] + tour[i:]), i, c) for c in unvisited for i in range(1, len(tour))), key=lambda x: x[0])
        _, i, c = best
        tour = tour[:i] + [c] + tour[i:]
        unvisited.remove(c)
        states.append(list(tour)); new.append(c)
    return states, new


_GSTART = _gi["tour"][0]
_GSTATES, _GNEW = _greedy_states(_GSTART)
_G_LABELS = ["Start"] + [f"Step {i} of {len(_GSTATES) - 1}" for i in range(1, len(_GSTATES))]


@figure("img/1-KwzSgPe-lGwtHQSt3W9sdA.webp",
        alt="Animation of the greedy insertion heuristic: in each step the city that increases the tour length least is inserted at its best position (marked in orange), until all 30 cities are on the tour.",
        origin="code", labels=_G_LABELS)
def anim_greedy():
    figs = [_aframe(None, 0)]
    for st, c in list(zip(_GSTATES, _GNEW))[1:]:
        figs.append(_aframe(st, _plen(st), label_fn=c))
    return figs
