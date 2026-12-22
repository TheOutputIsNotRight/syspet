# The discussion: demo and live changes

Keep this file open in the lab. Each part's README explains its code line by line
for explain-a-line: [senses](collector/README.md), [face](web/README.md),
[brain](brain/README.md), [guard dog](guard/README.md).

## Before the TA arrives

On WSL, after every Windows restart:

```bash
sudo rsyslogd                                          # auth.log, for the guard dog
sudo sh -c 'dockerd > /var/log/dockerd.log 2>&1 &'     # Docker
sudo bash collector/make-bowl.sh                       # the 1.2 GB food bowl
```

Have two terminals in `syspet/` and the page open: <http://localhost:8080>.

## 1. Demo (5 minutes)

```bash
MIRO_BOWL=/mnt/bowl docker compose up -d --build
docker compose logs -f collector guard brain           # second terminal: lines and alerts
```

| Mood | Do this | What changes |
|---|---|---|
| Happy | nothing | every number under its limit |
| Tired | `for i in $(seq $(nproc)); do timeout 60 yes > /dev/null & done` | fire in the stove, needle past 70 |
| Hungry | `fallocate -l 1G /mnt/bowl/big.tmp`, then `rm /mnt/bowl/big.tmp` | biscuits overflow the jar |
| Feverish | `for i in 1 2 3 4; do bash -c 'sleep 1 & exec sleep 60' & done` | 4 fleas, thermometer in his mouth |
| Scared | `python3 -m http.server 9999` (Ctrl+C after) | storm, Roy on alert, for 2 minutes |
| Worried | a slow rise in CPU; for a quick look, <http://localhost:8080/?mood=worried> | "In 30 min" plate turns red |
| Sleeping | leave the machine idle for 5 minutes, or `?mood=sleeping` | eyes closed, Zzz |

Then open **Last hour** (the report) and show a few lines of the history:
`docker compose exec collector tail -n 5 /data/history.csv`.

## 2. Live change (10 minutes)

| The TA asks | Change | Then |
|---|---|---|
| Change the log interval | `INTERVAL=2` in `config/miro.conf` | nothing: read on the next loop |
| Change a threshold | e.g. `CPU_MAX=30` in `config/miro.conf` | nothing; set it back to our final 70 after |
| Add a new mood | one entry in `web/moods.js` (see below) | `docker compose up -d --build web` |
| The pet sleeps after midnight | sleeping entry in `web/moods.js`: `when: s => isQuiet(s) \|\| new Date().getHours() < 6,` | rebuild `web` |
| Alert on a new metric | see below | rebuild `collector` |
| Predict another metric | `predict load Load "$LOAD_MAX"` in `brain/brain.sh` | rebuild `brain` |
| A new guard check | a function in `guard/guard.sh` that calls `alert "..."`, called in the loop | rebuild `guard` |

**New mood.** Put it where its urgency belongs in `MOODS`; the first true rule wins.
`pose` must be an existing one (`happy tired scared sleeping hungry feverish
worried`), otherwise `showPose` hides Miro.

```js
{
  name: "curious", pose: "hungry", color: "#00695c", sound: [700, 900],
  face: "=(o.O#)=",
  says: "So many packets. Where are they all going?",
  when: s => s.now.net > s.config.BUSY_NET,
  why: s => `the network moves ${s.now.net} KB/s`,
},
```

**New metric**, for example the number of processes:

1. `collector/senses.sh`: `read_procs() { procs=$(ps -e --no-headers | wc -l); }`
2. `config/miro.conf`: `PROCS_MAX=300`
3. `collector/collector.sh`: add `read_procs` to the measuring line, and
   `check procs "$procs" "$PROCS_MAX" tired "$procs processes (limit $PROCS_MAX)"`
4. `docker compose up -d --build collector`, then lower `PROCS_MAX` under the
   current count to show the alert.

To log it too, add `procs` at the **end** of `HEADER` and `,$procs` at the end of
`line`: everything finds columns by name, so the old lines keep working.

## If something goes wrong

| Problem | Fix |
|---|---|
| "Cannot connect to the Docker daemon" | start `dockerd` (above) |
| page says "no news for N seconds" | `docker compose ps`, then `docker compose up -d` |
| Miro scared at once after a restart | the guard saw a new port; wait 2 minutes |
| start from an empty history | `docker compose down -v && docker compose up -d` |
