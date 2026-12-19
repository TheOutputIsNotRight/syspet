#!/bin/bash
# The senses: one small function per metric.
# Each function saves its answer in a global variable with the metric's name.

# CPU: /proc/stat counts the time spent in each state since boot.
# The usage now is what changed between the last reading and this one.
read_cpu() {
  local label user nice system idle iowait irq softirq steal rest
  read -r label user nice system idle iowait irq softirq steal rest < /proc/stat

  local idle_time=$((idle + iowait))
  local total_time=$((user + nice + system + idle + iowait + irq + softirq + steal))
  local total_change=$((total_time - old_total))
  local idle_change=$((idle_time - old_idle))

  if (( total_change > 0 )); then
    cpu=$(( 100 * (total_change - idle_change) / total_change ))
  fi
  old_total=$total_time
  old_idle=$idle_time
}

# Load: 100 means there is exactly one busy process for every core.
read_load() {
  load=$(awk -v cores="$(nproc)" '{ printf "%d", 100 * $1 / cores }' /proc/loadavg)
}

# Memory: "available" counts cache that can be freed, so it is fairer than "free".
read_mem() {
  mem=$(free -m | awk '/^Mem:/ { printf "%d", 100 * ($2 - $7) / $2 }')
}

# Disk: df prints a header and then "63%". Keep only the digits.
read_disk() {
  disk=$(df --output=pcent "$DISK_PATH" | tail -n 1 | tr -dc '0-9')
}

# Network: total bytes of the real cards, then the change per second in KB.
read_net() {
  local now bytes
  now=$(date +%s)
  bytes=$(tr ":" " " < /proc/net/dev |
    awk 'NR > 2 && $1 !~ /^(lo|docker|br-|veth)/ { sum += $2 + $10 }
         END { printf "%.0f", sum }')
  if (( old_bytes > 0 && now > old_time && bytes >= old_bytes )); then
    net=$(( (bytes - old_bytes) / 1024 / (now - old_time) ))
  fi
  old_bytes=$bytes
  old_time=$now
}

# Temperature: the hottest sensor. The files hold thousandths of a degree.
# Without a sensor (WSL, VM) the answer stays 0.
read_temp() {
  local file value
  temp=0
  for file in /sys/class/thermal/thermal_zone*/temp; do
    value=$(cat "$file" 2>/dev/null) || continue
    if (( value / 1000 > temp )); then temp=$((value / 1000)); fi
  done
}

# Zombies (our extra metric): processes whose state starts with Z.
read_zombies() {
  zombies=$(ps -eo stat= | grep -c '^Z')
}

# The first reading has nothing to compare with, so start from zero.
old_total=0 old_idle=0 old_bytes=0 old_time=0
cpu=0 net=0
