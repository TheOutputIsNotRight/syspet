// The live page: every few seconds, load the data, pick the mood, draw everything.

const $ = id => document.getElementById(id);
const REFRESH_SECONDS = 3;
const STALE_SECONDS = 60;       // no new line for this long: the senses have stopped

let currentMood = null;
let soundOn = false;

// Open index.html?mood=scared to look at one mood without causing it.
const previewName = new URLSearchParams(location.search).get("mood");

function showPose(pose) {
  for (const part of document.querySelectorAll(".only")) {
    part.style.display = part.classList.contains(pose) ? "" : "none";
  }
  $("stage").dataset.pose = pose;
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

function showPredictions(s) {
  $("predictions").replaceChildren(...s.predictions.map(p => {
    const row = element("tr", "", p.trouble === 1 ? "over" : "");
    const forecast = p.forecast === "" ? "?" : `${p.forecast}% in ${s.config.AHEAD_MIN} min`;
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
    item.append(element("time", clock(a.epoch)), element("b", a.part), element("span", a.message));
    return item;
  }));
  if (lastFive.length === 0) $("alerts").append(element("li", "Nothing yet. He is almost disappointed."));
}

// The light outside follows the time of day.
function showTimeOfDay() {
  const hour = new Date().getHours();
  $("stage").dataset.time = hour < 6 || hour >= 20 ? "night" : hour >= 9 && hour < 16 ? "day" : "dusk";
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

    drawInstruments(s, currentMood === "scared");
    showPredictions(s);
    showAlerts(s);
  } catch (error) {
    $("updated").textContent = "cannot reach the web server";
    document.body.classList.add("stale");
    console.error(error);
  }
}

showPose("happy");
refresh();
setInterval(refresh, REFRESH_SECONDS * 1000);
