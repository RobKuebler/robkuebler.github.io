import math
import random
import numpy as np
from style import *
from registry import figure

# --- the article's code -------------------------------------------------------------------
random.seed(123)
cities = [(0.5, 0.5)] + [(random.random(), random.random()) for _ in range(30)]
distance_matrix = [[math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) for b in cities] for a in cities]


def nearest_city(distance_matrix, depot, n_vehicles):
    unvisited_cities = set(range(len(distance_matrix))) - {depot}
    tours = [[depot] for vehicle in range(n_vehicles)]
    lengths = [0 for vehicle in range(n_vehicles)]
    while unvisited_cities:
        min_distance, closest_city, best_vehicle = min(
            ((distance_matrix[tours[vehicle][-1]][city], city, vehicle) for city in unvisited_cities for vehicle in range(n_vehicles)),
            key=lambda x: x[0],
        )
        tours[best_vehicle].append(closest_city)
        lengths[best_vehicle] += min_distance
        unvisited_cities.remove(closest_city)
    return [{"tour": tours[v] + [depot], "length": lengths[v] + distance_matrix[tours[v][-1]][depot]} for v in range(n_vehicles)]


def greedy_insert(distance_matrix, depot, n_vehicles):
    unvisited_cities = set(range(len(distance_matrix))) - {depot}
    tours = [[depot, depot] for vehicle in range(n_vehicles)]
    lengths = [0 for vehicle in range(n_vehicles)]
    while unvisited_cities:
        best_length, best_city, best_vehicle, best_i = min(
            (
                (lengths[v] - distance_matrix[tours[v][i - 1]][tours[v][i]] + distance_matrix[tours[v][i - 1]][city] + distance_matrix[city][tours[v][i]], city, v, i)
                for city in unvisited_cities
                for v in range(n_vehicles)
                for i in range(1, len(tours[v]))
            ),
            key=lambda x: x[0],
        )
        tours[best_vehicle] = tours[best_vehicle][:best_i] + [best_city] + tours[best_vehicle][best_i:]
        lengths[best_vehicle] = best_length
        unvisited_cities.remove(best_city)
    return [{"tour": tours[v], "length": lengths[v]} for v in range(n_vehicles)]


COLORS = [C.primary, C.c1, C.c4]


def base(title=True, result=None):
    fig, ax = fig_ax(640, 470)
    total = 0
    for v, r in enumerate(result or []):
        t = r["tour"]
        ax.plot([cities[c][0] for c in t], [cities[c][1] for c in t], color=COLORS[v], lw=1.75, zorder=1)
        total += r["length"]
    ax.scatter([c[0] for c in cities[1:]], [c[1] for c in cities[1:]], s=46, color=C.ink if not result else C.muted, edgecolor=C.bg, linewidth=1.5, zorder=2)
    ax.scatter([0.5], [0.5], s=130, color=C.hi, edgecolor=C.bg, linewidth=2, zorder=3)
    if result and title:
        ax.set_title(f"Length = {total:.2f}", loc="left", pad=10)
    ax.axis("off")
    ax.margins(0.04)
    return fig, ax


@figure("img/1-MJyhup3pE4iV8oE3cHGQpA.webp",
        alt="Three delivery tours, drawn in three colours, all starting and ending at the central depot (orange): one covers the left half, one the upper right, one the lower right.")
def overview():
    return base(title=False, result=nearest_city(distance_matrix, 0, 3))[0]


@figure("img/1-DoenXecyVpzO8jhCPvYvDQ.webp",
        alt="Scatter plot of 30 random customer locations in the unit square, with the depot in the centre highlighted and labelled.")
def scatter():
    fig, ax = base(title=False)
    ax.annotate("depot", (0.5, 0.5), (0.62, 0.43), textcoords="data", color=C.ink, fontsize=14, fontweight="600", va="center",
                arrowprops=dict(arrowstyle="-", color=C.muted, lw=1.25, shrinkA=2, shrinkB=7))
    return fig


@figure("img/1-fayMd83ry7TzcaPrjOeccA.webp",
        alt="Result of the nearest city heuristic for three vehicles, total length 5.53. The three tours fan out from the depot without much overlap.")
def nearest():
    return base(result=nearest_city(distance_matrix, 0, 3))[0]


