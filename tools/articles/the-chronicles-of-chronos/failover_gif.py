"""Animated version of the failover figure for The Chronicles of Chronos (site and TDS).

Frames: Chronos-3 forecast without text -> the note is typed in -> the forecast with text -> what actually happened.
Data: figdata.json, written by the article's own code (run_cells.py). Output: writing/the-chronicles-of-chronos/img/failover.gif

Run from anywhere:  tools/plots/.venv/bin/python tools/articles/the-chronicles-of-chronos/failover_gif.py [FONT_DIR]
FONT_DIR may hold static Figtree TTFs (the site only ships woff2); without it, matplotlib falls back to DejaVu Sans.
"""
import io
import json
import pathlib
import sys

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "tools" / "plots"))

import matplotlib  # noqa: E402

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import font_manager  # noqa: E402
from PIL import Image  # noqa: E402
from style import C  # noqa: E402  (palette + house rcParams)

if len(sys.argv) > 1:
    for ttf in pathlib.Path(sys.argv[1]).glob("*.ttf"):
        font_manager.fontManager.addfont(str(ttf))

OUT = ROOT / "writing" / "the-chronicles-of-chronos" / "img" / "failover.gif"
D = json.loads((HERE / "figdata.json").read_text())
hist = np.array(D["fail_hist"])
truth = np.array(D["fail_test"])
without = np.array(D["fail_without"])  # (lo, mid, hi)
with_text = np.array(D["fail_with"])
th = np.arange(-len(hist), 0) / 12  # hours from the forecast start
tf = np.arange(len(truth)) / 12
NOTE = "Note: the traffic comes back on January 31 at 12:00,\nover about three hours."
STEPS = ["1  Forecast without text", "2  Add a note", "3  Forecast with text", "4  What actually happened"]
W, H, DPI = 640, 360, 144  # natural size in px, rendered at 2x -> 1280 x 720
YMAX = 1.12 * max(truth.max(), with_text[2].max(), hist.max())


def ease(x):
    return 0.5 - 0.5 * np.cos(np.pi * np.clip(x, 0, 1))


def frame(step, grow_without=1.0, note_chars=0, morph=0.0, grow_truth=0.0):
    fig = plt.figure(figsize=(W / 72, H / 72), dpi=DPI / 2, facecolor="#ffffff")
    ax = fig.add_axes([0.1, 0.15, 0.86, 0.7])
    ax.set_facecolor("#ffffff")
    ax.plot(th, hist, color=C.muted, lw=1.1)
    ax.axvline(0, color=C.axis, lw=1.25)
    ax.set_xlim(th[0], tf[-1])
    ax.set_ylim(-0.03 * YMAX, YMAX)
    ax.set_xlabel("hours from the forecast start", fontsize=13)
    ax.set_ylabel("CPU demand", fontsize=13)
    ax.tick_params(labelsize=12)
    fig.text(0.1, 0.92, STEPS[step], fontsize=15, fontweight=600, color=C.ink)
    ax.text(-2, 0.93 * YMAX, "history", ha="right", va="top", fontsize=12, color=C.muted)
    ax.text(2, 0.93 * YMAX, "forecast", ha="left", va="top", fontsize=12, color=C.muted)

    # forecast without text: stays a ghost once the text forecast is there
    n = int(round(grow_without * len(tf)))
    if n > 1:
        a = 1.0 - 0.6 * ease(morph)
        lo, mid, hi = without[:, :n]
        ax.fill_between(tf[:n], lo, hi, color=C.c1, alpha=0.16 * a, lw=0)
        ax.plot(tf[:n], mid, color=C.c1, lw=2, alpha=a)
        if n == len(tf):
            ax.text(tf[-1], mid[-1] + 0.05 * YMAX, "without text", ha="right", va="bottom", fontsize=12, color=C.c1, alpha=a)

    if morph > 0:  # the forecast moves from the no-text forecast to the text forecast
        m = ease(morph)
        lo, mid, hi = (1 - m) * without + m * with_text
        ax.fill_between(tf, lo, hi, color=C.primary, alpha=0.14 * m, lw=0)
        ax.plot(tf, mid, color=C.primary, lw=2, alpha=0.35 + 0.65 * m)
        if morph >= 1:
            k = int(np.argmax(with_text[1][: 24 * 12]))
            ax.annotate("with text", (tf[k], with_text[1][k]), xytext=(tf[k] + 4, with_text[1][k] + 0.06 * YMAX),
                        fontsize=12, color=C.primary, va="bottom")

    n = int(round(grow_truth * len(tf)))
    if n > 1:
        ax.plot(tf[:n], truth[:n], color=C.c4, lw=1.4)
        if n == len(tf):
            k = int(np.argmax(truth[: 24 * 12]))
            ax.text(tf[k] - 1.5, truth[k] + 0.02 * YMAX, "truth", ha="right", va="center", fontsize=12, color=C.c4)

    if note_chars:
        ax.text(0.03, 0.62, NOTE[:note_chars], transform=ax.transAxes, fontsize=12.5, color=C.ink, va="top", linespacing=1.4,
                bbox=dict(boxstyle="round,pad=0.6", fc=C.soft, ec=C.soft2, lw=1))

    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=DPI, facecolor="#ffffff")
    plt.close(fig)
    return Image.open(buf).convert("RGB")


def main():
    frames, durations = [], []

    def add(img, ms):
        frames.append(img)
        durations.append(ms)

    full = len(NOTE)
    for i in range(1, 13):  # 1: the forecast without text draws in
        add(frame(0, grow_without=i / 12), 60)
    durations[-1] = 2200
    for i in range(0, full + 1, 3):  # 2: the note is typed in
        add(frame(1, note_chars=max(i, 1)), 50)
    add(frame(1, note_chars=full), 1800)
    for i in range(1, 16):  # 3: the forecast moves
        add(frame(2, note_chars=full, morph=i / 15), 60)
    durations[-1] = 2600
    for i in range(1, 13):  # 4: the truth draws in
        add(frame(3, note_chars=full, morph=1, grow_truth=i / 12), 60)
    durations[-1] = 4000

    # one shared palette from the busiest frames, with pure white kept exact
    sheet = Image.new("RGB", (frames[0].width, frames[0].height * 2), "#ffffff")
    sheet.paste(frames[11], (0, 0))
    sheet.paste(frames[-1], (0, frames[0].height))
    pal = sheet.quantize(colors=160, method=Image.Quantize.MEDIANCUT)
    rgb = pal.getpalette()[: 160 * 3]
    lightest = max(range(160), key=lambda i: sum(rgb[3 * i : 3 * i + 3]))
    rgb[3 * lightest : 3 * lightest + 3] = [255, 255, 255]  # the median cut rounds white to (252, 252, 252)
    pal = Image.new("P", (1, 1))
    pal.putpalette(rgb)
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    bg = q[0].getpixel((0, 0))  # the background's palette entry: make it exactly white
    rgb = q[0].getpalette()
    rgb[3 * bg : 3 * bg + 3] = [255, 255, 255]
    for f in q:
        f.putpalette(rgb)
    q[0].save(OUT, save_all=True, append_images=q[1:], duration=durations, loop=0, optimize=True, disposal=1)
    print(OUT, len(q), "frames,", sum(durations) / 1000, "s,", OUT.stat().st_size // 1024, "KB,", frames[0].size)


if __name__ == "__main__":
    main()
