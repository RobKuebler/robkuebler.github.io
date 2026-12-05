// Batch n10: the 4x4 ice-lake grids of the reinforcement learning article; the rest of its slugs are real outputs or game frames.

// 4x4 grid, state numbers 0..15 row by row; lakes and goal as in the game, optional policy arrows (L,D,R,U per state)
const C = 72, X0 = 6, Y0 = 6, LAKES = [5, 7, 11, 12], GOAL = 15;
const cx = (s) => X0 + (s % 4) * C + C / 2, cy = (s) => Y0 + Math.floor(s / 4) * C + C / 2;
const ARR = { L: [14, 0, -14, 0], R: [-14, 0, 14, 0], U: [0, 14, 0, -14], D: [0, -14, 0, 14] };
function lake(policy, extra = {}) {
  const shapes = [];
  for (let s = 0; s < 16; s++) {
    const isLake = LAKES.includes(s), isGoal = s === GOAL;
    shapes.push({ type: 'rect', x: cx(s) - C / 2 + 2, y: cy(s) - C / 2 + 2, w: C - 4, h: C - 4, kind: isGoal ? 'hi' : isLake ? 'c4' : 'soft', label: isLake ? 'Lake' : isGoal ? 'Goal' : null });
    if (policy && !isLake && !isGoal) { const [a, b, c, d] = ARR[policy[s]]; shapes.push({ type: 'line', x1: cx(s) + a, y1: cy(s) + b, x2: cx(s) + c, y2: cy(s) + d, arrow: true, bold: true }); }
    if (extra.numbers) shapes.push({ type: 'text', x: cx(s) - C / 2 + 10, y: cy(s) - C / 2 + 17, text: String(s), anchor: 'start' });
  }
  if (extra.agent != null) shapes.push({ type: 'text', x: cx(extra.agent), y: cy(extra.agent) + 16, text: 'Agent' });
  return { type: 'points', w: X0 * 2 + 4 * C, h: Y0 * 2 + 4 * C, points: [], shapes };
}
// best action per state as drawn in the article (the ends of the game, lakes and goal, carry no arrow)
const SLIPPERY = 'RULU' + 'L?R?' + 'UDL?' + '?RD?';
const SAFE = 'DRDL' + 'D?D?' + 'RDD?' + '?RR?';

export const specs = [
  { old: [1041], spec: { label: 'The ice-lake grid of four by four fields with lakes on fields 5, 7, 11 and 12 and the goal on field 15. The best action learned for the slippery case on each safe field: first row right, up, left, up; second row left on field 4 and right on field 6; third row up, down, left; last row right on field 13 and down on field 14. Next to the lakes the agent moves away from them.', ...lake(SLIPPERY) } },
  { old: [1042], spec: { label: 'The ice-lake grid with the fields numbered 0 to 15 row by row. Lakes are on fields 5, 7, 11 and 12, the goal is on field 15, and the agent that started on field 0 now stands on field 4.', ...lake(null, { numbers: true, agent: 4 }) } },
  { old: [1044], spec: { label: 'The ice-lake grid with the best action on each safe field when the ice is not slippery. First row down, right, down, left; second row down on field 4 and down on field 6; third row right, down, down; last row right on fields 13 and 14, which leads into the goal on field 15. Lakes are on fields 5, 7, 11 and 12.', ...lake(SAFE) } },
];

export const skipped = [
  { id: 1002, reason: "real timing measurements of list vs set lookups (noisy run on the author's machine), no data to redraw" },
  { id: 1004, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1005, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1006, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1007, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1008, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1009, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1010, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1011, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1012, reason: "real forecast/decomposition output of the sktime airline-style dataset and fitted models, no data to redraw faithfully" },
  { id: 1015, reason: "hand-lettered \"The End\" artwork, an illustration with no data or structure" },
  { id: 1017, reason: "real output of a 100-city route search run (random cities, evolved route), cannot be recreated" },
  { id: 1019, reason: "real output of a 100-city route search run (random cities, evolved route), cannot be recreated" },
  { id: 1020, reason: "real output of the 20-city route found by the algorithm after one epoch, cannot be recreated" },
  { id: 1021, reason: "real fitness curve of a training run, no data to redraw" },
  { id: 1023, reason: "real stacked-area output of a fitted marketing mix model, no data to redraw" },
  { id: 1027, reason: "real stacked-area output of a fitted marketing mix model, no data to redraw" },
  { id: 1030, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1032, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1033, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1034, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1035, reason: "game-engine frame of Gymnasium Blackjack (screenshot with cards)" },
  { id: 1036, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1037, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1038, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1039, reason: "terminal screenshot with red circles drawn on it" },
  { id: 1040, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1043, reason: "game-engine frame of the Gymnasium environment (pixel-art screenshot)" },
  { id: 1046, reason: "real fit/prediction plot of a model on the article's dataset, no data to redraw" },
  { id: 1047, reason: "real fit/prediction plot of a model on the article's dataset, no data to redraw" },
  { id: 1048, reason: "real fit/prediction plot of a model on the article's dataset, no data to redraw" },
  { id: 1049, reason: "real fit/prediction plot of a model on the article's dataset, no data to redraw" },
  { id: 1050, reason: "real stacked-area output of a fitted marketing mix model, no data to redraw" },
  { id: 1051, reason: "real stacked-area output of a fitted marketing mix model, no data to redraw" },
  { id: 1052, reason: "real fit/prediction plot of a model on the article's dataset, no data to redraw" },
  { id: 1061, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1067, reason: "real posterior-predictive plot of a hierarchical model run, no data to redraw" },
  { id: 1068, reason: "real posterior-predictive plot of a hierarchical model run, no data to redraw" },
  { id: 1069, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1070, reason: "real posterior-predictive plot of a hierarchical model run, no data to redraw" },
  { id: 1071, reason: "real posterior-predictive plot of a hierarchical model run, no data to redraw" },
  { id: 1072, reason: "real posterior-predictive plot of a hierarchical model run, no data to redraw" },
  { id: 1073, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1074, reason: "real posterior-predictive plot of a hierarchical model run, no data to redraw" },
  { id: 1076, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1077, reason: "forest plot of real posterior samples (ArviZ), cannot be recreated" },
  { id: 1078, reason: "forest plot of real posterior samples (ArviZ), cannot be recreated" },
  { id: 1079, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1080, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1082, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1089, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1091, reason: "real stacked-area output of a fitted marketing mix model, no data to redraw" },
  { id: 1092, reason: "pair plot of real MCMC samples, cannot be recreated" },
  { id: 1094, reason: "real fit/prediction plot of a model on the article's dataset, no data to redraw" },
  { id: 1095, reason: "posterior density plots from a real MCMC run (ArviZ), cannot be recreated" },
  { id: 1096, reason: "pair plot of real MCMC samples, cannot be recreated" },
];
