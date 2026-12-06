import numpy as np
import networkx as nx
from scipy.optimize import milp, LinearConstraint, Bounds
from charts import *
from registry import figure


def cameras(graph):
    """the article's LP: minimise the number of cameras such that every edge (corridor) has a camera at one end"""
    n = graph.number_of_nodes()
    A = np.zeros((graph.number_of_edges(), n))
    for k, (u, v) in enumerate(graph.edges()):
        A[k, u] = A[k, v] = 1
    res = milp(np.ones(n), constraints=LinearConstraint(A, lb=1), integrality=np.ones(n), bounds=Bounds(0, 1))
    return np.round(res.x).astype(int)


def draw(graph, pos, chosen=None, w=640, h=460, pad=0.1, s=1150):
    fig, ax = fig_ax(w, h)
    ax.axis("off")
    for u, v in graph.edges():
        lines(ax, [(None, ([pos[u][0], pos[v][0]], [pos[u][1], pos[v][1]]), C.subtle)], solid_capstyle="round")
    for i in graph.nodes():
        on = chosen is not None and chosen[i] == 1
        ax.scatter([pos[i][0]], [pos[i][1]], s=s, color=C.primary if on else C.soft, edgecolors=C.primary if on else C.soft2, linewidths=1.75, zorder=3)  # raw: huge numbered node discs, size is the point
        ax.text(pos[i][0], pos[i][1], str(i), ha="center", va="center", fontsize=14.5, color=C.bg if on else C.ink, fontweight="bold" if on else "normal", zorder=4)
    xs = np.array([p[0] for p in pos.values()]); ys = np.array([p[1] for p in pos.values()])
    dx = (xs.max() - xs.min()) * pad; dy = (ys.max() - ys.min()) * pad * 1.2
    ax.set_xlim(xs.min() - dx, xs.max() + dx); ax.set_ylim(ys.min() - dy, ys.max() + dy)
    return fig


@figure("img/1-X-09lSvajLTSAm5-Lg2uBA.webp", origin="code",
        alt="A small museum graph with five rooms numbered 0 to 4: 0 connects to 1 and 2, both connect to 3, and 3 connects to 4.")
def small():
    positions = {0: (0, 0), 1: (0.7, 0.7), 2: (0.7, -0.7), 3: (1.4, 0), 4: (2.4, 0)}
    graph = nx.Graph([(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)])
    x = cameras(graph); print("small", x)
    return draw(graph, positions, h=300)


graph = nx.random_graphs.gnp_random_graph(20, 0.1, seed=4)
positions = nx.spring_layout(graph, seed=4)


@figure("img/1-msmU1n_-eW4fK5JtOsHRgw.webp", origin="code",
        alt="A random graph of 20 numbered nodes (seed 4) with a few cycles and several dangling nodes.")
def medium():
    return draw(graph, positions, s=900)


@figure("img/1-YHLDXS7iUbzjKqYMZl1v0Q.webp", origin="code",
        alt="The same 20-node graph with the nine optimal camera nodes highlighted in green: 5, 8, 9, 11, 13, 14, 15, 16 and 18.")
def solved():
    x = cameras(graph); print("solved", x.sum(), np.where(x == 1)[0])
    return draw(graph, positions, chosen=x, s=900)
