# The face and skeleton (Mariam)

The web page, the report, and the `docker-compose.yml` that starts everything.
Plain HTML, CSS and JavaScript, with no libraries.

| File | What it does |
|---|---|
| `index.html` | the live page: the house, its rooms and the pets |
| `moods.js` | **the list of moods**: rule, sentence, ASCII face, colour |
| `app.js` | every 3 seconds: load the data, pick the mood, draw |
| `house.js` | turns each number into an object in the house |
| `data.js` | reads the files of the other parts; used by both pages |
| `report.html`, `report.js` | the last hour: summary, table, charts, alerts |
| `style.css` | the look, and the animations of each pose |
| `art/` | the pictures, cut into rooms, and the font |
| `nginx.conf`, `Dockerfile` | the web server |

## How a mood is chosen

`MOODS` is ordered from most to least urgent. `pickMood()` returns the first entry
whose `when` rule is true. The last one, happy, is always true.

Each drawing part that belongs to some moods has the class `only` plus their
names, for example `class="only hungry scared"`. `showPose()` hides the others.

To look at a face without causing it, open `http://localhost:8080/?mood=scared`.

## How the house works

| Number | Object | How it moves |
|---|---|---|
| CPU | stove dial | the needle rotates; over the limit, the picture with flames appears |
| Temperature | thermometer | the red bar gets taller |
| Memory | bookshelf | each shelf is 25%, and a clip shows only part of the books |
| Disk | biscuit jar | the biscuits are cut at the level; over the limit, the jar overflows |
| Network | post tubes | more traffic, more envelopes |
| Zombies | flea jar | the number on the label |
| Prediction | attic stars | stars for the last hour, dots for the forecast |
| Security event | Roy and the weather | the storm picture replaces the evening one |

All pictures come from one painting of 2576 x 1449 pixels, so a position in the
code is simply a pixel of the painting. In CSS, `--u` is the size of one such pixel
on the screen, so the text grows and shrinks with the house.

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
- **How does the jar fill up?** `drawPantry` turns the percentage into a height:
  1318 is the bottom of the jar, 1100 the top. A `clipPath` hides what is above it.
- **How can four moods share one picture?** The eyes and mouth are drawn over it in
  SVG. Tired and scared have their own pictures.

## Live changes to practise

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