@figure("img/1-ockWhY7lQdRFuSLUc5LQAA.webp",
        alt="Result of the greedy insertion heuristic for three vehicles, total length 5.88. The tours overlap more than with the nearest city heuristic and are longer.")
def greedy():
    return base(result=greedy_insert(distance_matrix, 0, 3))[0]



# ======== animations: one frame per added city ========
def frame_vrp(tours_pts, visited, closed):
    fig, ax = fig_ax(640, 470)
    total = 0
    for v, t in enumerate(tours_pts):
        if len(t) > 1:
            ax.plot([cities[c][0] for c in t], [cities[c][1] for c in t], color=COLORS[v], lw=1.75, zorder=1)
            total += sum(distance_matrix[t[i]][t[i + 1]] for i in range(len(t) - 1))
    vis = [c for c in range(1, len(cities)) if c in visited]
    unv = [c for c in range(1, len(cities)) if c not in visited]
    ax.scatter([cities[c][0] for c in unv], [cities[c][1] for c in unv], s=46, color=C.ink, edgecolor=C.bg, linewidth=1.5, zorder=2)
    ax.scatter([cities[c][0] for c in vis], [cities[c][1] for c in vis], s=46, color=C.muted, edgecolor=C.bg, linewidth=1.5, zorder=2)
    ax.scatter([0.5], [0.5], s=130, color=C.hi, edgecolor=C.bg, linewidth=2, zorder=3)
    ax.set_title(f"Length = {total:.2f}", loc="left", pad=10)
    ax.axis("off"); ax.margins(0.04)
    return fig


def nearest_steps(dm, depot, n_vehicles):
    unv = set(range(len(dm))) - {depot}
    tours = [[depot] for _ in range(n_vehicles)]
    snaps = [([t[:] for t in tours], set())]
    while unv:
        _, c, v = min(((dm[tours[v][-1]][c], c, v) for c in unv for v in range(n_vehicles)), key=lambda x: x[0])
        tours[v].append(c); unv.remove(c)
        snaps.append(([t[:] for t in tours], set(range(len(dm))) - unv - {depot}))
    snaps.append(([t + [depot] for t in tours], set(range(1, len(dm)))))
    return snaps


def greedy_steps(dm, depot, n_vehicles):
    unv = set(range(len(dm))) - {depot}
    tours = [[depot, depot] for _ in range(n_vehicles)]
    lengths = [0] * n_vehicles
    snaps = [([t[:] for t in tours], set())]
    while unv:
        bl, bc, bv, bi = min(((lengths[v] - dm[tours[v][i - 1]][tours[v][i]] + dm[tours[v][i - 1]][c] + dm[c][tours[v][i]], c, v, i)
                              for c in unv for v in range(n_vehicles) for i in range(1, len(tours[v]))), key=lambda x: x[0])
        tours[bv] = tours[bv][:bi] + [bc] + tours[bv][bi:]; lengths[bv] = bl; unv.remove(bc)
        snaps.append(([t[:] for t in tours], set(range(len(dm))) - unv - {depot}))
    return snaps


_NS = nearest_steps(distance_matrix, 0, 3)
_GS = greedy_steps(distance_matrix, 0, 3)
NEAREST_LABELS = ["Start"] + [f"City {i} of 30" for i in range(1, 31)] + ["Back to the depot"]
GREEDY_LABELS = ["Start"] + [f"City {i} of 30" for i in range(1, 31)]


@figure("img/1-IrOcJn0kNGCOjQUuCude9Q.webp", labels=NEAREST_LABELS,
        alt="Animation of the nearest city heuristic with three vehicles: starting at the depot, each step sends the vehicle that is closest to an unvisited city to that city, until all 30 cities are served and the vehicles return to the depot; final length 5.53.",
        note="Real code (nearest_city), one frame per added city; the final frame equals the static result.")
def anim_nearest():
    return [frame_vrp(t, v, i == len(_NS) - 1) for i, (t, v) in enumerate(_NS)]


@figure("img/1-vhwENerfSmOHwsoHyDxeIA.webp", labels=GREEDY_LABELS,
        alt="Animation of the greedy insertion heuristic with three vehicles: at each step the city and tour position that lengthen the total route the least is inserted, until all 30 cities are served; final length 5.88.",
        note="Real code (greedy_insert), one frame per inserted city; the final frame equals the static result.")
def anim_greedy():
    return [frame_vrp(t, v, False) for t, v in _GS]
