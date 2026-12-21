#!/bin/bash
# The senses' main loop: measure, decide how it feels, write one log line, wait.

CONFIG=${CONFIG:-/config/miro.conf}
DATA=${DATA:-/data}
DISK_PATH=${DISK_PATH:-/}

source "$(dirname "$0")/senses.sh"

HEADER="epoch,cpu,load,mem,disk,net,temp,zombies,feeling"
declare -A was_over    # remembers which limits were already crossed

# Show an alert on the screen and keep it in alerts.log.
alert() {
  echo "$(date +%s)|senses|$1" | tee -a "$DATA/alerts.log"
}

# check NAME VALUE LIMIT FEELING MESSAGE
# Over the limit: set the feeling, and alert only the first time.
check() {
  local name=$1 value=$2 limit=$3 over_feeling=$4 message=$5
  if (( value > limit )); then
    feeling=$over_feeling
    if [[ -z ${was_over[$name]} ]]; then alert "$message"; fi
    was_over[$name]=yes
  else
    was_over[$name]=""
  fi
}

# The last hour only, so the web page does not download the whole history.
# Writing to a temporary file first means nobody ever reads half a file.
write_recent() {
  {
    echo "$HEADER"
    tail -n $((3600 / INTERVAL)) "$DATA/history.csv" | grep -v '^epoch'
  } > "$DATA/recent.tmp"
  mv "$DATA/recent.tmp" "$DATA/recent.csv"
}

if [[ ! -s $DATA/history.csv ]]; then echo "$HEADER" > "$DATA/history.csv"; fi
touch "$DATA/alerts.log"

source "$CONFIG"
read_cpu; read_net; sleep 1    # a first reading to compare with

while true; do
  source "$CONFIG"

  read_cpu; read_load; read_mem; read_disk; read_net; read_temp; read_zombies

  # The last check that fails wins, so they go from mildest to most urgent.
  feeling=ok
  check cpu     "$cpu"     "$CPU_MAX"    tired    "CPU is at $cpu% (limit $CPU_MAX%)"
  check load    "$load"    "$LOAD_MAX"   tired    "Load is at $load% of the cores (limit $LOAD_MAX%)"
  check mem     "$mem"     "$MEM_MAX"    tired    "Memory is at $mem% (limit $MEM_MAX%)"
  check disk    "$disk"    "$DISK_MAX"   hungry   "Disk is $disk% full (limit $DISK_MAX%)"
  check temp    "$temp"    "$TEMP_MAX"   feverish "CPU is at $temp C (limit $TEMP_MAX C)"
  check zombies "$zombies" "$ZOMBIE_MAX" feverish "$zombies zombie processes (limit $ZOMBIE_MAX)"

  line="$(date +%s),$cpu,$load,$mem,$disk,$net,$temp,$zombies,$feeling"
  echo "$line" >> "$DATA/history.csv"
  write_recent
  echo "$line"

  sleep "$INTERVAL"
done
