// The report: the last hour as a summary, a table, three charts and the alerts.

const $ = id => document.getElementById(id);

const METRICS = [
  ["CPU",         "cpu",     "CPU_MAX",    "%"],
  ["Load",        "load",    "LOAD_MAX",   "%"],
  ["Memory",      "mem",     "MEM_MAX",    "%"],
  ["Disk",        "disk",    "DISK_MAX",   "%"],
  ["Temperature", "temp",    "TEMP_MAX",   " °C"],
  ["Zombies",     "zombies", "ZOMBIE_MAX", ""],
  ["Network",     "net",     "BUSY_NET",   " KB/s"],
];

function showSummary(s, alerts) {
  const unwell = s.rows.filter(r => r.feeling !== "ok").length;
  const share = Math.round(100 * unwell / s.rows.length);
  $("headline").textContent = unwell === 0
    ? "Miro had a comfortable hour."
    : `Miro felt unwell for ${share < 1 ? "less than 1" : share}% of this hour.`;
  $("period").textContent = `${clock(s.rows[0].epoch)} to ${clock(s.now.epoch)}, `
    + `${s.rows.length} measurements, ${alerts.length} alerts`;
}

// One coloured slice per measurement, and a key that says how long each lasted.
function showStrip(s) {
  const colorOf = feeling => MOODS.find(m => m.name === feeling)?.color || "#cfe3d4";
  const seconds = {};
  for (const row of s.rows) {
    const slice = document.createElement("span");
    slice.style.background = colorOf(row.feeling);
    $("strip").append(slice);
    seconds[row.feeling] = (seconds[row.feeling] || 0) + s.config.INTERVAL;
  }
  for (const feeling in seconds) {
    const minutes = seconds[feeling] / 60;
    const item = element("span", "");
    const square = document.createElement("i");
    square.style.background = colorOf(feeling);
    item.append(square, `${feeling}: ${minutes < 1 ? "under 1" : Math.round(minutes)} min`);
    $("key").append(item);
  }
}

function showNumbers(s) {
  for (const [label, column, limitName, unit] of METRICS) {
    const values = s.rows.map(r => r[column]);
    const average = values.reduce((sum, v) => sum + v, 0) / values.length;
    const highest = Math.max(...values);
    const limit = s.config[limitName];
    const noSensor = column === "temp" && highest === 0;
    const row = element("tr", "");
    row.append(element("th", label));
    for (const value of [Math.min(...values), Math.round(average), highest, limit]) {
      row.append(element("td", noSensor ? "no sensor" : value + unit, "value"));
    }
    if (highest > limit) row.children[3].classList.add("over");
    $("numbers").append(row);
  }
}

// A line chart from 0 to 100%, drawn as SVG without any library.
// x() and y() turn a time and a value into a position on the drawing.
function lineChart(title, column, limit, rows) {
  const width = 900, height = 170, left = 44, right = 890, top = 12, bottom = 142;
  const start = rows[0].epoch, end = rows[rows.length - 1].epoch;
  const x = epoch => left + (right - left) * (epoch - start) / (end - start || 1);
  const y = value => bottom - (bottom - top) * value / 100;

  // M = move without drawing (first point, or after a pause in the log), L = line.
  const path = rows.map((r, i) => {
    const gap = i === 0 || r.epoch - rows[i - 1].epoch > 60;
    return `${gap ? "M" : "L"}${x(r.epoch).toFixed(1)} ${y(r[column]).toFixed(1)}`;
  }).join("");

  const grid = [0, 50, 100].map(v =>
    `<line x1="${left}" x2="${right}" y1="${y(v)}" y2="${y(v)}" stroke="#e4dfd9"/>
     <text x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join("");

  const times = [0, 0.25, 0.5, 0.75, 1].map(part => {
    const epoch = start + part * (end - start);
    const anchor = part === 0 ? "start" : part === 1 ? "end" : "middle";
    return `<text x="${x(epoch)}" y="${height - 8}" text-anchor="${anchor}">${clock(epoch)}</text>`;
  }).join("");

  const box = element("div", "", "chart");
  box.append(element("h3", title));
  box.insertAdjacentHTML("beforeend", `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${title} over the last hour">
      ${grid}${times}
      <line x1="${left}" x2="${right}" y1="${y(limit)}" y2="${y(limit)}" stroke="#b3261e" stroke-dasharray="6 5"/>
      <text x="${left + 6}" y="${y(limit) - 5}">limit ${limit}%</text>
      <path d="${path}" fill="none" stroke="#2a6f97" stroke-width="2" stroke-linejoin="round"/>
      <line class="cursor" y1="${top}" y2="${bottom}" stroke="#241d1c" visibility="hidden"/>
    </svg>`);
  addTooltip(box, column, rows, x, width);
  return box;
}

// Move the mouse over a chart to read the exact value at that time.
function addTooltip(box, column, rows, x, width) {
  const svg = box.querySelector("svg"), cursor = box.querySelector(".cursor");
  const tip = element("div", "", "tip");
  tip.hidden = true;
  box.append(tip);
  svg.addEventListener("pointermove", event => {
    const mouse = (event.clientX - svg.getBoundingClientRect().left) / svg.clientWidth * width;
    const nearest = rows.reduce((best, r) =>
      Math.abs(x(r.epoch) - mouse) < Math.abs(x(best.epoch) - mouse) ? r : best);
    const position = x(nearest.epoch);
    cursor.setAttribute("x1", position);
    cursor.setAttribute("x2", position);
    cursor.setAttribute("visibility", "visible");
    tip.textContent = `${clock(nearest.epoch)}  ${nearest[column]}%`;
    tip.style.left = Math.min(93, Math.max(7, 100 * position / width)) + "%";
    tip.hidden = false;
  });
  svg.addEventListener("pointerleave", () => {
    tip.hidden = true;
    cursor.setAttribute("visibility", "hidden");
  });
}

async function buildReport() {
  const s = await loadState();
  if (!s.now) {
    $("headline").textContent = "The diary is still empty. Come back in a minute.";
    return;
  }
  const alerts = s.alerts.filter(a => a.epoch >= s.rows[0].epoch);

  showSummary(s, alerts);
  showStrip(s);
  showNumbers(s);
  $("charts").append(
    lineChart("CPU", "cpu", s.config.CPU_MAX, s.rows),
    lineChart("Memory", "mem", s.config.MEM_MAX, s.rows),
    lineChart("Disk", "disk", s.config.DISK_MAX, s.rows),
  );
  for (const p of s.predictions) {
    const row = element("tr", "");
    row.append(element("th", p.metric), element("th", p.forecast === "" ? "?" : p.forecast + "%"), element("th", p.reason));
    $("predictions").append(row);
  }
  for (const a of alerts.reverse()) {
    const row = element("tr", "");
    row.append(element("th", clock(a.epoch)), element("th", a.part), element("th", a.message));
    $("alerts").append(row);
  }
  if (alerts.length === 0) $("alerts").append(element("caption", "None. Miro is almost disappointed."));
}

buildReport();
