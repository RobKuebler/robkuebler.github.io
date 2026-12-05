// Batch n11: re-triage of skip-candidates. Converted: the PyMC-marketing model graph (157) and, as a table, the PySR paper table (197, see new/tables-n11.json).
export const specs = [
  { old: [1157], spec: {"type":"graph","w":640,"h":700,"label":"Graphical model of the marketing mix model: channel data flows through adstock, saturation and channel contributions (per date and channel); with the intercept these give mu, which parameterises a Normal likelihood together with sigma to explain the target","shapes":[{"type":"rect","x":0,"y":10,"w":330,"h":420},{"type":"rect","x":342,"y":10,"w":296,"h":118},{"type":"rect","x":10,"y":440,"w":180,"h":250},{"type":"text","x":322,"y":420,"text":"date (200) × channel (3)","anchor":"end"},{"type":"text","x":630,"y":118,"text":"channel (3)","anchor":"end"},{"type":"text","x":182,"y":682,"text":"date (200)","anchor":"end"}],"nodes":[{"id":"channel_data","x":100,"y":50,"w":160,"h":46,"shape":"box","kind":"muted","label":["channel\\_data","~ MutableData"]},{"id":"channel_adstock","x":100,"y":140,"w":180,"h":46,"shape":"box","kind":"plain","label":["channel\\_adstock","~ Deterministic"]},{"id":"channel_adstock_saturated","x":100,"y":230,"w":230,"h":46,"shape":"box","kind":"plain","label":["channel\\_adstock\\_saturated","~ Deterministic"]},{"id":"channel_contributions","x":100,"y":320,"w":200,"h":46,"shape":"box","kind":"plain","label":["channel\\_contributions","~ Deterministic"]},{"id":"alpha","x":388,"y":58,"w":76,"h":46,"shape":"box","kind":"soft","label":["alpha","~ Beta"]},{"id":"lam","x":470,"y":58,"w":80,"h":46,"shape":"box","kind":"soft","label":["lam","~ Gamma"]},{"id":"beta_channel","x":572,"y":58,"w":120,"h":46,"shape":"box","kind":"soft","label":["beta\\_channel","~ HalfNormal"]},{"id":"intercept","x":400,"y":470,"w":120,"h":46,"shape":"box","kind":"soft","label":["intercept","~ Normal"]},{"id":"sigma","x":400,"y":560,"w":120,"h":46,"shape":"box","kind":"soft","label":["sigma","~ HalfNormal"]},{"id":"mu","x":100,"y":490,"w":150,"h":46,"shape":"box","kind":"plain","label":["mu","~ Deterministic"]},{"id":"likelihood","x":100,"y":570,"w":150,"h":46,"shape":"box","kind":"muted","label":["likelihood","~ Normal"]},{"id":"target","x":100,"y":650,"w":150,"h":46,"shape":"box","kind":"muted","label":["target","~ MutableData"]}],"edges":[{"from":"channel_data","to":"channel_adstock"},{"from":"alpha","to":"channel_adstock","bend":-10},{"from":"channel_adstock","to":"channel_adstock_saturated"},{"from":"lam","to":"channel_adstock_saturated","bend":-14},{"from":"channel_adstock_saturated","to":"channel_contributions"},{"from":"beta_channel","to":"channel_contributions","bend":-14},{"from":"channel_contributions","to":"mu"},{"from":"intercept","to":"mu"},{"from":"mu","to":"likelihood"},{"from":"sigma","to":"likelihood"},{"from":"likelihood","to":"target"}]} },
];

