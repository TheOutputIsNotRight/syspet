# Stress diary: (your name)

Copy this file to `your-name.md` and fill it in **on your own computer**.

- **Machine:** (`hostnamectl` or `uname -a`)
- **Idle values before starting:** CPU  %, memory  %, disk  %

Screenshots must show Miro's mood and your `username@hostname` prompt.
To print the matching history lines:

```bash
docker compose exec collector tail -n 30 /data/history.csv
```

## 1. CPU

One `yes` fills only one core. On a machine with many cores, start one per core.

```bash
date; for i in $(seq "$(nproc)"); do yes > /dev/null & done
sleep 120
kill $(jobs -p); date
```

- **Start / end time:**
- **Mood before -> during -> after:**
- **Screenshot:**
- **History lines:**

## 2. Disk

1 GB is invisible on a large disk, so give Miro a small food bowl first:

```bash
sudo bash collector/make-bowl.sh
MIRO_BOWL=/mnt/bowl docker compose up -d
date; fallocate -l 1G /mnt/bowl/big.tmp
sleep 60
rm /mnt/bowl/big.tmp; date
```

- **Start / end time:**
- **Mood before -> during -> after:**
- **Screenshot:**
- **History lines:**

## 3. Memory

Open many programs. On WSL they must run inside Linux, not Windows. This one
holds memory for a minute (change `10G` to suit your machine):

```bash
date; head -c 10G /dev/zero | tail | sleep 60; date
```

- **Start / end time:**
- **Mood before -> during -> after:**
- **Screenshot:**
- **History lines:**

## What I learned
