# The face and skeleton (Mariam)

The web page, the report, and the `docker-compose.yml` that starts everything.
Plain HTML, CSS and JavaScript, with no libraries.

| File | What it does |
|---|---|
| `index.html` | the live page: Miro's photo and the instrument panel |
| `moods.js` | **the list of moods**: rule, sentence, ASCII face, colour |
| `app.js` | every 3 seconds: load the data, pick the mood, draw |
| `instruments.js` | draws the gauges, the paper chart and Roy's frame |
| `data.js` | reads the files of the other parts; used by both pages |
| `report.html`, `report.js` | the last hour: summary, table, charts, alerts |
| `style.css` | the look, and the animations of each pose |
| `art/` | the photos and the two fonts |
| `nginx.conf`, `Dockerfile` | the web server |

## How a mood is chosen

`MOODS` is ordered from most to least urgent. `pickMood()` returns the first entry
whose `when` rule is true. The last one, happy, is always true.

Each drawing part that belongs to some moods has the class `only` plus their
names, for example `class="only hungry scared"`. `showPose()` hides the others.

To look at a face without causing it, open `http://localhost:8080/?mood=scared`.

## How the instruments work

- **Gauges:** `GAUGES` is a list with one line per number. `angleOf()` turns a value
  into an angle: zero is -130 degrees, full scale is +130. The red zone starts at the
  limit from `config/miro.conf`.
- **Paper chart:** the solid line is the CPU of the last hour, the red line its limit,
  and the dotted line is what the brain expects.
- **Moods:** there are six versions of one photo, each with different eyes. CSS then
  changes the light and the zoom: red for a fever, dark blue for sleep.
- **Materials:** the brass is a `conic-gradient`, the glass a half-transparent white
  gradient, and the wood grain is SVG noise (`feTurbulence`).

## Questions to expect

- **How does the page get live data?** `fetch()` downloads `recent.csv` and the
  other files every 3 seconds. The server only sends files; it runs no code.
- **Why not download `history.csv`?** It grows forever. `recent.csv` is one hour.
- **Why `textContent` and not `innerHTML`?** An alert can contain a process name.
  If someone names a program `<script>`, it must appear as text, not run.
- **Why `127.0.0.1:8080:8080`?** Only this computer can open the page. Without the
  address, anyone on the same Wi-Fi could.
- **What does `depends_on` do?** It sets the start order. The guard starts after the
  web server, so our own port is not reported as new.
- **Why a volume?** Containers lose their files when they are deleted. The `data`
  volume keeps the history, and all services share it.
- **How does the needle move?** JavaScript only sets `rotate(...)`. The CSS
  `transition` does the movement, and it swings a little too far, like a real one.
- **Why is the face of a gauge drawn only once?** Only the needle and the number
  change. Drawing everything every 3 seconds would also stop the animation.

## Live changes to practise

- **Add a gauge:** one line in `GAUGES`, with a column of the log and a limit.
- **Add a mood.** One entry in `moods.js`, placed by urgency. It can borrow a pose:

  ```js
  {
    name: "curious", pose: "hungry", color: "#00695c", sound: [700, 900],
    face: "=(o.O#)=",
    says: "So many packets. Where are they all going?",
    when: s => s.now.net > s.config.BUSY_NET,
    why: s => `the network moves ${s.now.net} KB/s`,
  },
  ```

- **The pet sleeps after midnight.** In the sleeping entry:
  `when: s => isQuiet(s) || new Date().getHours() < 6,`
  and change `why` to match. Put it higher in the list if sleep should win.
- **Change a sentence or a colour:** the same entry.

After a change: `docker compose up -d --build web`, then refresh the page.

## Start again from zero

`docker compose down` keeps the history. `docker compose down -v` deletes it.
