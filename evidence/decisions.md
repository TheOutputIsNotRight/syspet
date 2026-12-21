# Decision log

For each component: the options, what we chose, and why.

> **Draft.** This was written from the code (with Claude Code, see
> [ai-use-log.md](ai-use-log.md)). The brief wants it **in your own words**: each
> owner should read their section, check they agree, and rewrite it the way they
> would say it in the discussion.

## History format (senses: Zeyad)
- **Options:** CSV, JSON Lines, pipe-separated, InfluxDB
- **We chose:** CSV with a header line, one line every `INTERVAL` seconds.
- **Why:** every tool we use reads it without a library: `awk -F,` in the brain,
  `split(",")` in JavaScript, and a spreadsheet for the stress diary. The header
  lets the brain and the page find a column by its name, so adding a metric at the
  end does not break them. Every value is a whole number, because bash can only
  compare whole numbers. Alerts are separate (`epoch|part|message`) because a
  message is a sentence and may contain commas.

## How the parts share data (face & skeleton: Mariam)
- **Options:** files in a shared Docker volume, a small HTTP API, a database
- **We chose:** files in one named volume, `data`, mounted at `/data` everywhere.
- **Why:** each part stays a simple bash loop that reads and writes files, with no
  server to write or keep running. A part can crash or restart and the others keep
  going. The web server only gets the volume read-only. Files are written to a `.tmp`
  file and renamed with `mv`, which is atomic, so nobody reads half a file.

## Prediction method (brain: Naira)
- **Options:** moving average, trend, both
- **We chose:** both. If the last 10 minutes differ from the 10 before by more than the
  normal spread (the standard deviation of the last 24 hours), continue the trend
  30 minutes ahead. Otherwise expect the recent average to stay.
- **Why it fits our data:** our machines are idle almost all the time, with short
  spikes. On that data a trend would predict nonsense from noise, and a plain
  moving average is just as good as anything: on Zeyad's real history (2,371 lines)
  the backtest gave CPU error 1.5 points, the same as "nothing changes". But a
  moving average can never warn *before* a limit is crossed. In the slow ramp test
  (stress diary, part 5) the trend rule is what makes Miro worried early.
  It warned at 66% CPU, 1 min 41 s before the limit. It would have warned earlier
  without our own stress tests in the last 24 hours: they made the spread 28 points.

## Extra metric (senses: Zeyad)
- **Options:** zombies, open files, logged-in users, USB devices
- **We chose:** zombie processes ("fleas"), which make Miro feverish.
- **Why:** it is a real operating systems idea (a finished child whose parent never
  called `wait()`), it is one `ps` command, and it is easy to cause on purpose for the
  demo. It also fixes a real problem: WSL and virtual machines have no temperature
  sensor, so without it Miro could never be feverish on our machines.

## Web server (face & skeleton: Mariam)
- **Options:** nginx, Python `http.server`, Node
- **We chose:** nginx, the `nginx-unprivileged` image.
- **Why:** the page is only static files plus the data files, which is exactly what
  nginx does, with no code of ours. The unprivileged image runs as a normal user on
  port 8080, which fits the guard dog's "no root" rule. Python and Node would mean
  an extra program to write and to secure.

## Guard dog checks (guard dog: Youssef)
- **Options:** the four from the brief (failed logins, new ports, unknown busy
  processes, changed files), blocking or killing what it finds
- **We chose:** all four, and it only reports.
- **Why:** a monitor that kills processes would need root powers, and could be tricked
  into killing something important. Each check compares the present with a saved
  "safe state" in `/data/guard/`, so a restart does not cause false alarms.
