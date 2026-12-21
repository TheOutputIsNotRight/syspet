# Bug stories

Three real errors we hit while building SysPet. Each error below was reproduced
on 21 December 2026 on the same machine (WSL Ubuntu, `DESKTOP-R6U0D72`) and the
output is copied exactly. They were found while building with Claude Code
(see [ai-use-log.md](ai-use-log.md)).

> **Still to do:** the brief asks for a *screenshot* of each error. Run the
> commands under "Try it" and take a screenshot of the terminal.

## 1. The brain wrote a file called `70`

- **Part / when:** brain, 19 December 2026
- **The error:** the brain printed nothing for a metric, and a new file appeared in
  its folder, named after the limit:

```
$ awk 'BEGIN { forecast = 90; limit = 70; printf "%s,%d\n", "CPU", forecast > limit }'
$ ls -l
-rw-r--r-- 1 root root 7 Dec 21 12:35 70
$ cat 70
CPU,90
```

- **What we thought it was:** the comparison was wrong, or the prediction line was
  being lost when bash read awk's output.
- **What it really was:** in awk, `>` after `print` or `printf` is not "greater than":
  it is output **redirection**, like in bash. `printf ... forecast > limit` means
  "print the forecast into a file named 70". Nothing went to the screen, so the line
  was missing from `prediction.csv`.
- **The fix:** compare first, into a variable, then print the variable
  (`brain/predict.awk`, lines 53-57):

```awk
trouble = (forecast > limit)
printf "%s,...,%d,%s\n", label, ..., trouble, reason
```

- **Try it:** the first command above, in an empty folder.

## 2. The guard dog barked at our own web page

- **Part / when:** guard dog, 19 December 2026
- **The error:** every time we rebuilt the web container, Miro got scared, and the
  board said a "new" port was open:

```
guard-1      | Guard dog on duty, watching 5 files
guard-1      | 1797706521|guard|New listening port: 127.0.0.1:8080
```

- **What we thought it was:** something else on the machine had started a server.
- **What it really was:** port 8080 is ours. The guard dog remembers the ports that
  were open at its first start as the "safe state". When `docker compose up --build web`
  recreated the web container, port 8080 closed and opened again, and the guard saw a
  port that was not in its last list.
- **The fix:** two things. `guard/known-ports.txt` lists our own port, and
  `list_ports` removes those lines with `grep -vxF -f known-ports.txt`
  (`guard/guard.sh`, line 40). And in `docker-compose.yml` the guard
  `depends_on: [web]`, so it starts after the page.
- **Try it:** remove the line from `known-ports.txt`, then
  `docker compose up -d --build guard && docker compose up -d --force-recreate web`.

## 3. Docker and the system log would not start on WSL

- **Part / when:** skeleton, setting up the machine, 19 December 2026
- **The error:**

```
$ systemctl start docker
System has not been booted with systemd as init system (PID 1). Can't operate.
Failed to connect to bus: Host is down
$ service rsyslog start
rsyslog: unrecognized service
$ ps -p 1 -o comm=
init(Ubuntu)
```

- **What we thought it was:** the packages had not installed correctly.
- **What it really was:** on a normal Ubuntu, process 1 is **systemd**, and it starts
  services like Docker and rsyslog. On this WSL, process 1 is WSL's own small `init`,
  so there is no service manager at all. Without rsyslog, nothing writes
  `/var/log/auth.log`, so the guard dog's failed-login check had nothing to read.
- **The fix:** start both programs directly after each restart (now in `README.md`):

```bash
sudo rsyslogd
sudo sh -c 'dockerd > /var/log/dockerd.log 2>&1 &'
```

  (Turning on systemd in `/etc/wsl.conf` would also work.)
- **Try it:** the three commands above, on WSL without systemd.
