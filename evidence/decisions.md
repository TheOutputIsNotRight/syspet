# Decision log

For each component: the options, what we chose, and why.

## History format (senses)
- **Options:** CSV, JSON Lines, pipe-separated, InfluxDB
- **Chose:** CSV with a header, one line every 5 seconds; alerts as `epoch|part|message`.
- **Why:** awk, bash and JavaScript all read CSV without a library, and the header lets
  every part find a column by name. Values are whole numbers because bash only compares
  integers. Alerts use `|` because their messages contain commas.

## How the parts share data (skeleton)
- **Options:** files in a shared Docker volume, a small HTTP API, a database
- **Chose:** files in one volume, `/data`.
- **Why:** each part stays a simple loop with no server to write, and one part can crash
  without stopping the others. Writing to `.tmp` and then `mv` means nobody reads half a file.

## Prediction method (brain)
- **Options:** moving average, trend, both
- **Chose:** both. A change between the last two 10-minute windows bigger than the
  normal spread is a trend and is continued 30 minutes; anything smaller is noise, so
  the recent average is kept.
- **Why it fits our data:** our machine is idle with short spikes. On that history the
  backtest error was 1.5 points, the same as "nothing changes", so a trend would only
  add noise. But only the trend can warn early: in the slow ramp test it warned at
  66% CPU, 1 min 41 s before the 70% limit.

## Extra metric (senses)
- **Options:** zombies, open files, logged-in users, USB devices
- **Chose:** zombie processes ("fleas"), which make Miro feverish.
- **Why:** a real OS concept (a child its parent never `wait()`ed for), one `ps` command,
  and easy to cause in a demo. WSL has no temperature sensor, so it is what makes
  "feverish" possible on our machines.

## Thresholds
- **Options:** default values from the internet, or our own measurements
- **Chose:** our own measurements. Final limits: CPU 70%, load 100% of the cores,
  memory 80%, disk 85%, temperature 80 °C, 3 zombies, sleep below 3% CPU for 5 minutes,
  an unknown process above 50% CPU (details in `DESIGN.md` section B).
- **Why:** each limit sits far above our idle value and is reached within seconds by
  the matching stress test, so Miro reacts to real load and stays calm otherwise.

## Guard dog
- **Options:** report only, or also block or kill what it finds
- **Chose:** all four checks from the brief, reporting only; every container non-root
  and read-only.
- **Why:** killing processes needs root powers and could hit something important. Each
  check compares with a saved safe state, so restarts cause no false alarms.

## Web server
- **Options:** nginx, Python `http.server`, Node
- **Chose:** nginx, the unprivileged image.
- **Why:** the page is only files, which nginx serves with no code of ours, and the
  image runs as a normal user on port 8080.

## The look
- **Options:** a plain dashboard, real photos with gauges, an illustrated house
- **Chose:** the illustrated house, each room one part of the computer.
- **Why:** it makes every number a visible object and is easy to explain. We tried the
  photo version and went back (tags `realistic-ui` and `house-ui`).