export const skipped = [
 {
  "id": 1126,
  "reason": "Leetcode result screenshot: the runtime and memory histograms are real measured distributions, not recoverable"
 },
 {
  "id": 1127,
  "reason": "Leetcode result screenshot: the runtime and memory histograms are real measured distributions, not recoverable"
 },
 {
  "id": 1128,
  "reason": "Leetcode result screenshot: the runtime and memory histograms are real measured distributions, not recoverable"
 },
 {
  "id": 1129,
  "reason": "Leetcode result screenshot: the runtime and memory histograms are real measured distributions, not recoverable"
 },
 {
  "id": 1131,
  "reason": "Leetcode result screenshot: the runtime and memory histograms are real measured distributions, not recoverable"
 },
 {
  "id": 1132,
  "reason": "Leetcode result screenshot: the runtime and memory histograms are real measured distributions, not recoverable"
 },
 {
  "id": 1133,
  "reason": "Leetcode result screenshot: the runtime and memory histograms are real measured distributions, not recoverable"
 },
 {
  "id": 1151,
  "reason": "Real output of the fitted marketing mix model (posterior plots), no data to redraw"
 },
 {
  "id": 1153,
  "reason": "Real output of the fitted marketing mix model (posterior plots), no data to redraw"
 },
 {
  "id": 1154,
  "reason": "Real output of the fitted marketing mix model (posterior plots), no data to redraw"
 },
 {
  "id": 1156,
  "reason": "Real output of the fitted marketing mix model (posterior plots), no data to redraw"
 },
 {
  "id": 1158,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1161,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1165,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1210,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1212,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1213,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1215,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1216,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1218,
  "reason": "Animated recording of an agent playing (many frames of a game environment), not a static figure"
 },
 {
  "id": 1162,
  "reason": "Atari game frame / recording (Space Invaders, Breakout), emulator output"
 },
 {
  "id": 1163,
  "reason": "Atari game frame / recording (Space Invaders, Breakout), emulator output"
 },
 {
  "id": 1164,
  "reason": "Atari game frame / recording (Space Invaders, Breakout), emulator output"
 },
 {
  "id": 1166,
  "reason": "Atari game frame / recording (Space Invaders, Breakout), emulator output"
 },
 {
  "id": 1171,
  "reason": "Atari game frame / recording (Space Invaders, Breakout), emulator output"
 },
 {
  "id": 1167,
  "reason": "AI illustration or photograph"
 },
 {
  "id": 1168,
  "reason": "AI illustration or photograph"
 },
 {
  "id": 1189,
  "reason": "AI illustration or photograph"
 },
 {
  "id": 1169,
  "reason": "Real training curve of an RL run, no data to redraw"
 },
 {
  "id": 1217,
  "reason": "Real training curve of an RL run, no data to redraw"
 },
 {
  "id": 1186,
  "reason": "Real run of the outlier detector on a long noisy series, thousands of measured points"
 },
 {
  "id": 1187,
  "reason": "Real run of the outlier detector on a long noisy series, thousands of measured points"
 },
 {
  "id": 1188,
  "reason": "Real run of the outlier detector on a long noisy series, thousands of measured points"
 },
 {
  "id": 1196,
  "reason": "SHAP dependence plots of a real fitted model, no data to redraw"
 },
 {
  "id": 1201,
  "reason": "Map screenshot (flight radar / Google Maps)"
 },
 {
  "id": 1244,
  "reason": "Map screenshot (flight radar / Google Maps)"
 },
 {
  "id": 1211,
  "reason": "Taxi environment game frame (animated recording)"
 },
 {
  "id": 1223,
  "reason": "Real hierarchical forecast of the article dataset, no data to redraw"
 },
 {
  "id": 1224,
  "reason": "Real hierarchical forecast of the article dataset, no data to redraw"
 },
 {
  "id": 1226,
  "reason": "Real hierarchical forecast of the article dataset, no data to redraw"
 },
 {
  "id": 1235,
  "reason": "Terminal screenshot of mutmut output"
 },
 {
  "id": 1247,
  "reason": "Plots of a real trained model (learned feature shape functions and histograms), no data to redraw"
 },
 {
  "id": 1248,
  "reason": "Plots of a real trained model (learned feature shape functions and histograms), no data to redraw"
 },
 {
  "id": 1252,
  "reason": "Real accuracy curve of a Hoeffding tree experiment, no data to redraw"
 },
 {
  "id": 1258,
  "reason": "Autoencoder reconstructions / latent grid of MNIST digits, real model output"
 },
 {
  "id": 1264,
  "reason": "Autoencoder reconstructions / latent grid of MNIST digits, real model output"
 },
 {
  "id": 1259,
  "reason": "MNIST digit pixel images, real dataset samples"
 },
 {
  "id": 1261,
  "reason": "MNIST digit pixel images, real dataset samples"
 },
 {
  "id": 1262,
  "reason": "MNIST digit pixel images, real dataset samples"
 },
 {
  "id": 1490,
  "reason": "Plot of a real trained model (learned feature shape function), no data to redraw"
 }
];
