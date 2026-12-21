# SysPet: Miro

Miro is a cat who lives on a web page and feels whatever your computer feels.
He is tired when the CPU works hard, hungry when the disk fills up, feverish
when it gets hot, scared when something suspicious happens, worried when trouble
is coming, and asleep when nothing is happening.

## Run it

```bash
docker compose up --build
```

Open <http://localhost:8080>. The hourly report is at <http://localhost:8080/report.html>.

**For the discussion:** [DEMO.md](DEMO.md) has the demo order, the live changes
and what to do if something goes wrong.

### On WSL

Install Docker once: `sudo apt install docker.io docker-compose-v2 rsyslog`.
WSL does not start services by itself, so after each restart run:

```bash
sudo rsyslogd                                  # writes auth.log for the guard dog
sudo sh -c 'dockerd > /var/log/dockerd.log 2>&1 &'
```

Use Docker *inside* Ubuntu, as above. Docker Desktop runs its containers in
its own virtual machine, so Miro would not see Ubuntu's processes and ports.

## The team

| Part | Owner | Folder | Branch | How it works |
|---|---|---|---|---|
| The senses | Zeyad | `collector/` | `senses` | [collector/README.md](collector/README.md) |
| The face & skeleton | Mariam | `web/`, `docker-compose.yml` | `face` | [web/README.md](web/README.md) |
| The brain | Naira | `brain/` | `brain` | [brain/README.md](brain/README.md) |
| The guard dog | Youssef | `guard/` | `guard-dog` | [guard/README.md](guard/README.md) |

### Who drew which face

Every member draws at least one. Fill this in when the final faces are in.

| Mood | Drawn by |
|---|---|
| Happy | |
| Tired | |
| Hungry | |
| Feverish | |
| Scared | |
| Worried | |
| Sleeping | |

## How the parts talk

They never call each other. They share one folder, `/data`:

| File | Written by | Read by |
|---|---|---|
| `history.csv` | senses | brain |
| `recent.csv` (last hour) | senses | face, report |
| `alerts.log` | senses, guard dog, brain | face, report |
| `prediction.csv`, `memory.txt` | brain | face, report |

All the numbers we chose are in [`config/miro.conf`](config/miro.conf).
The reasons are in [`DESIGN.md`](DESIGN.md).
