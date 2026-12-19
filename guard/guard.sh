#!/bin/bash
# The guard dog: four defensive checks on our own machine.
# It only looks and reports. It never blocks, kills or changes anything.

CONFIG=${CONFIG:-/config/miro.conf}
DATA=${DATA:-/data}
AUTH_LOG=${AUTH_LOG:-/host/log/auth.log}
ETC=${ETC:-/host/etc}
HERE=$(dirname "$0")

# Files that an attacker would like to change.
WATCHED=("$ETC/passwd" "$ETC/group" "$ETC/hosts" "$ETC/crontab" "$ETC/ssh/sshd_config")

mkdir -p "$DATA/guard"
PORTS=$DATA/guard/ports.txt
HASHES=$DATA/guard/hashes.txt
declare -A reported    # processes we already barked about

alert() {
  echo "$(date +%s)|guard|$1" | tee -a "$DATA/alerts.log"
}

# 1. Failed logins: count the failures in the log. More than last time = new ones.
count_failures() {
  grep -c 'authentication failure' "$AUTH_LOG" 2>/dev/null
}
check_logins() {
  local failures
  failures=$(count_failures)
  failures=${failures:-0}
  if (( failures > old_failures )); then
    alert "$((failures - old_failures)) new failed login(s)"
  fi
  old_failures=$failures
}

# 2. Listening ports: compare with the list from the last patrol.
#    Our own page is in known-ports.txt, so restarting it is not suspicious.
list_ports() {
  ss -tln | awk 'NR > 1 { print $4 }' | grep -vxF -f "$HERE/known-ports.txt" | sort -u
}
check_ports() {
  local port
  list_ports > "$PORTS.new"
  # comm -13 prints the lines that are only in the second file: the new ports
  while read -r port; do
    alert "New listening port: $port"
  done < <(comm -13 "$PORTS" "$PORTS.new")
  mv "$PORTS.new" "$PORTS"
}

# 3. Busy processes that are not in known-processes.txt.
check_processes() {
  local pid age cpu name
  while read -r pid age cpu name; do
    # The first seconds of a process always look busy, so wait a little.
    if (( age < 5 || ${cpu%.*} < HOG_CPU )); then continue; fi
    if grep -qxF "$name" "$HERE/known-processes.txt"; then continue; fi
    if [[ -n ${reported[$pid]} ]]; then continue; fi
    alert "Unknown process $name (pid $pid) uses $cpu% CPU"
    reported[$pid]=yes
  done < <(ps -eo pid=,etimes=,pcpu=,comm=)
}

# 4. Changed files: sha256sum compares each file with its saved fingerprint.
save_hashes() {
  sha256sum "${WATCHED[@]}" 2>/dev/null > "$HASHES"
}
check_files() {
  local file changed=no
  while IFS=: read -r file _; do
    alert "File changed: ${file#/host}"
    changed=yes
  done < <(sha256sum --check --quiet "$HASHES" 2>/dev/null)
  if [[ $changed == yes ]]; then save_hashes; fi
}

# The first time, remember how things look now. That is our "safe" state.
if [[ ! -f $PORTS ]]; then list_ports > "$PORTS"; fi
if [[ ! -s $HASHES ]]; then save_hashes; fi
old_failures=$(count_failures)
old_failures=${old_failures:-0}
if [[ ! -r $AUTH_LOG ]]; then echo "Cannot read $AUTH_LOG: the login check is off"; fi
echo "Guard dog on duty, watching ${#WATCHED[@]} files"

while true; do
  source "$CONFIG"
  check_logins
  check_ports
  check_processes
  check_files
  sleep "$GUARD_INTERVAL"
done
