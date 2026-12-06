import math
import random
import numpy as np
from style import *
from registry import figure

# --- the article's code -------------------------------------------------------------------
random.seed(123)
cities = [(random.random(), random.random()) for _ in range(30)]
distance_matrix = [[math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) for b in cities] for a in cities]

INITIAL = [0, 28, 12, 11, 15, 17, 21, 25, 14, 19, 20, 22, 16, 18, 9, 27, 5, 3, 29, 13, 24, 4, 10, 2, 26, 8, 1, 7, 23, 6, 0]


def tour_length(tour):
    return sum(distance_matrix[tour[i]][tour[i + 1]] for i in range(len(tour) - 1))


def compute_costs_around_some_cities(distance_matrix, tour, indices):
    return sum((distance_matrix[tour[index - 1]][tour[index]] + distance_matrix[tour[index]][tour[index + 1]] for index in indices))


def swap_step(distance_matrix, initial_result):
    best_result = initial_result
    for j in range(1, len(initial_result["tour"]) - 1):
        for i in range(1, j):
            new_tour = initial_result["tour"].copy()
            lost_length = compute_costs_around_some_cities(distance_matrix, new_tour, (i, j))
            new_tour[i], new_tour[j] = new_tour[j], new_tour[i]
            added_length = compute_costs_around_some_cities(distance_matrix, new_tour, (i, j))
            new_length = initial_result["length"] - lost_length + added_length
            new_result = {"tour": new_tour, "length": new_length}
            if new_result["length"] < best_result["length"]:
                best_result = new_result
    return best_result


def two_opt_step(distance_matrix, initial_result):
    best_result = initial_result
    for j in range(1, len(initial_result["tour"]) - 1):
        for i in range(1, j - 1):
            start = initial_result["tour"][:i]
            middle = initial_result["tour"][i:j]
            end = initial_result["tour"][j:]
            new_result = {
                "tour": start + list(reversed(middle)) + end,
                "length": initial_result["length"]
                - distance_matrix[start[-1]][middle[0]]
                - distance_matrix[middle[-1]][end[0]]
                + distance_matrix[start[-1]][middle[-1]]
                + distance_matrix[middle[0]][end[0]],
            }
            if new_result["length"] < best_result["length"]:
                best_result = new_result
    return best_result


def hill_climb(distance_matrix, initial_result, step_function, max_iter):
    best_result = initial_result
    counter = 0
    while True:
        new_result = step_function(distance_matrix, best_result)
        counter += 1
        if new_result["length"] < best_result["length"] and counter <= max_iter:
            best_result = new_result
        else:
            return best_result


def nearest_city(distance_matrix, start):
    unvisited = set(range(len(distance_matrix))) - {start}
    tour, length = [start], 0
    while unvisited:
        d, c = min((distance_matrix[tour[-1]][c], c) for c in unvisited)
        tour.append(c); length += d; unvisited.remove(c)
    return {"tour": tour + [start], "length": length + distance_matrix[tour[-1]][start]}


def draw(tour, changed=(), w=640, h=470):
    fig, ax = fig_ax(w, h)
    xs = [cities[c][0] for c in tour]; ys = [cities[c][1] for c in tour]
    ax.plot(xs, ys, color=C.primary, lw=1.75, zorder=1)
    ax.scatter([c[0] for c in cities], [c[1] for c in cities], s=46, color=C.primary, edgecolor=C.bg, linewidth=1.5, zorder=2)
    if changed:
        ax.scatter([cities[c][0] for c in changed], [cities[c][1] for c in changed], s=110, color=C.hi, edgecolor=C.bg, linewidth=2, zorder=3)
    ax.set_title(f"Length = {tour_length(tour):.2f}", loc="left", pad=10)
    ax.axis("off")
    ax.margins(0.04)
    return fig


@figure("img/1-482znPdo5OzINNUQW8QA2g.webp",
        alt="A tour through 30 random cities produced by the greedy insertion heuristic, length 4.95. The route winds around the unit square and has several long, slightly awkward edges.")
def initial():
    return draw(INITIAL)


