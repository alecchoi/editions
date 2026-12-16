# Stride
[Try the interactive demo](https://alecchoi.github.io/editions/stride/)

This experiment asks whether boosted trees improve on a simple linear model for synthetic race times. It demonstrates an ML pipeline and browser inference. It has no evidence of accuracy on real people.

## Reproduce
Use Python 3.11 or 3.12 in a virtual environment. From this directory run

    python -m pip install -r requirements.txt
    python train.py
    python -m http.server 8000 --directory ..

Open http://localhost:8000/stride/ for the dashboard. The parent directory supplies shared fonts. The deployed page only needs static hosting. Slider inputs never leave the browser.

## Method
Seed 42 generates independent 12-week histories and future simulated race times. The ordered split uses 32 training, eight calibration and eight test event weeks. This is a stationary simulation with no real calendar effects. Each runner is assigned to one split. No feature uses the race outcome. See train.py for the exact target equation and parameters.

Three separate gradient boosting models are evaluated against training-mean and linear predictors using mean absolute error in seconds. Calibration uses split conformal absolute residuals at nominal 90% coverage under exchangeability. Permutation importance is the increase in test MAE across ten shuffles per feature. No test points are used to fit weights or set the interval. Each JSON model includes an inference fixture for the JS implementation.

The simulator embeds a relationship between running pace and race pace. Learning it says little about accuracy outside this generator. Long-run distance and weekly distance correlate, so feature rankings need care. The sliders are hypothetical inputs, not interventions. Histories and outcomes are synthetic. A future validation study should use consented data, runner-disjoint chronological splits and a recent-race baseline.
