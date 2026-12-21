# The brain (Naira)

Learns what is normal from `history.csv` and predicts the next 30 minutes for
CPU, memory and disk, always with a reason.

| File | What it does |
|---|---|
| `predict.awk` | predicts one metric and explains it |
| `brain.sh` | the loop: runs the prediction for each metric, alerts, finds the worst day |
| `backtest.sh` | replays a recorded history to measure how good the brain is |

## The method

1. **Normal:** the average and the spread (standard deviation) of the last 24 hours.
2. **Trend:** the average of the last 10 minutes against the 10 minutes before.
3. If the change is bigger than the spread, it is a trend, so continue it: 30
   minutes ahead is 3 windows, so add 3 times the change. Otherwise it is noise,
   so expect the recent average to stay.

Example: CPU went from 12% to 30%, and the spread is 6. The change of 18 is a
trend, so the forecast is 30 + 3 x 18 = 84%. With a limit of 70%, Miro worries.

## Does it fit our data?

Run the test on the stress diaries and write the results here:

```bash
docker compose exec brain bash /app/backtest.sh /data/history.csv cpu
```

It compares our error with the laziest guess possible, "nothing changes". If we
do not beat it, the trend rule is not helping, and `WINDOW_MIN` should change.

| Machine | Metric | Our error | "Nothing changes" | Caught | Missed | False alarms |
|---|---|---|---|---|---|---|
| Zeyad (WSL, 12 cores) | CPU | 1.5 | 1.5 | 0 | 0 | 0 |
| Zeyad | Memory | 0.0 | 0.0 | 0 | 0 | 0 |
| Zeyad | Disk | 0.0 | 0.0 | 0 | 0 | 0 |

Zeyad's history (2,371 lines, 21 December) was almost all idle, so there was
nothing to predict: our error equals "nothing changes", and that is expected.

The test that matters is a slow problem. In the ramp test of the stress diary (one
more `yes` every 2 minutes) the brain alerted at 12:48:34 with the CPU at 66%, and
Miro became tired at 12:50:15: **1 min 41 s of warning**. It was late because
"normal" includes the last 24 hours, and our own stress tests that day made the
spread 28 points, so smaller changes were treated as noise.

## Questions to expect

- **Why a moving average?** CPU jumps every second. The average of 10 minutes
  hides the jumps and keeps the direction.
- **Why compare with the spread?** Without it every small wobble would be
  multiplied by 3 and Miro would worry all day.
- **What can it not predict?** Sudden things. A program that starts in 20 minutes
  leaves no trace now. It only continues what has already begun.
- **Why `sum_squares / count - normal * normal`?** It is the variance formula that
  needs one pass over the file. Its square root is the spread.
- **Why "still learning"?** It needs 20 minutes of history: two windows to compare.
- **Why `trouble = (forecast > limit)` on its own line?** In awk, `>` inside
  `printf` means "write to a file", as in bash.

## Live changes to practise

- **Predict faster in a demo:** `WINDOW_MIN=1` in `config/miro.conf`. It then needs
  only 2 minutes of history.
- **Predict another metric:** add a line such as `predict load Load "$LOAD_MAX"`.
