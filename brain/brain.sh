#!/bin/bash
# The brain's main loop: predict CPU, memory and disk, and say why.

CONFIG=${CONFIG:-/config/miro.conf}
DATA=${DATA:-/data}
HERE=$(dirname "$0")

was_trouble=0

# predict COLUMN LABEL LIMIT
predict() {
  awk -v metric="$1" -v label="$2" -v limit="$3" -v now="$(date +%s)" \
      -v window="$WINDOW_MIN" -v ahead="$AHEAD_MIN" -v normal_hours="$NORMAL_HOURS" \
      -f "$HERE/predict.awk" "$DATA/history.csv"
}

# Pet memory: which day of the week has the highest average CPU?
worst_day() {
  awk -F, 'NR > 1 { day = strftime("%A", $1); sum[day] += $2; count[day]++ }
           END {
             for (day in sum) {
               days++
               average = sum[day] / count[day]
               if (average >= worst) { worst = average; name = day }
             }
             if (days < 2) print "I have not lived long enough to hate a day yet."
             else printf "%s is my worst day: the CPU averages %.0f%%.\n", name, worst
           }' "$DATA/history.csv"
}

while true; do
  source "$CONFIG"

  if [[ -s $DATA/history.csv ]]; then
    {
      echo "metric,normal,spread,before,recent,forecast,limit,trouble,reason"
      predict cpu  CPU    "$CPU_MAX"
      predict mem  Memory "$MEM_MAX"
      predict disk Disk   "$DISK_MAX"
    } > "$DATA/prediction.tmp"
    mv "$DATA/prediction.tmp" "$DATA/prediction.csv"
    worst_day > "$DATA/memory.txt"

    # Column 8 is "trouble". Show the predictions on the screen, with the reason.
    awk -F, 'NR > 1 { printf "%s: %s%s\n", $1, $9, ($6 == "" ? "" : ", so I expect " $6 "% (limit " $7 "%)") }' \
        "$DATA/prediction.csv"

    # Alert once when trouble appears, not on every loop.
    trouble=$(awk -F, '$8 == 1 { print $1 ": " $9 ", so I expect " $6 "%"; exit }' "$DATA/prediction.csv")
    if [[ -n $trouble && $was_trouble == 0 ]]; then
      echo "$(date +%s)|brain|$trouble" | tee -a "$DATA/alerts.log"
    fi
    if [[ -n $trouble ]]; then was_trouble=1; else was_trouble=0; fi
  fi

  sleep "$BRAIN_INTERVAL"
done
