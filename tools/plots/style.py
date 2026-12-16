"""House style for Writing plots: matplotlib -> inline SVG that uses the site's CSS tokens (no hex in the output).

Usage in a plot script:
    from style import fig_ax, save, C
    fig, ax = fig_ax(640, 380)          # natural size in px (<= 640)
    ax.plot(x, y, color=C.primary)       # series colours in order: C.primary (evergreen-900), C.c4 (lake-500), C.c2 (plum-800), C.c1 (terracotta-500), C.c3 (sage-600), C.hi (marigold, ONE highlight)
    save(fig, "out.svg")
"""
import re
import matplotlib as mpl
from compact import compact_markers
import matplotlib.pyplot as plt

# palette: hex (what matplotlib draws with) -> CSS token (what ends up in the SVG)
TOKENS = {
    "#1f5c4a": "var(--primary)",
    "#0e4233": "var(--chart-1)",
    "#6d9dc9": "var(--chart-2)",
    "#6a3766": "var(--chart-3)",
    "#d9644a": "var(--chart-4)",
    "#6d8476": "var(--chart-5)",
    "#306796": "var(--lake-700)",
    "#9f422e": "var(--terracotta-700)",
    "#864a81": "var(--plum-700)",
    "#55695d": "var(--sage-700)",
    "#b26913": "var(--accent-strong)",
    "#ed952e": "var(--accent)",
    "#1c2a24": "var(--text)",
    "#475047": "var(--text-muted)",
    "#5e665c": "var(--text-subtle)",
    "#ddddd6": "var(--border)",
    "#c8c8c0": "var(--border-strong)",
    "#e5f0eb": "var(--primary-soft)",
    "#b6cec4": "var(--evergreen-300)",
    "#f5f3ec": "var(--bg)",
    "#c9302d": "var(--error-600)",
    "#6baa6d": "var(--success-500)",
    "#ffffff": "var(--surface)",
}


class C:
    # series colours = --chart-1..5 in shared.css (evergreen-900, lake-500, plum-800, terracotta-500, sage-600); the names keep their hue
    primary = "#0e4233"; c4 = "#6d9dc9"; c2 = "#6a3766"; c1 = "#d9644a"; c3 = "#6d8476"
    hi = "#ed952e"; hi_stroke = "#b26913"
    ink = "#1c2a24"; muted = "#475047"; subtle = "#5e665c"
    stop = "#c9302d"; go = "#6baa6d"   # traffic light lamps only: functional red/green (error-600, success-500), never a series
    grid = "#ddddd6"; axis = "#c8c8c0"; soft = "#e5f0eb"; soft2 = "#b6cec4"; bg = "#f5f3ec"
    series = [primary, c4, c2, c1, c3]   # categorical order


from matplotlib.colors import LinearSegmentedColormap
# colour ramps (heatmaps, value-coded scatter): the only place where interpolated hex values may appear in the SVG
seq_cmap = LinearSegmentedColormap.from_list("evergreen", ["#f3f8f6", "#d0e1da", "#9bb9ae", "#5c8878", "#1f5c4a", "#0e4233"])        # magnitudes
div_cmap = LinearSegmentedColormap.from_list("terracotta_lake", ["#9f422e", "#f09681", "#eeede7", "#8fb6da", "#306796"])               # signed values / errors
mpl.rcParams.update({
    "svg.fonttype": "none", "svg.hashsalt": "plots",
    "font.family": "sans-serif", "font.sans-serif": ["Figtree", "DejaVu Sans"], "font.size": 14,
    "text.color": C.ink, "axes.labelcolor": C.muted, "xtick.color": C.muted, "ytick.color": C.muted,
    "axes.edgecolor": C.axis, "axes.linewidth": 1.25, "axes.facecolor": "none", "figure.facecolor": "none", "savefig.facecolor": "none",
    "axes.spines.top": False, "axes.spines.right": False,
    "axes.grid": True, "grid.color": C.grid, "grid.linewidth": 1.0, "axes.axisbelow": True,
    "axes.labelsize": 14, "axes.titlesize": 15, "axes.titleweight": "600", "axes.titlecolor": C.ink, "axes.titlelocation": "left",
    "xtick.labelsize": 13.5, "ytick.labelsize": 13.5, "xtick.major.size": 4, "ytick.major.size": 0, "xtick.major.width": 1.25,
    "lines.linewidth": 3.5, "lines.solid_capstyle": "round", "lines.solid_joinstyle": "round", "patch.linewidth": 1.0,
    "axes.prop_cycle": mpl.cycler(color=C.series),
    "legend.frameon": False, "legend.fontsize": 13, "legend.labelcolor": C.ink,
    "figure.dpi": 72, "savefig.dpi": 72, "axes.unicode_minus": False,
})


