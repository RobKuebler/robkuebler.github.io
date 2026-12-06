import random
import numpy as np
from style import *
from registry import figure

# ---- code from the article ----
def check_is_left(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0


def hull_naive(points):
    hull_edges = []
    for i, a in enumerate(points):
        for j, b in enumerate(points):
            if i != j:
                on_hull = True
                for k, c in enumerate(points):
                    if k not in (i, j) and not check_is_left(a, b, c):
                        on_hull = False
                        break
                if on_hull:
                    hull_edges.append((i, j))
    return hull_edges


def make_path(hull_edges):
    hull_dict = dict(hull_edges)
    hull = [hull_edges[0][0], hull_edges[0][1]]
    while hull[-1] != hull[0]:
        hull.append(hull_dict[hull[-1]])
    return hull


random.seed(123)
points = [(random.normalvariate(0, 1), random.normalvariate(0, 1)) for _ in range(20)]
P = np.array(points)
edges = hull_naive(points)
path = make_path(edges)
assert path == [4, 17, 7, 14, 10, 4], path     # the output printed in the article


def base(ax):
    ax.scatter(P[:, 0], P[:, 1], s=58, color=C.primary, zorder=4, edgecolor=C.bg, linewidth=1.25)
    ax.axis("off")
    ax.margins(0.06)


@figure("img/1-OzZCwTJZHhzHE5Ss7qLZCQ.webp",
        alt="Twenty points scattered in the plane, with five of them far out on the edges and the rest clustered in the middle: the input of the convex hull problem.")
def points_only():
    fig, ax = fig_ax(560, 390)
    base(ax)
    return fig


@figure("img/1-d4zCwjWDZrQQmPnaYoxC0A.webp",
        alt="The same twenty points with the convex hull drawn as a polygon through the five outermost points; all other points lie inside it.")
def hull():
    fig, ax = fig_ax(560, 390)
    ax.plot(P[path, 0], P[path, 1], color=C.c1, lw=2.25, zorder=3)
    base(ax)
    ax.scatter(P[path[:-1], 0], P[path[:-1], 1], s=58, color=C.c1, zorder=5, edgecolor=C.bg, linewidth=1.25)
    return fig


@figure("img/1-kta5URr-Eq0btU_NHiYeHg.webp",
        alt="100 random points in the unit square and the diagonal from (0,0) to (1,1). Points above-left of the line are coloured green, points below-right are coloured terracotta: the left-or-right test separates them correctly.",
        origin="approx", note="random points, seed fixed (the article draws them without a seed)")
def left_right():
    random.seed(5)
    pts = [(random.random(), random.random()) for _ in range(100)]
    left = np.array([check_is_left((0, 0), (1, 1), p) for p in pts])
    A = np.array(pts)
    fig, ax = fig_ax(560, 400)
    ax.plot([0, 1], [0, 1], color=C.ink, lw=1.5, zorder=2)
    ax.scatter(A[left, 0], A[left, 1], s=40, color=C.primary, zorder=3, edgecolor=C.bg, linewidth=1)
    ax.scatter(A[~left, 0], A[~left, 1], s=40, color=C.c1, zorder=3, edgecolor=C.bg, linewidth=1)
    ax.text(0.0, 1.04, "left of the line", color=C.primary, fontweight="bold", transform=ax.transAxes)
    ax.text(1.0, 1.04, "right of the line", color=C.c1, fontweight="bold", ha="right", transform=ax.transAxes)
    ax.set_xlim(-0.03, 1.03); ax.set_ylim(-0.03, 1.03)
    return fig


@figure("img/1-w9W9upD8aknNAiM6ZILfNA.webp",
        alt="The point set with a line segment between two inner points. Points lie on both sides of the segment, so it is not an edge of the convex hull.")
def not_hull():
    fig, ax = fig_ax(560, 390)
    ax.plot(P[[12, 13], 0], P[[12, 13], 1], color=C.c1, lw=2.25, zorder=3)
    base(ax)
    return fig
