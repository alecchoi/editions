# Two different evidence levels

## Exploratory fit
[Gintoro, Predicting Marathon Time Using Wearable and Physiological Data](https://doi.org/10.5281/zenodo.19394056), Zenodo, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Download smy_garmin.csv from the record, install ../requirements.txt and run python experiment.py /path/to/smy_garmin.csv. The script checks the exact input digest, selects five fields, standardizes and fits ridge regression with alpha 10. Only coefficients, intercept and slider percentiles are deployed. No Garmin account or personal uploads.

The example notebook uses a six-month window before an event. The released table does not establish per-row timing, IDs, independence or chip-time provenance. Its 100 records are attributed to 16 participants. Five-fold row diagnostics keep identical input vectors together but can still put the same athlete in training and testing. They are debugging comparisons only. Do not treat them as new-runner accuracy, causal effects, or independent evidence of sensor benefit.

## Official-results candidate pipeline (not fitted or deployed)
Requires licensed, provider-linked CSVs with stable pseudonymous keys. Review timing-provider provenance, permission, units, race distance and linkage before invoking. No name matching. The program checks format and consistency but cannot authenticate URLs or verify a timing provider.

- workouts.csv columns: cohort,runner_id,session_id,date,km,seconds,heart_bpm,cadence_spm
- results.csv columns: cohort,runner_id,event_id,date,km,finish_s,timing,source_url
- Dates use local event calendar YYYY-MM-DD. Timing must be official_chip and the URL must cite the source. Session means are bpm and total steps/minute. Each person must have one stable key across all inputs.

Run python -B test_linked.py for fixture checks. After review run python train.py workouts.csv results.csv --cutoff YYYY-MM-DD --reviewed-source-and-license --output /tmp/candidate.json. Choose the cutoff in advance. Do not commit raw data or individual predictions.

Use the 28 days before the first eligible event per person, at least eight sensor-bearing days in three weeks. Only sessions with both plausible sensors count, so missing coverage may bias distance. Fit log seconds/km from log event distance, weekly volume, longest session, time per km, active days and duration-weighted HR and cadence. Compare against sensor ablations using the same runners. At least 100 earlier runners and 30 later runners are conservative implementation gates, not guarantees of sufficient evidence. Review test errors by event, sensor coverage and distance before release.
