# Stride
[Interactive running time lab](https://alecchoi.github.io/editions/stride/)

## Public data and attribution
Adapted from [mexwell, Long Distance Running Dataset](https://www.kaggle.com/datasets/mexwell/long-distance-running-dataset), released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Uses run_ww_2019_d.csv. Stride selects numeric daily totals and anonymized grouping keys, filters, aggregates, fits models and publishes rounded summary data. The source describes athletes from a running social network. The population may not represent casual runners. No raw activity records or runner identifiers are included here.

## Reproduce
Use Python 3.11 or 3.12. Download the single daily file as a CSV or zip archive. Keep intermediates outside the repository.

    python -m pip install -r requirements.txt
    curl -fL https://www.kaggle.com/api/v1/datasets/download/mexwell/long-distance-running-dataset/run_ww_2019_d.csv -o /tmp/run.zip
    python prepare.py /tmp/run.zip /tmp/days.npz
    python train.py /tmp/days.npz
    python -m http.server 8000 --directory ..

The single-file archive used here had SHA256 5702ff401dd3d29c5e4706f0a3a698283586195ece9cbb0304bacde91c2ad1f8. With Playwright installed and Chromium at /usr/bin/chromium, run python verify.py http://localhost:8000/stride/ in another terminal. Browser inference uses exported regression trees. Inputs stay local. The unit preference persists in local storage.

## Evaluation
The target is daily elapsed running minutes converted to seconds at a standard distance using that day's average pace. Actual daily distance must fall within 2% of the target and pace within 180–600 s/km. This is a daily-effort proxy. Multiple outings, warm-ups and easy runs cannot be separated from competitive efforts.

Seed 42 assigns distinct athlete groups to training (March 26–August 31), calibration (September–October) and testing (November–December). Each runner contributes a single randomly selected qualifying day per distance within their assigned period. The same runner may appear at several distances, so do not sum test counts. The preceding 28 days must have at least eight active days. Zero distance with zero duration counts as rest. Active days require at most 100 km and pace of 150–900 s/km. Features use only prior days. The reference chart uses weekly medians over 6,336 members of the 5K training cohort with 12 complete active weeks. Starting inputs are rounded averages of the last four chart weeks.

Models compare a training mean, linear regression and 85 boosted depth-three trees. Metric is mean absolute error in seconds. Feature importance measures increased error after ten independent permutations. Correlated predictors complicate interpretation. Intervals use absolute calibration errors at rank ceil(0.9 × (n+1)) rounded up to a second. Temporal drift may violate exchangeability. The test scatterplot groups paired predictions and outcomes into rounded minute bins. The experiment evaluates generalization across athletes and dates within one source, not official race prediction or causal training effects.
