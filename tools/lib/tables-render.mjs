// Renders a table spec (see tools/tables.json) to the HTML of one <figure class="table">. Shared by apply_tables.mjs and the review server.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const katex = createRequire(import.meta.url)(join(ROOT, "assets/vendor/katex-0.16.11/katex.min.js"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// "$…$" -> inline KaTeX, everything else escaped text
export const inline = (s) =>
  String(s).split(/(\$[^$]+\$)/).map((p) =>
    p.length > 2 && p[0] === "$" && p.at(-1) === "$"
      ? katex.renderToString(p.slice(1, -1), { throwOnError: true, strict: "ignore", trust: false })
      : esc(p)).join("");

const NUM = /^[-+±]?\s*(\d[\d,_]*\.?\d*|\.\d+)(e[-+]?\d+)?\s*(%|ms|s|MB|KB|GB|£|€|m)?(\s*±\s*[\d.]+)?$/i;
const cellText = (c) => (c && typeof c === "object" ? c.t : c);
const isNum = (c) => NUM.test(String(cellText(c) ?? "").trim());

const ARROW = '<svg class="tbl-arrow" aria-hidden="true" width="72" height="24" viewBox="0 0 72 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h64"/><path d="m60 5 8 7-8 7"/></svg>';

function renderOne(t) {
  const gap = new Set(t.gap ?? []);
  const hlRows = new Set(t.hlRows ?? []);
  const sep = new Set(t.sep ?? []);  // rows that start a new block: heavier rule above
  const nIdx = t.index ?? 0;
  const nCols = t.head ? t.head.length : Math.max(...t.rows.map((r) => r.length));
  const body = t.rows.filter((_, i) => !gap.has(i));
  const align = Array.from({ length: nCols }, (_, c) =>
    t.align?.[c] ? t.align[c] : c < nIdx ? "l" : body.length && body.every((r) => r[c] == null || String(cellText(r[c])).trim() === "" || isNum(r[c])) && body.some((r) => isNum(r[c])) ? "r" : "l");
  const cls = (c, extra = "") => (align[c] === "r" ? "r" : "") + extra ? ' class="' + ((align[c] === "r" ? "r " : "") + extra).trim() + '"' : "";
  let h = '<div class="tbl-box">';
  if (t.pre) h += '<p class="tbl-note tbl-pre">' + inline(t.pre) + "</p>";
  h += '<div class="tbl-wrap" role="region" tabindex="0" aria-label="' + esc(t.label ?? "Table") + '"><table class="tbl tbl--' + (t.kind ?? "plain") + '">';
  if (t.head || t.colgroups) {
    h += "<thead>";
    if (t.colgroups) h += '<tr class="grp">' + t.colgroups.map(([l, n]) => (l ? '<th scope="colgroup" colspan="' + n + '" class="c">' + inline(l) + "</th>" : '<th colspan="' + n + '"></th>')).join("") + "</tr>";
    if (t.head) h += "<tr>" + t.head.map((l, c) => '<th scope="col"' + cls(c, c < nIdx ? "idx" : "") + ">" + inline(l) + "</th>").join("") + "</tr>";
    if (t.dtypes) h += '<tr class="dtypes">' + t.dtypes.map((l, c) => "<th" + cls(c) + ">" + inline(l ?? "") + "</th>").join("") + "</tr>";
    h += "</thead>";
  }
  h += "<tbody>";
  t.rows.forEach((row, i) => {
    if (gap.has(i)) { h += '<tr class="gap"><td colspan="' + nCols + '" aria-label="more rows">…</td></tr>'; return; }
    h += "<tr" + (hlRows.has(i) || sep.has(i) ? ' class="' + [hlRows.has(i) && "hl", sep.has(i) && "sep"].filter(Boolean).join(" ") + '"' : "") + ">";
    for (let c = 0; c < nCols; c++) {
      const raw = row[c] ?? "";
      const o = raw && typeof raw === "object" ? raw : { t: raw };
      let txt = inline(o.t ?? "");
      if (o.b) txt = "<strong>" + txt + "</strong>";
      const k = cls(c, (c < nIdx ? "idx " : "") + (o.hl ? "hl" : ""));
      h += c < nIdx ? '<th scope="row"' + k + ">" + txt + "</th>" : "<td" + k + ">" + txt + "</td>";
    }
    h += "</tr>";
  });
  h += "</tbody></table></div>";
  if (t.foot) h += '<p class="tbl-note tbl-foot">' + inline(t.foot) + "</p>";
  return h + "</div>";
}

// Rough rendered width in px at the base size (15px Figtree, 16px cell padding): decides whether a table needs the full page width
function estWidth(t) {
  const w = (p) => {
    const nc = p.head ? p.head.length : Math.max(...p.rows.map((r) => r.length));
    let sum = 0;
    for (let c = 0; c < nc; c++) {
      const cells = [p.head?.[c] ?? "", ...(p.dtypes ? [p.dtypes[c] ?? ""] : []), ...p.rows.map((r) => cellText(r[c]) ?? "")];
      const len = Math.max(...cells.map((s) => String(s).replace(/\$[^$]*\$/g, (m) => m.slice(1, -1).replace(/[\\{}^_]/g, "")).length));
      sum += len * 8 + 32;
    }
    return sum;
  };
  return t.parts ? t.parts.reduce((a, p) => a + w(p) + 56, -56) : w(t);
}
// classes for the <figure>: table--wide breaks out of the 42rem column, table--dense also steps the type down
export function figureClass(spec) {
  const w = estWidth(spec);
  return "table" + (spec.parts ? " table--multi" : "") + (w > 660 ? " table--wide" : "") + (w > 1000 ? " table--dense" : "");
}

// spec -> inner HTML of the figure (without <figure> and without the original figcaption)
export function renderInner(spec) {
  if (spec.parts) {
    const labels = spec.labels ?? [];
    const parts = spec.parts.map((p, i) => '<div class="tbl-part">' + (labels[i] ? '<p class="tbl-note tbl-pre">' + inline(labels[i]) + "</p>" : "") + renderOne(p) + "</div>");
    const join = spec.between === "" ? "" : '<span class="tbl-between">' + (spec.between && spec.between !== "→" ? '<span class="tbl-between-label">' + inline(spec.between) + "</span>" : "") + ARROW + "</span>";
    return '<div class="tbl-row">' + parts.join(join) + "</div>";
  }
  return renderOne(spec);
}
export const isSkipped = (spec) => !!spec.skip;
export const specCaption = (spec) => spec.caption ?? "";