def fig_ax(w=640, h=380, **kw):
    """One axes, natural size in px (1px = 1pt at 72 dpi)."""
    fig, ax = plt.subplots(figsize=(w / 72, h / 72), **kw)
    return fig, ax


def finalize(svg: str, caption_alt: str = "", uid: str = "p") -> str:
    """Strip the XML prolog/metadata, map hex colours to tokens, drop fixed size so CSS scales it."""
    svg = re.sub(r"<\?xml.*?\?>\s*|<!DOCTYPE.*?>\s*", "", svg, flags=re.S)
    svg = re.sub(r"<metadata>.*?</metadata>\s*", "", svg, flags=re.S)
    svg = re.sub(r"<!--.*?-->\s*", "", svg, flags=re.S)
    m = re.search(r'<svg[^>]*width="([\d.]+)pt"[^>]*height="([\d.]+)pt"[^>]*viewBox="([^"]+)"', svg)
    w, h, vb = m.group(1), m.group(2), m.group(3)
    svg = re.sub(r"<svg[^>]*>", f'<svg class="dg-svg dg-mpl" viewBox="{vb}" width="{round(float(w))}" role="img" aria-label="{caption_alt}">', svg, count=1)
    # matplotlib's own font declarations: keep size/weight/style, drop the family (CSS supplies Figtree)
    def font(mm):
        s = mm.group(1)
        size = re.search(r"([\d.]+)px", s); wt = re.search(r"\b(bold|[1-9]00)\b", s); it = "italic" in s
        out = "font-size:" + (size.group(1) if size else "13") + "px"
        if wt: out += ";font-weight:" + ("700" if wt.group(1) == "bold" else wt.group(1))
        if it: out += ";font-style:italic"
        return 'style="' + out
    svg = re.sub(r'style="font:\s*([^;"]*?)(?=;|")', font, svg)
    svg = re.sub(r"font-family:[^;\"]*;?", "", svg)
    def tok(mm):
        h = mm.group(0).lower()
        return TOKENS.get(h, h)   # off-token hex only survives for colour ramps (seq_cmap / div_cmap); keep it to those
    svg = re.sub(r"#[0-9a-fA-F]{6}\b", tok, svg)
    # ^5 / ^{ab} and _2 / _{ij} inside text become real super/subscripts (the site fonts have no superscript glyphs beyond 1-3)
    def scripts(mm):
        body = mm.group(2)
        body = re.sub(r"\^\{([^}]+)\}|\^([\w+\-]+)", lambda x: '<tspan baseline-shift="super" style="font-size:70%">' + (x.group(1) or x.group(2)) + "</tspan>", body)
        body = re.sub(r"_\{([^}]+)\}|_([\w]+)", lambda x: '<tspan baseline-shift="sub" style="font-size:70%">' + (x.group(1) or x.group(2)) + "</tspan>", body)
        return mm.group(1) + body + "</text>"
    svg = re.sub(r"(<text\b[^>]*>)([^<]*(?:<tspan[^>]*>[^<]*</tspan>[^<]*)*)</text>", scripts, svg)
    svg = re.sub(r"<style[^>]*>.*?</style>\s*", "", svg, flags=re.S)   # matplotlib's global * rule would leak into the page
    svg = re.sub(r"<defs>\s*</defs>\s*", "", svg)
    refs = set(re.findall(r'url\(#([^)]+)\)', svg)) | set(re.findall(r'href="#([^"]+)"', svg)) | set(re.findall(r'<clipPath id="([^"]+)"', svg))
    svg = re.sub(r' id="([^"]*)"', lambda m: m.group(0) if m.group(1) in refs else "", svg)   # drop matplotlib's unreferenced ids (duplicates across inline SVGs)
    for c in refs:
        svg = svg.replace('id="%s"' % c, 'id="%s-%s"' % (uid, c)).replace("url(#%s)" % c, "url(#%s-%s)" % (uid, c)).replace('href="#%s"' % c, 'href="#%s-%s"' % (uid, c))
    # scatter markers: matplotlib repeats the same style on every <use>; hoist runs of identical styles into one <g>
    def hoist(mm):
        run = mm.group(0)
        style = re.search(r'style="([^"]*)"', run).group(1)
        body = re.sub(r' style="[^"]*"', "", run)
        return '<g style="' + style + '">' + body + "</g>"
    svg = re.sub(r'(?:<use\b[^>]*? style="([^"]*)"[^>]*/>\s*)(?:<use\b[^>]*? style="\1"[^>]*/>\s*){2,}', hoist, svg)
    def hoist_clip(mm):   # <g clip-path=X><use style=S/></g> repeated: one group, uses without style
        uses = re.findall(r'<use\b[^>]*?/>', mm.group(0))
        return '<g clip-path="' + mm.group(1) + '" style="' + mm.group(2) + '">' + "".join(re.sub(r' style="[^"]*"', "", u) for u in uses) + "</g>"
    svg = re.sub(r'<g clip-path="([^"]*)">\s*<use\b[^>]*? style="([^"]*)"[^>]*/>\s*</g>\s*(?:<g clip-path="\1">\s*<use\b[^>]*? style="\2"[^>]*/>\s*</g>\s*){2,}', hoist_clip, svg)
    svg = compact_markers(svg)
    # shave coordinate precision (6 significant digits is far more than a 640px figure needs): ~40% smaller files
    svg = re.sub(r'\b(d|points|transform|x|y|cx|cy|width|height|r|x1|x2|y1|y2)="([^"]*)"', lambda m: m.group(1) + '="' + re.sub(r"(\d+\.\d{2})\d+", r"\1", m.group(2)) + '"', svg)
    return svg.strip()


