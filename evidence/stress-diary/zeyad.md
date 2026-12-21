# Stress diary: Zeyad

Recorded on 21 December 2026, with the whole project running (`docker compose up`).
All the files used here are in [`zeyad/`](zeyad/): the screenshots, `times.txt`
(each step with its time), `machine.txt` and the full `history.csv`.

- **Machine:** Windows 10 laptop, Ubuntu on WSL 2, host name `DESKTOP-R6U0D72`,
  user `root` (the WSL default here). 12 cores, 15.6 GB of memory for Linux.
- **Disk:** Ubuntu's disk is 1 TB and 1% full, so 1 GB would not show. The disk test
  uses the 1.2 GB food bowl from `collector/make-bowl.sh`, mounted at `/mnt/bowl`.
- **Temperature:** WSL has no sensor, so it stays at 0 ("no sensor") in every line.
- **Idle values before starting** (12:25:07 to 12:27:07, 24 lines): CPU 0%, load 1%,
  memory 4%, bowl 1%, network 0 KB/s, zombies 0. Miro was happy
  ([1-idle.png](zeyad/1-idle.png)).

> **Still to do by hand:** the brief wants each screenshot to show the
> `username@hostname` prompt. These screenshots are of the page alone. Take one
> real screenshot of the whole screen (terminal and page side by side) during the
> next run and add it here.

## 1. CPU

```bash
for i in $(seq $(nproc)); do yes > /dev/null & done     # 12 copies, one per core
# stopped after 120 s
```

- **Start / end time:** 12:27:07 to 12:29:07
- **Mood before -> during -> after:** happy -> tired (within 5 seconds) -> happy
- **Alert:** `12:27:14 senses CPU is at 99% (limit 70%)`, once, on the screen and in `alerts.log`
- **Screenshots:** [2-cpu.png](zeyad/2-cpu.png) (fire in the stove, the needle at 99%),
  [2-cpu-report.png](zeyad/2-cpu-report.png) (the spike in the hourly report)
- **History lines:**

```
1797848824,0,0,4,1,0,0,0,ok
1797848829,48,8,4,1,0,0,0,ok        <- the first 5 seconds were only half busy
1797848834,99,16,4,1,0,0,0,tired
1797848840,99,23,4,1,0,0,0,tired
...
1797848942,99,85,3,1,0,0,0,tired
1797848947,98,86,3,1,0,0,0,tired
1797848952,0,79,3,1,0,0,0,ok        <- CPU drops at once, load only slowly
1797848957,0,73,3,1,0,0,0,ok
```

## 2. Disk

```bash
sudo bash collector/make-bowl.sh
MIRO_BOWL=/mnt/bowl docker compose up -d
fallocate -l 1G /mnt/bowl/big.tmp
sleep 60
rm /mnt/bowl/big.tmp
```

- **Start / end time:** 12:30:07 to 12:31:07
- **Mood before -> during -> after:** happy -> hungry (the same second) -> happy
- **Alert:** `12:30:07 senses Disk is 96% full (limit 85%)`
- **Screenshot:** [3-disk.png](zeyad/3-disk.png) (the jar overflows, the empty bowl)
- **History lines:**

```
1797849002,0,34,3,1,0,0,0,ok
1797849007,0,31,3,96,0,0,0,hungry
1797849012,0,29,3,96,0,0,0,hungry
...
1797849062,0,12,3,96,0,0,0,hungry
1797849067,0,11,3,1,0,0,0,ok
```

## 3. Memory

```bash
head -c 12800M /dev/zero | tail      # tail keeps it all in memory; stopped after 70 s
```

- **Start / end time:** 12:31:37 to 12:32:46
- **Mood before -> during -> after:** happy -> **scared** -> tired -> happy (see below)
- **Alerts:**
  - `12:31:45 guard Unknown process head (pid 4804) uses 58.4% CPU`
  - `12:32:03 senses Memory is at 85% (limit 80%)`
- **Screenshot:** [4-memory.png](zeyad/4-memory.png) (the shelves are full, Roy is on alert)
- **History lines:** memory climbs about 17 points every 5 seconds, then stays at 85%

```
1797849098,2,7,8,1,0,0,0,ok
1797849103,13,7,26,1,0,0,0,ok
1797849108,13,8,43,1,0,0,0,ok
1797849113,13,9,61,1,0,0,0,ok
1797849118,12,9,77,1,0,0,0,ok
1797849123,9,10,85,1,0,0,0,tired
...
1797849163,5,5,85,1,0,0,0,tired
1797849168,3,5,5,1,0,0,0,ok
```

