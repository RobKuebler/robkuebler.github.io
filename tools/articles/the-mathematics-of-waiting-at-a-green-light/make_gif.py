"""Two GIFs, each with three queues of 10 cars that share the same reaction times:
queues.gif (hero: everybody watches / 80% watch / everybody follows) and
blocks.gif (followers at fixed positions, light watchers tail them).

    tools/plots/.venv/bin/python make_gif.py   # writes writing/the-mathematics-of-waiting-at-a-green-light/img/*.gif
"""
import pathlib, sys
import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter
from matplotlib.patches import FancyBboxPatch, Ellipse

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "tools/plots"))
from style import C  # palette

c, mu, sigma = 0.2719, -0.0278, 0.6585  # the fitted reaction time distribution (cell "params")
N, P = 10, 0.8
CAR, GAP, ACC, VMAX = 4.5, 2.0, 2.5, 13.9  # metres, m/s^2, m/s (50 km/h)
STOP = 0.0  # stop line; queue extends to the left


def start_times(R, watches):
    t, out = 0.0, []
    for r, w in zip(R, watches):
        t = max(t, r) if w else t + r
        out.append(t)
    return np.array(out)


# pick a seed whose queues look like the averages: 14.8 s, 3.2 s and two followers with about 5 s for car 10
for seed in range(10_000):
    rng = np.random.default_rng(seed)
    R = c + rng.lognormal(mu, sigma, N)
    watches = rng.random(N) < P
    watches[0] = True  # car 1 has nobody in front, it always reacts to the light
    lanes = [start_times(R, np.ones(N, bool)), start_times(R, watches), start_times(R, np.zeros(N, bool))]
    if (abs(lanes[0][-1] - 3.2) < 0.2 and abs(lanes[2][-1] - 14.8) < 0.4 and (~watches).sum() == 2
            and abs(lanes[1][-1] - 5.2) < 0.4 and not watches[1] and watches[-1]):
        break
print("seed", seed, [round(l[-1], 1) for l in lanes], watches)

x0 = STOP - GAP / 2 - CAR / 2 - np.arange(N) * (CAR + GAP)  # car centres at rest


def position(x_rest, t, t_start):
    s = np.clip(t - t_start, 0, None)
    t_acc = VMAX / ACC
    d = np.where(s < t_acc, ACC * s**2 / 2, ACC * t_acc**2 / 2 + VMAX * (s - t_acc))
    return x_rest + d


