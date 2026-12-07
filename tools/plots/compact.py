"""Collapse scatter-marker runs (one <use> per dot) into a single round-capped path: ~10x smaller for dense scatters.
Only plain circles with a flat fill and no opacity are touched; anything else is left as matplotlib wrote it."""
import re

_RUN = re.compile(r'<g (?:clip-path="[^"]*" )?style="fill: ([^";:]+);?">((?:<use xlink:href="#[^"]+" x="[-\d.]+" y="[-\d.]+"/>)+)</g>')
_RUN_CLIP = re.compile(r'<g (clip-path="[^"]*" )?style="fill: ([^";:]+);?">((?:<use xlink:href="#[^"]+" x="[-\d.]+" y="[-\d.]+"/>)+)</g>')


def compact_markers(svg: str) -> str:
    def radius(mid):
        m = re.search(r'<path id="' + re.escape(mid) + r'" d="([^"]*)"', svg)
        if not m: return None
        d = m.group(1)
        s = re.match(r"\s*M\s+0\s+([\d.]+)\s+C", d)
        if not s or len(re.findall(r"\bC\b", d)) not in (4, 8): return None
        return float(s.group(1))

    def sub(m):
        clip, fill, body = m.group(1) or "", m.group(2), m.group(3)
        uses = re.findall(r'<use xlink:href="#([^"]+)" x="([-\d.]+)" y="([-\d.]+)"/>', body)
        ids = {u[0] for u in uses}
        if len(ids) != 1 or len(uses) < 20: return m.group(0)
        r = radius(next(iter(ids)))
        if r is None: return m.group(0)
        d = "".join("M%s %sh0" % (x, y) for _, x, y in uses)
        return '<g %sstyle="fill: none; stroke: %s; stroke-width: %s; stroke-linecap: round"><path d="%s"/></g>' % (clip, fill, round(2 * r, 2), d)

    out = _RUN_CLIP.sub(sub, svg)
    # drop marker defs nothing references any more
    for mid in set(re.findall(r'<path id="([^"]+)" d="M 0 [\d.]+\s*C', out)):
        if ('#' + mid + '"') not in out:
            out = re.sub(r'\s*<defs>\s*<path id="' + re.escape(mid) + r'"[^>]*/>\s*</defs>', "", out)
    return compact_paths(out)


def compact_paths(svg: str) -> str:
    """M/L/z-only paths: drop the 'L' commands (implicit lineto after M) and the newline padding matplotlib writes."""
    def one(m):
        d = m.group(1)
        if not re.fullmatch(r"[MLz\d\s.\-]+", d): return m.group(0)
        d = re.sub(r"\s*L\s*", " ", d)
        d = re.sub(r"\s*([Mz])\s*", r"\1", d) if False else re.sub(r"\s+", " ", d).strip()
        return ' d="' + d + '"'
    return re.sub(r' d="([^"]*)"', one, svg)
