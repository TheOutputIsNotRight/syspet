# The senses (Zeyad)

Measures the computer every `INTERVAL` seconds and writes one line to `history.csv`.

| File | What it does |
|---|---|
| `senses.sh` | one function per metric (`read_cpu`, `read_mem`...) |
| `collector.sh` | the loop: measure, check the limits, write the line |
| `make-bowl.sh` | makes a small disk for the "hungry" experiment |

## Where each number comes from

| Metric | Source |
|---|---|
| CPU | `/proc/stat`, the change between two readings |
| Load | `/proc/loadavg` divided by `nproc` |
| Memory | `free -m`, total minus available |
| Disk | `df` |
| Network | `/proc/net/dev`, the change per second |
| Temperature | `/sys/class/thermal/thermal_zone*/temp` |
| Zombies | `ps`, processes in state `Z` |

## Questions to expect

- **Why read `/proc/stat` twice?** It holds totals since boot. One reading gives
  the average since boot; the difference between two gives the usage now.
- **Why can a container see the host's CPU?** Containers share the host's kernel,
  and `/proc/stat` is not separated per container. Processes and network cards
  *are* separated, which is why compose sets `pid: host` and `network_mode: host`.
- **Why does an alert appear only once?** `was_over` remembers that the limit was
  already crossed. It is cleared when the value drops, so the next crossing alerts.
- **Why write `recent.tmp` and then `mv`?** `mv` inside one disk is a single step,
  so the page sees the old file or the new one, never half of one.
- **What is a zombie?** A process that ended while its parent has not called
  `wait()`. It uses no CPU or memory, only a place in the process table.
- **Why is the CPU limit checked with `(( ))`?** It compares numbers; `[[ > ]]`
  compares text, where "9" is bigger than "10".

## Live changes to practise

- **Log interval:** change `INTERVAL` in `config/miro.conf`. No restart needed.
- **Alert on a new metric**, for example the number of processes:
  1. `senses.sh`: `read_procs() { procs=$(ps -e --no-headers | wc -l); }`
  2. `collector.sh`: call `read_procs` with the others, then add
     `check procs "$procs" "$PROCS_MAX" tired "$procs processes (limit $PROCS_MAX)"`
     and put `PROCS_MAX=300` in `config/miro.conf`.
  3. Run `docker compose up -d --build collector`.

  To log it as well, add it to `HEADER` and `line`. The page finds columns by
  name, but keep `epoch` first and delete the old history so the columns match.

## Try the zombies

```bash
for i in 1 2 3 4; do bash -c 'sleep 1 & exec sleep 60' & done
```

Each `bash` starts a child and then turns into `sleep`, which never collects it.
