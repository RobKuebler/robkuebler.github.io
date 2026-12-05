// Batch n5: plots of the synthetic circle data (outlier detection article).
import { rng } from '../../lib/diagrams-render.mjs';

const circle = (() => { const u = rng(7), pts = []; for (let i = 0; i < 1000; i++) { const a = 2 * Math.PI * u(), r = 1 + u.normal(0, 0.07); pts.push([+(r * Math.cos(a)).toFixed(3), +(r * Math.sin(a)).toFixed(3)]); } return pts; })();

export const skipped = [
  { id: 1320, reason: 'Real autoencoder reconstruction coloured by outlier score; the exact curve is model output and cannot be redrawn without inventing results.' },
  { id: 1324, reason: 'Overlays the real autoencoder reconstruction (red) on the data; the reconstruction is model output, not toy data.' },
];
export const specs = [
  { old: [1319], spec: { type: 'plot', w: 520, h: 520, label: 'Scatter plot of about a thousand points forming a noisy circle of radius 1 around the origin.', xlim: [-1.25, 1.2], ylim: [-1.25, 1.25], xticks: [-1, -0.5, 0, 0.5, 1], yticks: [-1, -0.5, 0, 0.5, 1],
    layers: [{ kind: 'scatter', pts: circle, r: 3, opacity: 0.8, color: 'solid' }] } },
  { old: [1323], spec: { type: 'plot', w: 540, h: 520, label: 'The same noisy circle plus two outliers: one point at the centre (0, 0) and one far away at (2, 2).', xlim: [-1.25, 2.15], ylim: [-1.25, 2.15], xticks: [-1, -0.5, 0, 0.5, 1, 1.5, 2], yticks: [-1, -0.5, 0, 0.5, 1, 1.5, 2],
    layers: [{ kind: 'scatter', pts: circle, r: 3, opacity: 0.8, color: 'solid' }, { kind: 'scatter', pts: [[0, 0], [2, 2]], r: 4.5, color: 'hi' }] } },
];
