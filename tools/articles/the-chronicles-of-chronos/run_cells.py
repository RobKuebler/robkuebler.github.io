"""Run article.py cell by cell (cells start with '# %% <name>') and store each cell's code and printed output.

    tools/plots/.venv/bin/python run_cells.py   # or any env with numpy, pandas, sktime, statsmodels
    .venv/bin/python run_cells.py parts/part1.py parts/cells-part1.json   # one part's self-contained code
Writes cells.json next to this file: {name: {"code": ..., "output": ...}}. The article HTML is built from it,
so every code block and every number in the article is exactly what ran.
"""
import contextlib, io, json, pathlib, re, sys

HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parents[1]))
from medium_import import py_highlight  # same hljs-* token classes as the other articles
SRC = HERE / (sys.argv[1] if len(sys.argv) > 1 else "article.py")
OUT = HERE / (sys.argv[2] if len(sys.argv) > 2 else "cells.json")
src = SRC.read_text()
parts = re.split(r"^# %% (\S+)\n", src, flags=re.M)
import builtins
import pandas as pd


def table_of(df: pd.DataFrame) -> dict:
    """A printed DataFrame as a table spec for tools/lib/tables-render.mjs, cells formatted exactly as pandas prints them."""
    label = lambda v: v.strftime("%Y-%m-%d") if hasattr(v, "strftime") else str(v)
    head = [n or "" for n in df.index.names] + [label(c[-1] if isinstance(c, tuple) else c) for c in df.columns]
    values = [[s.strip() for s in df[[c]].to_string(index=False, header=False).split("\n")] for c in df.columns]
    rows, prev = [], None
    for i, idx in enumerate(df.index):
        labels = [label(v) for v in (idx if isinstance(idx, tuple) else (idx,))]
        shown = [""if prev and prev[: k + 1] == labels[: k + 1] else labels[k] for k in range(len(labels))]  # pandas-style sparse index
        prev = labels
        rows.append(shown + [col[i] for col in values])
    return {"kind": "pandas", "index": df.index.nlevels, "head": head, "rows": rows}


ns, cells = {"__name__": "__article__"}, {}
for name, code in zip(parts[1::2], parts[2::2]):
    buf, pieces = io.StringIO(), []

    def recording_print(*args, **kwargs):
        if len(args) == 1 and isinstance(args[0], pd.DataFrame):
            pieces.append({"table": table_of(args[0])})
        else:
            text = " ".join(str(a) for a in args)
            if pieces and "text" in pieces[-1]:
                pieces[-1]["text"] += "\n" + text
            else:
                pieces.append({"text": text})
        builtins.print(*args, **kwargs)

    ns["print"] = recording_print
    with contextlib.redirect_stdout(buf):
        exec(compile(code, f"cell {name}", "exec"), ns)
    cells[name] = {"code": code.strip("\n"), "html": py_highlight(code.strip("\n")), "output": buf.getvalue().rstrip("\n"), "pieces": pieces}
    print(f"--- {name}\n{cells[name]['output']}")
OUT.write_text(json.dumps(cells, indent=1, ensure_ascii=False))