## 4. Zombies (our extra metric)

```bash
for i in 1 2 3 4; do bash -c "sleep 1 & exec sleep 40" & done
```

Each `bash` starts `sleep 1`, then replaces itself with `sleep 40` (`exec`).
`sleep 1` ends after a second, but its new parent never calls `wait()`, so it
stays a zombie until `sleep 40` ends.

- **Start / end time:** 12:37:10 to 12:37:50 (again at 12:38 for the screenshot)
- **Mood before -> during -> after:** happy -> feverish -> happy (the CPU ramp below
  was running at 16%, under the tired limit)
- **Alert:** `12:37 senses 4 zombie processes (limit 3)`
- **Screenshot:** [5-zombies.png](zeyad/5-zombies.png) (4 in the "Fleas" jar, the thermometer in his mouth)
- **`ps` output** ([zombies-ps.txt](zeyad/zombies-ps.txt)):

```
  10048   10042 Z+   sleep <defunct>
  10049   10044 Z+   sleep <defunct>
  10050   10043 Z+   sleep <defunct>
  10052   10045 Z+   sleep <defunct>
```

- **History lines:**

```
1797849435,16,13,4,1,0,0,4,feverish
1797849440,16,13,4,1,0,0,4,feverish
```

## 5. A slow CPU ramp (for the brain)

The three tests above are too short for the brain: it compares two 10-minute
windows. This one adds one more `yes` every 2 minutes, so the CPU climbs from
0% to 99% in 24 minutes, like a real problem that grows.

```bash
for i in $(seq 12); do timeout $(( (13 - i) * 120 + 120 )) yes > /dev/null & sleep 120; done
```

- **Start / end time:** 12:34:12 to 13:00:12
- **Mood:** happy -> (feverish during the zombie test) -> **worried** -> tired -> happy
- **Brain alert:** `12:48:34 brain CPU: went from 12% to 43% in 10 minutes, so I expect 100%`
  At that moment the CPU was at 66%, still under the limit.
- **Tired began:** 12:50:15 (`CPU is at 72%`), so the warning came **1 min 41 s early**.
- **Screenshots:** [6-worried.png](zeyad/6-worried.png) (the "In 30 min: CPU 100%" plate,
  the dotted prediction in the attic), [7-report.png](zeyad/7-report.png) (the hour in the report).
  The brain's file at that moment: [6-worried-prediction.csv](zeyad/6-worried-prediction.csv).
- **History lines** (one every 2 minutes, when a new `yes` started):

```
1797849254,3,2,4,1,0,0,0,ok
1797849375,13,8,4,1,0,0,0,ok
1797849616,32,24,3,1,0,0,0,ok
1797849853,43,40,3,1,0,0,0,ok
1797850094,62,57,3,1,0,0,0,ok
1797850215,72,66,3,1,0,0,0,tired
1797850452,84,83,4,1,0,0,0,tired
1797850692,99,99,4,1,0,0,0,tired
```

- **Why only 1 min 41 s early?** The brain's "normal" is the last 24 hours, and on
  this day that included our own CPU and memory tests. They made the normal spread
  28 points, so the brain called every change smaller than 28 points "noise" and kept
  predicting "steady" (at 12:46: "steady around 32%"). It needed the 10-minute
  average to rise by more than 28 points before it believed in a trend. On a machine
  with a calmer history the spread is smaller and the warning comes earlier.

## What I learned

- **CPU % reacts at once, load does not.** After 2 minutes of full CPU, the load was
  only 86% of the cores, because it is a 1-minute *average* that grows slowly (and
  falls slowly: 79%, 73%, 67% after the test). That is why `LOAD_MAX=100` never
  fired; CPU % is the better signal for "tired".
- **The first line of a test can be half busy** (48%): the 5-second window had just
  started when the `yes` processes began.
- **Two parts can see the same test.** During the memory test, `head` used more than
  `HOG_CPU` (50%) for over 5 seconds, and it is not in `known-processes.txt`, so the
  guard dog reported it. Scared is more urgent than tired, so Miro hid first and was
  tired only after the 2 scared minutes. We kept it that way: putting `head` on the
  known list would let a miner hide by calling itself `head`.
- **The brain learns from everything,** including our tests: they made "normal" very
  noisy, so it was slow to warn (part 5).
- **Memory is measured as "available":** Linux had 707 MB of cache at the start, but
  memory still read 4%, because cache can be given back at once.
