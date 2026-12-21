#!/bin/bash
# How good is the brain? Replay a recorded history and check its predictions.
# Every 5 minutes we ask for a prediction using only the lines before that
# moment, then look at what really happened AHEAD_MIN later.
#
# Usage: backtest.sh [history.csv] [metric]

CONFIG=${CONFIG:-/config/miro.conf}
HISTORY=${1:-${DATA:-/data}/history.csv}
METRIC=${2:-cpu}
HERE=$(dirname "$0")

source "$CONFIG"
case $METRIC in
  cpu)  limit=$CPU_MAX ;;
  mem)  limit=$MEM_MAX ;;
  disk) limit=$DISK_MAX ;;
  *) echo "metric must be cpu, mem or disk"; exit 1 ;;
esac

first=$(awk -F, 'NR == 2 { print $1 }' "$HISTORY")
last=$(tail -n 1 "$HISTORY" | cut -d, -f1)

for (( now = first + 2 * WINDOW_MIN * 60; now + AHEAD_MIN * 60 <= last; now += 300 )); do
  prediction=$(awk -v metric="$METRIC" -v label="$METRIC" -v limit="$limit" -v now="$now" \
    -v window="$WINDOW_MIN" -v ahead="$AHEAD_MIN" -v normal_hours="$NORMAL_HOURS" \
    -f "$HERE/predict.awk" "$HISTORY")

  # What really happened: the average of the 5 minutes up to the target time.
  actual=$(awk -F, -v metric="$METRIC" -v target=$((now + AHEAD_MIN * 60)) '
    NR == 1 { for (i = 1; i <= NF; i++) if ($i == metric) col = i; next }
    $1 > target - 300 && $1 <= target { sum += $col; count++ }
    END { if (count) printf "%.0f", sum / count }' "$HISTORY")

  echo "$prediction,$actual"
done | awk -F, -v metric="$METRIC" '
  # 5 = recent average, 6 = forecast, 7 = limit, 8 = trouble, 10 = what happened
  $6 == "" || $10 == "" { next }
  {
    tests++
    error += ($6 > $10 ? $6 - $10 : $10 - $6)
    lazy  += ($5 > $10 ? $5 - $10 : $10 - $5)
    happened = ($10 > $7)
    if ($8 && happened)   caught++
    if ($8 && !happened)  false_alarms++
    if (!$8 && happened)  missed++
  }
  END {
    if (!tests) { print "Not enough history to test yet."; exit }
    printf "%s: %d predictions tested\n", metric, tests
    printf "  average error:              %.1f points\n", error / tests
    printf "  error of \"nothing changes\": %.1f points\n", lazy / tests
    printf "  trouble caught %d, missed %d, false alarms %d\n", caught, missed, false_alarms
  }'