@figure("img/1-0VOObQAE1YZC18n5p2K_ig.webp",
        alt="The same tour after the swap heuristic, length 4.84. Two pairs of cities were swapped (18 and 9, then 1 and 7), marked in orange; everything else is unchanged.")
def swapped():
    res = hill_climb(distance_matrix, {"tour": INITIAL, "length": tour_length(INITIAL)}, swap_step, max_iter=100)
    changed = [c for a, b in zip(INITIAL, res["tour"]) if a != b for c in (a, b)]
    return draw(res["tour"], changed=sorted(set(changed)))


@figure("img/1-4Rot0tmb_18jOAApvp5cwA.webp",
        alt="Tour found by the nearest city heuristic from city 0 followed by two-opt, length 4.65. It has no crossing edges and is shorter than the swap result.")
def nn_two_opt():
    start = nearest_city(distance_matrix, 0)
    res = hill_climb(distance_matrix, start, two_opt_step, max_iter=100)
    return draw(res["tour"])


# --- animations: one frame per step of the heuristic -----------------------------------------
def steps(start_tour, step_function, max_iter=100):
    res = {"tour": start_tour, "length": tour_length(start_tour)}
    out = [res]
    for _ in range(max_iter):
        new = step_function(distance_matrix, res)
        if new["length"] < res["length"] - 1e-12:
            res = new
            out.append(res)
        else:
            break
    return out


def frame(tour, changed=(), w=640, h=470):
    fig = draw(tour, changed=changed, w=w, h=h)
    ax = fig.axes[0]
    ax.set_xlim(-0.04, 1.04); ax.set_ylim(-0.04, 1.04)
    return fig


def anim(states, changed_between=True):
    figs, labels = [], []
    for i, st in enumerate(states):
        ch = ()
        if changed_between and i > 0:
            ch = sorted({c for a, b in zip(states[i - 1]["tour"], st["tour"]) if a != b for c in (a, b)})
        figs.append(frame(st["tour"], changed=ch))
        labels.append("Start" if i == 0 else f"Step {i} of {len(states) - 1}")
    return figs, labels


_ST_SWAP = steps(INITIAL, swap_step)
_ST_NN2OPT = steps(nearest_city(distance_matrix, 0)["tour"], two_opt_step)
random.seed(99)
_msg = list(range(30)); random.shuffle(_msg); _msg.append(_msg[0])
_ST_RND_2OPT = steps(_msg, two_opt_step)
_ST_RND_SWAP = steps(_msg, swap_step)


def _labels(st):
    return ["Start"] + [f"Step {i} of {len(st) - 1}" for i in range(1, len(st))]


@figure("img/1-LPZIZilPWn2WoLtWTNPqcQ.webp",
        alt="Animation, step by step, of the swap heuristic on the greedy insertion tour: start tour (length 4.95), then swapping cities 18 and 9, then 1 and 7 (length 4.84). Swapped cities are marked in orange.",
        origin="code", labels=_labels(_ST_SWAP))
def anim_swap():
    return anim(_ST_SWAP)[0]


@figure("img/1-4dLUGEsV5MuMot5itbi9Fg.webp",
        alt="Animation of the two-opt heuristic untangling the nearest city tour: three crossings are removed one after another, ending at length 4.65.",
        origin="code", labels=_labels(_ST_NN2OPT))
def anim_nn_two_opt():
    return anim(_ST_NN2OPT)[0]


@figure("img/1-p9Ab3D6X42DM85_r3zBLmg.webp",
        alt="Animation of the two-opt heuristic starting from a random tour full of crossings and untangling it step by step into a short tour.",
        origin="code", labels=_labels(_ST_RND_2OPT), note="random start tour regenerated (seed 99), the original shuffle is unknown")
def anim_rnd_two_opt():
    return anim(_ST_RND_2OPT)[0]


@figure("img/1-H3FAJiootaH2SubByeljhg.webp",
        alt="Animation of the swap heuristic starting from the same random tour: it improves the tour step by step but cannot remove all crossings.",
        origin="code", labels=_labels(_ST_RND_SWAP), note="random start tour regenerated (seed 99), the original shuffle is unknown")
def anim_rnd_swap():
    return anim(_ST_RND_SWAP)[0]
