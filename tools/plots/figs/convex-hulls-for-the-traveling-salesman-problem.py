import math
import random
import numpy as np
from style import *
from registry import figure


def check_is_left(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0


def gift_wrapping(points):
    start = min(enumerate(points), key=lambda x: x[1])[0]
    hull = []
    n = len(points)
    while True:
        hull.append(start)
        end = (start + 1) % n
        for other in range(n):
            if check_is_left(points[start], points[end], points[other]):
                end = other
        if end == hull[0]:
            return hull + [end]
        start = end


def greedy_insert(distance_matrix, start_tour):
    unvisited_cities = set(range(len(distance_matrix))) - set([city for city in start_tour])
    tour = start_tour.copy()
    total_length = sum([distance_matrix[tour[i]][tour[i + 1]] for i in range(len(tour) - 1)])
    while unvisited_cities:
        total_length, best_i, best_city = min(
            (
                (
                    total_length
                    - distance_matrix[tour[i - 1]][tour[i]]
                    + distance_matrix[tour[i - 1]][city]
                    + distance_matrix[city][tour[i]],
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


random.seed(123)
cities = [(random.random(), random.random()) for _ in range(30)]
D = [[math.dist(a, b) for b in cities] for a in cities]
HULL = gift_wrapping(cities)
RESULT = greedy_insert(D, HULL)


def tour_len(t):
    return sum(D[t[i]][t[i + 1]] for i in range(len(t) - 1))


def optimal_tour():
    """Best of many random-restart 2-opt + or-opt runs (n = 30, finds the optimum in practice)."""
    rng = random.Random(0)
    n = len(cities)
    best = None
    for _ in range(300):
        t = list(range(n)); rng.shuffle(t); t.append(t[0])
        improved = True
        while improved:
            improved = False
            for i in range(1, n - 1):
                for j in range(i + 1, n):
                    d = D[t[i - 1]][t[j]] + D[t[i]][t[j + 1]] - D[t[i - 1]][t[i]] - D[t[j]][t[j + 1]]
                    if d < -1e-12:
                        t[i:j + 1] = reversed(t[i:j + 1]); improved = True
            for seg in (1, 2, 3):
                for i in range(1, n - seg + 1):
                    s = t[i:i + seg]
                    rest = t[:i] + t[i + seg:]
                    base = tour_len(t)
                    for k in range(1, len(rest)):
                        for cand in (s, s[::-1]):
                            nt = rest[:k] + cand + rest[k:]
                            if tour_len(nt) < base - 1e-12:
                                t = nt; base = tour_len(nt); improved = True; break
                        else:
                            continue
                        break
        if best is None or tour_len(t) < tour_len(best) - 1e-12:
            best = t
    return best


def draw_cities(ax, tour=None):
    xs = [c[0] for c in cities]; ys = [c[1] for c in cities]
    if tour:
        ax.plot([cities[i][0] for i in tour], [cities[i][1] for i in tour], color=C.ink, lw=1.5, zorder=1)
    ax.scatter(xs, ys, s=46, color=C.primary, zorder=3, edgecolor=C.bg, linewidth=1.5)
    ax.set_aspect("equal"); ax.axis("off")


@figure("img/1-Vfmj4XHNsB4cUE5RbdH8Cg.webp",
        alt="A tour through 30 random cities that starts from the convex hull and inserts the remaining cities greedily; its total length is 4.72.", origin="code")
def hull_greedy_tour():
    fig, ax = fig_ax(560, 430)
    draw_cities(ax, RESULT["tour"])
    ax.set_title(f"Length = {RESULT['length']:.2f}", loc="center", fontsize=17, pad=8)
    return fig


@figure("img/1-_k5ztHcrWqQ4JvdmHOUF3w.webp",
        alt="Optimal tour through the 30 cities with the convex hull dashed. The seven hull cities, numbered 1 to 7, are visited in the same order along the tour as along the hull.", origin="approx",
        note="Optimal tour found with random-restart 2-opt + or-opt (n=30) instead of the exact solver used originally.")
def optimal_with_hull():
    tour = optimal_tour()
    fig, ax = fig_ax(560, 480)
    hull = HULL
    ax.plot([cities[i][0] for i in hull], [cities[i][1] for i in hull], color=C.muted, lw=1.5, ls=(0, (4, 3)), zorder=0)
    draw_cities(ax, tour)
    # hull labels in tour order: start at the top-left city and go clockwise
    hv = hull[:-1]
    start = min(hv, key=lambda i: (cities[i][0] - 0) ** 2 + (cities[i][1] - 1) ** 2)
    k = hv.index(start)
    order = hv[k:] + hv[:k]
    if cities[order[1]][0] < cities[order[0]][0] + 0.05 and cities[order[1]][1] < cities[order[0]][1] - 0.2:
        order = [order[0]] + order[1:][::-1]
    cx = np.mean([cities[i][0] for i in hv]); cy = np.mean([cities[i][1] for i in hv])
    for n_, i in enumerate(order, 1):
        x, y = cities[i]
        dx, dy = x - cx, y - cy; L = math.hypot(dx, dy)
        ax.annotate(str(n_), (x, y), (14 * dx / L, 14 * dy / L), textcoords="offset points", ha="center", va="center", color=C.ink, fontsize=15, fontweight="bold")
    ax.plot([], [], color=C.ink, lw=1.5, label="Optimal tour")
    ax.plot([], [], color=C.muted, lw=1.5, ls=(0, (4, 3)), label="Convex hull")
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, 0.02), ncol=2)
    return fig



# ======== animation: hull first, then greedy insertion ========
def insertion_steps(start_tour):
    unv = set(range(len(D))) - set(start_tour)
    tour = start_tour.copy()
    total = sum(D[tour[i]][tour[i + 1]] for i in range(len(tour) - 1))
    snaps = [(tour[:], total)]
    while unv:
        total, bi, bc = min(((total - D[tour[i - 1]][tour[i]] + D[tour[i - 1]][c] + D[c][tour[i]], i, c) for c in unv for i in range(1, len(tour))), key=lambda x: x[0])
        tour = tour[:bi] + [bc] + tour[bi:]; unv.remove(bc)
        snaps.append((tour[:], total))
    return snaps


_IS = insertion_steps(HULL)
HLAB = ["Step 1: the cities", "Step 2: convex hull"] + [f"Step 3: insert city {i} of {len(_IS) - 1}" for i in range(1, len(_IS))]


def frame_hull(tour, total):
    fig, ax = fig_ax(560, 430)
    if tour is not None:
        draw_cities(ax, tour)
        ax.set_title(f"Length = {total:.2f}", loc="center", fontsize=17, pad=8)
    else:
        draw_cities(ax)
        ax.set_title("Length = 0.00", loc="center", fontsize=17, pad=8)
    ax.set_xlim(-0.04, 1.04); ax.set_ylim(-0.04, 1.04)
    return fig


@figure("img/1-cZzKPzCMZduJ9E7jdKpT7Q.webp", labels=HLAB,
        alt="Animation of the convex hull insertion meta algorithm: the 30 cities, then their convex hull as the first tour, then the remaining cities inserted one by one at the cheapest position until the tour has length 4.72.",
        note="Real code (gift wrapping, then greedy_insert), one frame per step; the final frame equals the static tour.")
def anim_hull():
    return [frame_hull(None, 0)] + [frame_hull(t, l) for t, l in _IS]
