# Design choices

## A. Log format

CSV with a header, one line every `INTERVAL` seconds, in `history.csv`:

```
epoch,cpu,load,mem,disk,net,temp,zombies,feeling
1797703200,12,8,41,63,20,0,0,ok
```

| Field | Meaning |
|---|---|
| `epoch` | seconds since 1970, easy to subtract |
| `cpu` | % of all cores in use since the last line |
| `load` | 1-minute load average as % of the number of cores |
| `mem` | % of memory in use |
| `disk` | % of disk used |
| `net` | KB/s received + sent |
| `temp` | hottest sensor in °C, `0` when there is no sensor |
| `zombies` | number of zombie processes |
| `feeling` | what the senses feel: `ok`, `tired`, `hungry`, `feverish` |

Every value is a whole number, because bash can only compare whole numbers.

Alerts use pipes, because their messages are sentences and may contain commas:
`epoch|part|message`.

## B. Thresholds

They live in `config/miro.conf`. **The current values are starting points.**
Replace them after the stress diary and write the measurement next to each one.

Measured on Zeyad's machine (WSL, 12 cores, 15.6 GB) on 21 December 2026; see
[evidence/stress-diary/zeyad.md](evidence/stress-diary/zeyad.md). **Add a column
for each member's machine**, then agree on the final values.

| Setting | Now | Idle (Zeyad) | Under stress (Zeyad) | Why this value |
|---|---|---|---|---|
| `CPU_MAX` | 70% | 0% | 99% (12 `yes`) | far above idle and reached within 5 s of real load; low enough that a few busy cores do not count |
| `LOAD_MAX` | 100% | 1% | 86% after 2 min | one waiting process per core. It never fired in a 2-minute test because the 1-minute average climbs slowly; it is for long overloads, CPU % catches short ones |
| `MEM_MAX` | 80% | 4% | 85% (12.8 GB held) | idle is very low because cache counts as available; 80% still leaves about 3 GB free |
| `DISK_MAX` | 85% | 1% (bowl) | 96% (1 GB in the 1.2 GB bowl) | 15% free is when filling up becomes urgent on a normal disk |
| `TEMP_MAX` | 80 °C | no sensor | no sensor | WSL has no sensor; 80 °C is where laptop CPUs start to slow down. Needs a member with real Linux to check |
| `ZOMBIE_MAX` | 3 | 0 | 4 (made on purpose) | a healthy machine has 0; one or two can appear for a moment |
| `SLEEP_CPU` | 3% | 0% | | idle never went above 0% for 2 minutes, so 3% means "nothing is happening" |

## C. Personality

- **Name:** Miro, a long-haired black and white cat with a patch over one eye.
- **How he talks:** short, dry and slightly snobbish. He is never at fault.
- **Habit:** he shouts "Post!" when the network is busy.

- **Roy:** a big, friendly black dog who guards the porch. He stands for the guard
  dog part: when it finds something, he is on alert and a storm starts.
- **Their house:** each room is one part of the computer. The stove is the CPU, the
  bookshelf is the memory, the biscuit jar is the disk, the post is the network.

## D. Extra metric

**Zombie processes**, which Miro calls fleas. A zombie has finished but its
parent never collected its exit code, so it stays in the process table. Too many
of them make him **feverish**. WSL and VMs have no temperature sensor, so there
this is what causes the fever.

## E. Report style

One page for the last hour: a table (lowest, average, highest), one line chart
per metric with its limit drawn on it, a strip showing the feeling over time, and
the alerts. It prints cleanly.

## Which mood wins

Several things can be wrong at once, so the most urgent mood is shown:

scared > feverish > hungry > tired > worried > sleeping > happy