def to_svg(fig, alt="", uid="p", labels=None):
    """fig: one matplotlib figure, or a list of figures (animation frames: same size, same axes). Frames get prev/play/next
    controls from writing/diagrams.js; labels (optional, one per frame) replace 'Step i of n'."""
    import io
    if not isinstance(fig, (list, tuple)):
        buf = io.StringIO()
        fig.savefig(buf, format="svg", bbox_inches="tight", pad_inches=0.12)
        plt.close(fig)
        return finalize(buf.getvalue(), alt, uid)
    parts = []
    for i, f in enumerate(fig):
        buf = io.StringIO()
        f.savefig(buf, format="svg", bbox_inches="tight", pad_inches=0.12)
        plt.close(f)
        parts.append(finalize(buf.getvalue(), alt, uid + "f%d" % i))
    head = re.match(r"<svg[^>]*>", parts[0]).group(0).replace('dg-mpl"', 'dg-mpl dg-slides"')
    # the frames are different figure sizes only by a pixel or two: pin them to the first one's viewBox
    frames = ""
    for i, p in enumerate(parts):
        inner = re.sub(r"^<svg[^>]*>|</svg>$", "", p.strip())
        lab = ' data-label="%s"' % labels[i] if labels else ""
        frames += '<g class="dg-frame"%s>%s</g>' % (lab, inner)
    return head + frames + "</svg>"


def save(fig, path, alt=""):
    out = to_svg(fig, alt)
    open(path, "w").write(out)
    return out
