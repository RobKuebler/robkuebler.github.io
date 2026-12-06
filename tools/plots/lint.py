"""python lint.py : figure scripts must draw through charts.py. Raw matplotlib drawing calls and non-palette colours need a '# raw: reason' comment on the line.
Prints the raw count per file; exits 1 on violations."""
import re, glob, sys, os
DRAW = re.compile(r"\.(plot|scatter|bar|barh|hist|fill_between|fill_betweenx|stackplot|pcolormesh|contourf?|step|axhline|axvline|errorbar|fill|legend)\(")
COLOR = re.compile(r"""#[0-9a-fA-F]{6}\b|\bcolors?\s*=\s*["'](?!none["'])|\bc\s*=\s*["']|\bfc\s*=\s*["'](?!none["'])|\bec\s*=\s*["'](?!none["'])|cmap\s*=\s*["']|plt\.cm\.|(?:text|annotate)\(.*(?:fontweight|weight)\s*=\s*["'](?:bold|600)["'].*color\s*=\s*C\.(?:primary|c\d|hi\w*)|(?:text|annotate)\(.*color\s*=\s*C\.(?:primary|c\d|hi\w*).*(?:fontweight|weight)\s*=\s*["'](?:bold|600)["']|Line2D\(|\bPatch\(""")
bad, raw = [], {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(__file__), "figs", "*.py"))):
    for n, line in enumerate(open(f), 1):
        code = line.split("#")[0] if "# raw" in line else line
        if "# raw" in line:
            raw[os.path.basename(f)] = raw.get(os.path.basename(f), 0) + 1
        elif DRAW.search(line) or COLOR.search(line):
            bad.append(f"{os.path.basename(f)}:{n}: {line.strip()[:110]}")
for f, c in sorted(raw.items()): print(f"raw {c:3d}  {f}")
print(f"{sum(raw.values())} raw lines, {len(bad)} violations")
for b in bad: print("  " + b)
sys.exit(1 if bad else 0)
