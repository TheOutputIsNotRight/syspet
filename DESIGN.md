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

## B. Thresholds (final)

These are our final limits, set in `config/miro.conf`. We chose each one from our
own measurements on Zeyad's machine (WSL, 12 cores, 15.6 GB) on 21 December 2026: [evidence/stress-diary/zeyad.md](evidence/stress-diary/zeyad.md).

| Setting | Final value | Idle | Under stress | Why |
|---|---|---|---|---|
| `CPU_MAX` | 70% | 0% | 99% within 5 s | far above idle, so a real load crosses it at once; a few busy cores do not |
| `LOAD_MAX` | 100% | 1% | 86% after 2 min | one waiting process per core. It is for long overloads; the 1-minute average climbs too slowly for short ones, which `CPU_MAX` catches |
| `MEM_MAX` | 80% | 4% | 85% (12.8 GB held) | idle is low because cache counts as available; at 80% about 3 GB is still free |
| `DISK_MAX` | 85% | 1% | 96% (1 GB in the bowl) | with 15% free, a full disk is close |
| `TEMP_MAX` | 80 °C | no sensor | no sensor | where laptop CPUs start to slow down; WSL has no sensor, so zombies cover "feverish" |
| `ZOMBIE_MAX` | 3 | 0 | 4 (made on purpose) | a healthy machine has 0; 4 means a parent is not collecting its children |
| `SLEEP_CPU` | 3% | 0% | | idle never went above 0%, so 3% means "nothing is happening" |
| `SLEEP_MIN` | 5 min | | | a short pause should not put him to sleep |
| `HOG_CPU` | 50% | | `head` at 58% was caught | an unknown program using half a core for 5 s is worth a look |
| `SCARED_MIN` | 2 min | | | long enough to see on the page |
| `BUSY_NET` | 500 KB/s | 0 KB/s | | far above our background traffic |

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
