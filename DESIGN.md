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

| Setting | Now | Idle on our machines | Under stress | Final value and why |
|---|---|---|---|---|
| `CPU_MAX` | 70% | | | |
| `LOAD_MAX` | 100% | | | |
| `MEM_MAX` | 80% | | | |
| `DISK_MAX` | 85% | | | |
| `TEMP_MAX` | 80 °C | | | |
| `ZOMBIE_MAX` | 3 | | | |
| `SLEEP_CPU` | 3% | | | |

## C. Personality

- **Name:** Miro, a long-haired black and white cat with a patch over one eye.
- **How he talks:** short, dry and slightly snobbish. He is never at fault.
- **Habit:** he shouts "Post!" when the network is busy.

- **Roy:** a big, friendly black dog who stands for the guard dog part. When it finds
  something, his frame glows red.
- **The look:** real photos of Miro and Roy next to a panel of brass instruments. The
  panel is painted like the window frame behind Miro. His eyes are retouched for each
  mood, and the light in the photo changes with it.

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
