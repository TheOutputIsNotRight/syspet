# Predicts one metric from history.csv and prints one CSV line.
#
# Inputs: metric (column name), label, limit, now (epoch),
#         window (minutes), ahead (minutes), normal_hours
#
# The idea, in three steps:
#   1. Learn "normal": the average and the spread of the last day.
#   2. Compare the average of the last window with the window before it.
#   3. If the change is bigger than the normal spread it is a trend: continue it.
#      If not, it is only noise: expect the recent average to stay.

BEGIN { FS = ","; window *= 60; ahead *= 60 }

# The header line tells us which column holds the metric.
NR == 1 { for (i = 1; i <= NF; i++) if ($i == metric) col = i; next }

$1 > now { next }                              # the future: only in a backtest
$1 <= now - normal_hours * 3600 { next }       # too old to be "normal"

{
  value = $col
  count++; sum += value; sum_squares += value * value
}
$1 > now - window                           { recent_count++; recent_sum += value }
$1 > now - 2 * window && $1 <= now - window { before_count++; before_sum += value }

END {
  # Both windows need data, or there is nothing to compare.
  if (recent_count == 0 || before_count < recent_count / 2) {
    printf "%s,,,,,,%d,0,still learning: I need %d minutes of history\n", label, limit, 2 * window / 60
    exit
  }

  normal   = sum / count
  variance = sum_squares / count - normal * normal
  spread   = variance > 0 ? sqrt(variance) : 0

  recent = recent_sum / recent_count
  before = before_sum / before_count
  change = recent - before
  size   = change < 0 ? -change : change

  if (size > spread) {
    forecast = recent + change * ahead / window
    reason = sprintf("went from %.0f%% to %.0f%% in %d minutes", before, recent, window / 60)
  } else {
    forecast = recent
    reason = sprintf("steady around %.0f%% (normal is %.0f%%)", recent, normal)
  }
  if (forecast > 100) forecast = 100
  if (forecast < 0)   forecast = 0

  # Compared here because ">" inside printf would mean "write to a file".
  trouble = (forecast > limit)

  printf "%s,%.0f,%.0f,%.0f,%.0f,%.0f,%d,%d,%s\n", label, normal, spread,
         before, recent, forecast, limit, trouble, reason
}
