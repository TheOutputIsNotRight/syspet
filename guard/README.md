# The guard dog (Youssef)

Watches our own machine for suspicious events. Any event makes Miro scared for
`SCARED_MIN` minutes. It only reads and reports; it never blocks or kills.

| File | What it does |
|---|---|
| `guard.sh` | the four checks, one function each |
| `known-processes.txt` | programs that may use a lot of CPU |
| `known-ports.txt` | ports that are ours, such as the web page |
| `hardening.yml` | safety rules applied to every container |

## The checks

| Check | How | Try it |
|---|---|---|
| Failed logins | counts failures in `/var/log/auth.log` | `su someuser` with a wrong password, as a normal user |
| New listening ports | compares `ss -tln` with the last patrol | `python3 -m http.server 9999` |
| Unknown busy processes | `ps`, above `HOG_CPU`, not in the known list | `cp $(which yes) /tmp/cryptominer; /tmp/cryptominer > /dev/null` |
| Changed files | `sha256sum --check` on five files in `/etc` | `echo "# test" \| sudo tee -a /etc/hosts`, then remove the line |

`yes` is in the known list on purpose: our CPU stress test uses it, and it should
make Miro tired, not scared.

WSL has no `auth.log` until you run `sudo apt install rsyslog` and start it with
`sudo rsyslogd`.

## Questions to expect

- **What is a hash, and why use one?** A fingerprint of the file. Change one
  letter and it is completely different, so we need not keep a copy of the file.
- **How do you find only the new ports?** `comm -13 old new` prints the lines that
  exist only in the second file. Both must be sorted.
- **Why does the guard dog need `pid: host` and `network_mode: host`?** A container
  normally sees only its own processes and ports. These show it the host's.
- **Is that safe?** It can see more, so we remove the power to act: normal user,
  no capabilities, read-only files, and host folders mounted `:ro`.
- **How can a normal user read `auth.log`?** On Debian and Ubuntu the group `adm`
  (number 4) may read it. Compose adds only that group.
- **What does it miss?** The CPU from `ps` is an average over the life of the
  process, so an old process that turns busy is noticed late. A port that opens
  and closes between two patrols is not seen at all.
- **What else can it miss?** `reported` remembers process numbers. If a new unknown
  process later gets the same number, it is not reported again.

## Live changes to practise

- **Watch another file:** add it to `WATCHED`, then delete the old fingerprints
  with `docker compose exec guard rm /data/guard/hashes.txt` and rebuild.
- **Trust a program or a port:** add it to `known-processes.txt` or
  `known-ports.txt` and rebuild.
- **Alert when a new user runs programs:** copy `list_ports` and `check_ports` as
  `list_users` and `check_users`, with their own file instead of `$PORTS`. The list is
  `ps -eo uid= | sort -u`. Call `check_users` in the loop, and save the first list
  before it. Try it with `sudo -u nobody sleep 30`.
