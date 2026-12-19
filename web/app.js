// The live page: every few seconds, load the data, pick the mood, draw everything.

const $ = id => document.getElementById(id);
const REFRESH_SECONDS = 3;
const STALE_SECONDS = 60;       // no new line for this long: the senses have stopped

let currentMood = null;
let soundOn = false;

// Open index.html?mood=scared to look at one mood without causing it.
const previewName = new URLSearchParams(location.search).get("mood");

// One row per number: label, column in the log, limit in miro.conf, unit, full scale.
const METERS = [
  ["CPU",         "cpu",     "CPU_MAX",    "%",     100],
  ["Load",        "load",    "LOAD_MAX",   "%",     200],
  ["Memory",      "mem",     "MEM_MAX",    "%",     100],
  ["Disk",        "disk",    "DISK_MAX",   "%",     100],
  ["Temperature", "temp",    "TEMP_MAX",   " °C",   110],
  ["Zombies",     "zombies", "ZOMBIE_MAX", "",      10],
  ["Network",     "net",     "BUSY_NET",   " KB/s", 2000],
];

function showPose(pose) {
  for (const part of document.querySelectorAll(".only")) {
    part.style.display = part.classList.contains(pose) ? "" : "none";
  }
  $("house").dataset.pose = pose;
}

function showMood(mood, why) {
  $("face").textContent = mood.face;
  $("mood").textContent = mood.name;
  $("says").textContent = mood.says;
  $("why").textContent = why;
  document.body.style.setProperty("--mood", mood.color);
  document.title = `${mood.face} Miro is ${mood.name}`;
  showPose(mood.pose);

  if (currentMood && currentMood !== mood.name) meow(mood.sound);
  currentMood = mood.name;
}

function showMeters(s) {
  $("meters").replaceChildren(...METERS.map(([label, column, limitName, unit, scale]) => {
    const value = s.now[column];
    const limit = s.config[limitName];
    const noSensor = column === "temp" && value === 0;

    const row = element("div", "", value > limit ? "meter over" : "meter");
    const bar = element("span", "", "bar");
    bar.style.setProperty("--value", Math.min(100, 100 * value / scale) + "%");
    bar.style.setProperty("--limit", 100 * limit / scale + "%");
    bar.title = `limit ${limit}${unit}`;
    row.append(element("span", label), bar, element("span", noSensor ? "no sensor" : value + unit, "value"));
    return row;
  }));
}

function showPredictions(s) {
  $("ahead").textContent = s.config.AHEAD_MIN;
  $("predictions").replaceChildren(...s.predictions.map(p => {
    const row = element("tr", "", p.trouble === 1 ? "over" : "");
    const forecast = p.forecast === "" ? "?" : `${p.forecast}%`;
    row.append(element("th", p.metric), element("td", forecast, "value"), element("td", p.reason));
    return row;
  }));
  $("memory").textContent = s.memory;
}

function showAlerts(s) {
  const lastFive = s.alerts.slice(-5).reverse();
  $("alerts").replaceChildren(...lastFive.map(a => {
    const item = element("li", "");
    item.title = a.message;                  // the whole text, if the note is too small
    item.append(element("b", `${clock(a.epoch)} • ${a.part}`), element("span", a.message));
    return item;
  }));
  if (lastFive.length === 0) $("alerts").append(element("li", "Nothing yet. He is almost disappointed."));
}

// The light outside follows the time of day.
function showTimeOfDay() {
  const hour = new Date().getHours();
  $("house").dataset.time = hour < 6 || hour >= 20 ? "night" : hour >= 9 && hour < 16 ? "day" : "dusk";
}

// A meow is one note that slides into another while it fades out.
function meow([from, to]) {
  if (!soundOn) return;
  const audio = new AudioContext();
  const note = audio.createOscillator();
  const volume = audio.createGain();
  note.type = "triangle";
  note.frequency.setValueAtTime(from, audio.currentTime);
  note.frequency.linearRampToValueAtTime(to, audio.currentTime + 0.4);
  volume.gain.setValueAtTime(0.2, audio.currentTime);
  volume.gain.linearRampToValueAtTime(0, audio.currentTime + 0.5);
  note.connect(volume).connect(audio.destination);
  note.start();
  note.stop(audio.currentTime + 0.5);
}

$("sound").addEventListener("click", () => {
  soundOn = !soundOn;
  $("sound").textContent = soundOn ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", soundOn);
  meow([600, 900]);
});

async function refresh() {
  try {
    showTimeOfDay();
    const s = await loadState();
    if (!s.now) return;                       // the first line is not written yet

    const age = Math.round(Date.now() / 1000 - s.now.epoch);
    const stale = age > STALE_SECONDS;
    $("updated").textContent = stale ? `no news for ${age} seconds: is the collector running?` : "";
    document.body.classList.toggle("stale", stale);

    const preview = MOODS.find(mood => mood.name === previewName);
    if (preview) showMood(preview, "this is a preview, not a real mood");
    else showMood(pickMood(s), pickMood(s).why(s));

    drawHouse(s, currentMood === "scared");
    showMeters(s);
    showPredictions(s);
    showAlerts(s);
  } catch (error) {
    $("updated").textContent = "cannot reach the web server";
    document.body.classList.add("stale");
    console.error(error);
  }
}

showPose("sleeping");
// On a small screen the street is wider than the window: start in front of Miro.
$("street").scrollLeft = ($("house").offsetWidth - $("street").offsetWidth) / 2;
refresh();
setInterval(refresh, REFRESH_SECONDS * 1000);
