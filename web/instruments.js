// The instruments: brass gauges, the paper chart of the brain, and Roy.

// One gauge per number: label, column in the log, limit in miro.conf, unit, full scale.
// To add a gauge, add one line.
const GAUGES = [
  ["CPU",         "cpu",     "CPU_MAX",    "%",    100],
  ["Memory",      "mem",     "MEM_MAX",    "%",    100],
  ["Disk",        "disk",    "DISK_MAX",   "%",    100],
  ["Load",        "load",    "LOAD_MAX",   "%",    200],
  ["Temperature", "temp",    "TEMP_MAX",   "°C",   100],
  ["Network",     "net",     "BUSY_NET",   "KB/s", 2000],
  ["Zombies",     "zombies", "ZOMBIE_MAX", "",     10],
];

// The needle turns from -130 degrees (zero) to +130 degrees (full scale).
function angleOf(value, scale) {
  return -130 + 260 * Math.min(value / scale, 1);
}

// The point at a given angle and distance from the centre of a 200 x 200 dial.
function pointAt(angle, radius) {
  const radians = (angle - 90) * Math.PI / 180;
  return `${(100 + radius * Math.cos(radians)).toFixed(1)} ${(100 + radius * Math.sin(radians)).toFixed(1)}`;
}

// The printed face: ten steps, a number at every second one, and the red zone.
function dialFace(label, unit, scale, limit) {
  let marks = "";
  for (let i = 0; i <= 50; i++) {
    const angle = angleOf(i, 50);
    const big = i % 5 === 0;
    marks += `<path d="M${pointAt(angle, 84)}L${pointAt(angle, big ? 73 : 79)}" stroke-width="${big ? 2 : 0.8}"/>`;
    if (i % 10 === 0) {
      const [x, y] = pointAt(angle, 59).split(" ");
      marks += `<text x="${x}" y="${Number(y) + 5}">${scale * i / 50}</text>`;
    }
  }
  const from = angleOf(limit, scale);
  const large = 130 - from > 180 ? 1 : 0;
  return `<path class="zone" d="M${pointAt(from, 81)}A81 81 0 ${large} 1 ${pointAt(130, 81)}"/>
    <g stroke="#2a2320" text-anchor="middle">${marks}</g>
    <text class="label" x="100" y="80" text-anchor="middle">${label}</text>
    <text class="reading" x="100" y="152" text-anchor="middle"></text>
    <text class="unit" x="100" y="170" text-anchor="middle">${unit}</text>
    <g class="needle"><path d="M97 118L99 24H101L103 118Z"/></g>
    <circle cx="100" cy="100" r="9" class="hub"/>`;
}

function drawGauges(s) {
  const board = document.getElementById("gauges");
  // The faces are printed once, and again only if somebody edits miro.conf.
  const print = JSON.stringify(s.config);
  if (board.dataset.print !== print) {
    board.innerHTML = GAUGES.map(([label, , limitName, unit, scale]) =>
      `<div class="gauge"><svg viewBox="0 0 200 200">${dialFace(label, unit, scale, s.config[limitName])}</svg></div>`).join("");
    board.dataset.print = print;
  }
  GAUGES.forEach(([label, column, limitName, unit, scale], i) => {
    const value = s.now[column];
    const noSensor = column === "temp" && value === 0;
    const gauge = board.children[i];
    gauge.classList.toggle("over", value > s.config[limitName]);
    gauge.title = `${label}: ${noSensor ? "no sensor" : value + " " + unit} (limit ${s.config[limitName]} ${unit})`;
    gauge.querySelector(".needle").style.transform = `rotate(${angleOf(value, scale)}deg)`;
    gauge.querySelector(".reading").textContent = noSensor ? "–" : value;
    gauge.querySelector(".unit").textContent = noSensor ? "no sensor" : unit;
  });
}

// The paper chart: ink for the last hour, a dashed line for the prediction.
// 60 minutes of history use x = 45 to 600; the next 30 minutes end at x = 878.
function drawChart(s) {
  const x = epoch => 600 + (epoch - s.now.epoch) * 555 / 3600;
  const y = percent => 148 - 1.2 * percent;
  let paper = "";
  for (let minute = -60; minute <= 30; minute += 5) {
    const at = x(s.now.epoch + minute * 60);
    paper += `<path d="M${at} 28V148" ${minute % 15 ? "" : 'stroke-width="1.6"'}/>`;
    if (minute % 15 === 0) paper += `<text x="${at}" y="166" text-anchor="middle">${minute === 0 ? "now" : clock(s.now.epoch + minute * 60)}</text>`;
  }
  for (let percent = 0; percent <= 100; percent += 10) {
    paper += `<path d="M45 ${y(percent)}H878" ${percent % 50 ? "" : 'stroke-width="1.6"'}/>`;
    if (percent % 50 === 0) paper += `<text x="38" y="${y(percent) + 4}" text-anchor="end">${percent}</text>`;
  }

  // The average of every half minute: the pen of a real recorder is slow too.
  const halfMinutes = {};
  for (const row of s.rows) {
    const key = Math.floor(row.epoch / 30);
    (halfMinutes[key] = halfMinutes[key] || []).push(row.cpu);
  }
  const ink = Object.entries(halfMinutes).map(([key, values]) => {
    const average = values.reduce((sum, v) => sum + v, 0) / values.length;
    const at = Math.min(600, Math.max(45, x(key * 30 + 15)));
    return `${at.toFixed(1)} ${y(average).toFixed(1)}`;
  });

  const cpu = s.predictions.find(p => p.metric === "CPU");
  const end = x(s.now.epoch + s.config.AHEAD_MIN * 60);
  const future = cpu && cpu.forecast !== ""
    ? `<path class="guess" d="M600 ${y(cpu.recent)}L${end} ${y(cpu.forecast)}"/><circle cx="${end}" cy="${y(cpu.forecast)}" r="4.5"/>` : "";

  document.getElementById("chart").innerHTML = `
    <g class="paper">${paper}</g>
    <path class="limit" d="M45 ${y(s.config.CPU_MAX)}H878"/>
    <path class="ink" d="M${ink.join("L")}"/>${future}
    <text class="title" x="45" y="17">CPU %, and what the brain expects</text>`;
}

function drawRoy(scared) {
  document.getElementById("guard").textContent = scared ? "On alert" : "All quiet";
  document.getElementById("roy").classList.toggle("alert", scared);
}

function drawInstruments(s, scared) {
  drawGauges(s);
  drawChart(s);
  drawRoy(scared);
  document.getElementById("habit").hidden = s.now.net <= s.config.BUSY_NET;   // his habit
}
