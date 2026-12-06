import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
import shap
from style import *
from registry import figure

data = pd.read_csv("https://raw.githubusercontent.com/Garve/towards_data_science/main/Symbolic%20Regression/free_fall.csv")
X = data[["h", "g"]]
y = data["t"]
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=123)
rf = RandomForestRegressor(random_state=123).fit(X_train, y_train)
print("test r2", rf.score(X_test, y_test))
te = shap.TreeExplainer(rf, feature_names=["h", "g"])
shapley_values = te(X)


@figure("img/1-3Ozp57Xy8X2b9MJVGWCTyQ.webp", origin="code",
        alt="Two SHAP dependence plots of a random forest for the fall time: the SHAP value of the height h rises steeply with h, while the SHAP value of the gravitational acceleration g drops sharply for small g and then flattens.")
def shap_scatter():
    fig, axes = plt.subplots(1, 2, figsize=(640 / 72, 300 / 72), sharey=True)
    for ax, j, name in zip(axes, [0, 1], ["h", "g"]):
        xv = shapley_values.data[:, j]; sv = shapley_values.values[:, j]
        ax.scatter(xv, sv, s=7, color=C.c4, alpha=0.55, linewidths=0, zorder=3)
        # density histogram along the bottom, as in shap's own plot
        counts, edges = np.histogram(xv, bins=40)
        lo = sv.min() - 1.0
        ax.bar(edges[:-1], counts / counts.max() * 4.0, width=np.diff(edges), bottom=lo, align="edge", color=C.grid, zorder=1)
        ax.set_xlabel(name); ax.grid(axis="x", visible=False)
    axes[0].set_ylabel("SHAP value")
    fig.tight_layout()
    return fig