def animate(kinds, titles, name, T_END):
    lanes = [start_times(R, kind) for kind in kinds]
    FPS, SPEED = 12, 1.5
    times = np.r_[np.full(FPS, -0.01), np.arange(0, T_END, SPEED / FPS), np.full(int(2.5 * FPS), T_END)]

    fig = plt.figure(figsize=(640 / 72, 330 / 72), dpi=72)
    fig.patch.set_facecolor(C.bg)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(x0[-1] - 4, 26)
    ax.set_ylim(-2.6, 3 * 4.2 + 1.2)
    ax.axis("off")

    cars, labels, lights = [], [], []
    for k, (kind, title) in enumerate(zip(kinds, titles)):
        y = (2 - k) * 4.2
        ax.plot([x0[-1] - 4, 26], [y - 1.25, y - 1.25], color=C.axis, lw=1.25)
        ax.plot([STOP, STOP], [y - 1.25, y + 1.25], color=C.ink, lw=2.5)
        ax.text(x0[-1] - 3, y + 2.1, title, fontsize=14, fontweight="bold", color=C.ink, va="center")
        lane_cars = []
        for i in range(N):
            col = C.primary if kind[i] else C.c1
            p = FancyBboxPatch((x0[i] - CAR / 2, y - 0.7), CAR, 1.4, boxstyle="round,pad=0,rounding_size=0.5", fc=col, ec="none", zorder=3)
            ax.add_patch(p)
            lane_cars.append(p)
        cars.append(lane_cars)
        labels.append(ax.text(-2, y + 2.1, "", fontsize=13, color=C.ink, ha="right", va="center"))
        # traffic light, sized in pixels because x and y data units have different pixel lengths
        kx = 640 / (ax.get_xlim()[1] - ax.get_xlim()[0])  # pixels per metre
        ky = 330 / (ax.get_ylim()[1] - ax.get_ylim()[0])  # pixels per lane unit
        w, h, d = 20 / kx, 46 / ky, 13  # housing width, housing height, lamp diameter in px
        left, bottom = STOP + 0.8, y - 0.5
        ax.add_patch(FancyBboxPatch((left, bottom), w, h, boxstyle=f"round,pad=0,rounding_size={6 / kx}", mutation_aspect=kx / ky, fc=C.ink, ec="none", zorder=3))
        red = Ellipse((left + w / 2, bottom + 0.73 * h), d / kx, d / ky, fc=C.stop, ec="none", zorder=4)
        green = Ellipse((left + w / 2, bottom + 0.27 * h), d / kx, d / ky, fc=C.muted, ec="none", zorder=4)
        ax.add_patch(red); ax.add_patch(green)
        lights.append((red, green))

    clock = ax.text(x0[-1] - 3, -2.0, "", fontsize=13, color=C.muted, va="center")
    ax.text(-22, -2.0, "■ follows the car in front", fontsize=12.5, color=C.c1, va="center", fontweight="bold")
    ax.text(-46, -2.0, "■ watches the light", fontsize=12.5, color=C.primary, va="center", fontweight="bold")

    def draw(frame):
        t = times[frame]
        for k in range(3):
            xs = position(x0, t, lanes[k])
            for p, x in zip(cars[k], xs):
                p.set_x(x - CAR / 2)
            red, green = lights[k]
            red.set_facecolor(C.stop if t < 0 else C.muted)
            green.set_facecolor(C.muted if t < 0 else C.go)
            labels[k].set_text(f"car 10 starts after {lanes[k][-1]:.1f} s" if t >= lanes[k][-1] else "")
        clock.set_text(f"t = {max(t, 0):4.1f} s")
        return []

    anim = FuncAnimation(fig, draw, frames=len(times))
    out = ROOT / f"writing/the-mathematics-of-waiting-at-a-green-light/img/{name}.gif"
    out.parent.mkdir(parents=True, exist_ok=True)
    anim.save(out, writer=PillowWriter(fps=FPS), savefig_kwargs={"facecolor": C.bg})
    plt.close(fig)
    print("wrote", out.relative_to(ROOT), f"{out.stat().st_size / 1e6:.1f} MB", [round(l[-1], 1) for l in lanes])


animate(
    [np.ones(N, bool), watches, np.zeros(N, bool)],
    ["Everybody watches the light", "80% watch the light", "Everybody follows the car in front"],
    "queues", T_END=17.0,
)


# blocks.gif: followers at fixed positions, same reaction times in all three lanes
def mixed(followers):
    w = np.ones(N, bool)
    w[[f - 1 for f in followers]] = False
    return w


patterns = [[4], [3, 7], [3, 6, 9]]
blocks = [mixed(f) for f in patterns]


def tight(R):
    # every light watcher behind a follower starts together with the car in front
    for w in blocks:
        T = start_times(R, w)
        first = np.argmin(w)
        if any(w[i] and T[i] > T[i - 1] for i in range(first + 1, N)):
            return False
    return True


for seed in range(10_000):
    R = c + np.random.default_rng(seed).lognormal(mu, sigma, N)
    if tight(R) and R[0] < 1.8 and all(abs(R[f - 1] - 1.48) < 0.35 for p in patterns for f in p):
        break
print("blocks seed", seed)
animate(blocks, ["1 follower", "2 followers", "3 followers"], "blocks", T_END=9.0)
