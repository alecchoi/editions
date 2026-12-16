# Stride — race equivalents and wearable experiments
[Open Stride](https://alecchoi.github.io/editions/stride/)

## Inputs and reproduction
Install requirements.txt, then run these commands from this directory. Keep raw research data outside Git.

    curl -fL https://ndownloader.figshare.com/files/7169801 -o /tmp/races.xlsx
    curl -fL https://www.kaggle.com/api/v1/datasets/download/jeffreybraun/running-log-insight -o /tmp/runs.zip
    python race_train.py /tmp/races.xlsx /tmp/runs.zip

Check the survey XLSX against Figshare MD5 1357a14b7a78f5cad3dc9108f148dc06. Serve the parent directory and run python verify.py http://localhost:8000/stride/ with Playwright and Chromium.

## Race estimates
Derived from Andrew Vickers and Emily Vertosick, [Additional file 2](https://doi.org/10.6084/m9.figshare.c.3636602_D1.v1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [study](https://doi.org/10.1186/s13102-016-0052-y). We selected raw self-reported finish times rather than difficulty-adjusted times. Positive typical mileage, peak >= typical, both distances and a development or validation group are required. Groups 1–2 train, group 3 tests. Runners may enter multiple distance comparisons.

The target is log(actual time / Riegel equivalent). Ridge regression with fixed alpha 10 uses training-only standardization. The reference-only adjustment uses log reference time. The full model also uses log typical miles, log peak-to-typical ratio, and two binary training indicators. The 5K target uses a 10K reference. Other targets use 5K. The survey captures shared training habits rather than dated training blocks for each race. Results are cross-sectional. Race order and certified chip times are unavailable. Small observed gains may be sampling noise.

## Sensor experiment
[Jeffrey Braun, Running Log Insight](https://www.kaggle.com/datasets/jeffreybraun/running-log-insight), CC0. One Garmin log. Running only, at least one mile, 4–15 min/mi, 80–210 bpm, 120–220 steps/min. Distance units checked through cadence and stride length. Training precedes testing by calendar day. Fit same-session seconds per mile from HR and cadence with ridge regression. Controls span training percentiles 5–95. These readings were not collected from survey participants. The experiment is descriptive and cannot supply race predictors. No personal records are bundled.

## Original training-log experiment

## Public data and attribution
Adapted from [mexwell, Long Distance Running Dataset](https://www.kaggle.com/datasets/mexwell/long-distance-running-dataset), released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Uses run_ww_2019_d.csv. Stride selects numeric daily totals and anonymized grouping keys, filters, aggregates, fits models and publishes rounded summary data. The source describes athletes from a running social network. The population may not represent casual runners. No raw activity records or runner identifiers are included here.

## Reproduce
Use Python 3.11 or 3.12. Download the single daily file as a CSV or zip archive. Keep intermediates outside the repository.

    python -m pip install -r requirements.txt
    curl -fL https://www.kaggle.com/api/v1/datasets/download/mexwell/long-distance-running-dataset/run_ww_2019_d.csv -o /tmp/run.zip
    python prepare.py /tmp/run.zip /tmp/days.npz
    python train.py /tmp/days.npz
    python -m http.server 8000 --directory ..

The single-file archive used here had SHA256 5702ff401dd3d29c5e4706f0a3a698283586195ece9cbb0304bacde91c2ad1f8. With Playwright installed and Chromium at /usr/bin/chromium, run python verify_efforts.py http://localhost:8000/stride/efforts.html in another terminal. Browser inference uses exported regression trees. Inputs stay local. The unit preference persists in local storage.

## Evaluation
The target is daily elapsed running minutes converted to seconds at a standard distance using that day's average pace. Actual daily distance must fall within 2% of the target and pace within 180–600 s/km. This is a daily-effort proxy. Multiple outings, warm-ups and easy runs cannot be separated from competitive efforts.

Seed 42 assigns distinct athlete groups to training (March 26–August 31), calibration (September–October) and testing (November–December). Each runner contributes a single randomly selected qualifying day per distance within their assigned period. The same runner may appear at several distances, so do not sum test counts. The preceding 28 days must have at least eight active days. Zero distance with zero duration counts as rest. Active days require at most 100 km and pace of 150–900 s/km. Features use only prior days. The reference chart uses weekly medians over 6,336 members of the 5K training cohort with 12 complete active weeks. Starting inputs are rounded averages of the last four chart weeks.

Models compare a training mean, linear regression and 85 boosted depth-three trees. Metric is mean absolute error in seconds. Feature importance measures increased error after ten independent permutations. Correlated predictors complicate interpretation. Intervals use absolute calibration errors at rank ceil(0.9 × (n+1)) rounded up to a second. Temporal drift may violate exchangeability. The test scatterplot groups paired predictions and outcomes into rounded minute bins. The experiment evaluates generalization across athletes and dates within one source, not official race prediction or causal training effects.
