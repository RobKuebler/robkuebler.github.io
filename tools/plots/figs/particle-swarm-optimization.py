import numpy as np
from matplotlib.colors import ListedColormap
from charts import *
from registry import figure

HEAT = ListedColormap(seq_cmap(np.linspace(0, 0.62, 256)))


def sphere(x):
    return x[0] ** 2 + x[1] ** 2


def rastrigin(x):
    return 20 + x[0] ** 2 + x[1] ** 2 - 10 * (np.cos(2 * np.pi * x[0]) + np.cos(2 * np.pi * x[1]))


def pso(f, x, v, n_steps, w=0.8, c_cog=0.1, c_soc=0.1, seed=0):
    # the article's simple_pso, returning the state after n_steps
    rng = np.random.default_rng(seed)
    best_particle = x.copy()
    for _ in range(n_steps):
        bv = f(best_particle)
        best_global = x[:, [bv.argmin()]]
        r = rng.random(2)
        x = x + v
        v = w * v + c_cog * r[0] * (best_particle - x) + c_soc * r[1] * (best_global - x)
        imp = f(x) <= f(best_particle)
        best_particle[:, imp] = x[:, imp]
    return x, v


def panel(f, lim, n=64, nlev=16):
    fig, ax = fig_ax(420, 420)
    g = np.linspace(-lim, lim, n)
    X, Y = np.meshgrid(g, g)
    ax.contourf(X, Y, f(np.array([X, Y])), levels=nlev, cmap=HEAT, antialiased=True)  # raw: contour heatmap on a truncated seq_cmap, regions() is for class colours
    ax.set_xlim(-lim, lim); ax.set_ylim(-lim, lim); ax.set_aspect("equal")
    ax.grid(False); ax.axis("off")
    ax.plot([0], [0], "x", ms=11, mew=3, color=C.hi_stroke, zorder=6)  # raw: x marker at the minimum
    return fig, ax


def arrows(ax, x, v, scale=1.0):
    ax.quiver(x[0], x[1], v[0] * scale, v[1] * scale, angles="xy", scale_units="xy", scale=1, width=0.004, headwidth=4.5, headlength=5, color=C.ink, zorder=4)  # raw: velocity arrows
    scatter(ax, [(None, (x[0], x[1]), C.ink)])


def start():
    rng = np.random.default_rng(3)
    return rng.normal(0, 3, (2, 100)), rng.normal(0, 1, (2, 100))


@figure("img/1-uQrsCBvZ4pAL5bTXv1p_WA.webp", alt="Heatmap of f(x, y) = x² + y², dark toward the corners and light in the middle, with a marigold cross at the minimum (0, 0) and 100 random points scattered around it.", origin="approx", note="Fresh random swarm (normal, scale 3) as in the article's code; exact points differ.")
def static():
    x, v = start()
    fig, ax = panel(sphere, 6)
    scatter(ax, [(None, (x[0], x[1]), C.ink)])
    return fig


@figure("img/1-D2ZFWVgYCN50sSgJhs_Hlg.webp", alt="The same heatmap with every particle drawn with an arrow showing its random push direction; arrows point everywhere, unrelated to the minimum.", origin="approx", note="Fresh random swarm, arrows are the initial velocities (normal, scale 1).")
def push():
    x, v = start()
    fig, ax = panel(sphere, 6)
    arrows(ax, x, v, 1.6)
    return fig


@figure("img/1-tXCwNhxw8wjDtTmtgmH3ZQ.webp", alt="The same heatmap during a particle swarm run; each particle's arrow points back toward its own best position and the swarm's best position, so the arrows converge near the minimum.", origin="approx", note="State of the article's simple_pso after a few steps with a fresh seed.")
def attract():
    x, v = start()
    x, v = pso(sphere, x, v, 6)
    fig, ax = panel(sphere, 6)
    arrows(ax, x, v, 1.0)
    return fig


@figure("img/1-uO5MyVkhvGgZtPCzGtdfeg.webp", alt="Heatmap of the Rastrigin function, a regular grid of light local minima, with arrows from a particle swarm; many particles gather around the global minimum in the middle and some are stuck in other local minima.", origin="approx", note="Same simple_pso on the Rastrigin function, fresh seed, intermediate step.")
def rastrigin_fig():
    x, v = start()
    x, v = pso(rastrigin, x, v, 8)
    fig, ax = panel(rastrigin, 5.2, n=130, nlev=14)
    arrows(ax, x, v, 1.0)
    return fig


@figure("img/1-yZET8W58I8ZZQlpuOBNI6w.webp", alt="The same x² + y² heatmap; the whole swarm started in a small cluster away from the minimum and has collapsed into a tight blob that sits beside the marigold cross instead of on it.", origin="approx", note="simple_pso with all particles initialised in a small cluster away from (0, 0).")
def bad_init():
    rng = np.random.default_rng(4)
    x = rng.normal(0, 0.25, (2, 100)) + np.array([[-0.9], [1.6]])
    v = rng.normal(0, 0.1, (2, 100))
    x, v = pso(sphere, x, v, 100)
    fig, ax = panel(sphere, 6)
    scatter(ax, [(None, (x[0], x[1]), C.ink)])
    return fig
