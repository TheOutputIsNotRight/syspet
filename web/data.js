// Reads the files the other parts write, and turns them into one object.
// Both pages (index.html and report.html) use it.

async function getText(path) {
  const response = await fetch(path);
  return response.ok ? response.text() : "";   // the file may not exist yet
}

// "a,b\n1,2" becomes [{ a: 1, b: 2 }]. Numbers become real numbers.
function parseCsv(text) {
  const [header, ...lines] = text.trim().split("\n");
  const names = header.split(",");
  return lines.map(line => {
    const row = {};
    line.split(",").forEach((value, i) => {
      row[names[i]] = value === "" || isNaN(value) ? value : Number(value);
    });
    return row;
  });
}

// "1797703200|senses|CPU is at 99%" becomes { epoch, part, message }.
function parseAlerts(text) {
  return text.trim().split("\n").filter(Boolean).map(line => {
    const [epoch, part, ...message] = line.split("|");
    return { epoch: Number(epoch), part, message: message.join("|") };
  });
}

// "CPU_MAX=70   # comment" becomes { CPU_MAX: 70 }.
function parseConfig(text) {
  const config = {};
  for (const [, name, value] of text.matchAll(/^(\w+)=(\d+)/gm)) {
    config[name] = Number(value);
  }
  return config;
}

async function loadState() {
  const [recent, alerts, prediction, memory, config] = await Promise.all([
    getText("data/recent.csv"),
    getText("data/alerts.log"),
    getText("data/prediction.csv"),
    getText("data/memory.txt"),
    getText("config/miro.conf"),
  ]);
  const rows = parseCsv(recent);
  return {
    rows,                                  // the last hour
    now: rows[rows.length - 1],            // the newest line
    alerts: parseAlerts(alerts),
    predictions: parseCsv(prediction),
    memory: memory.trim(),
    config: parseConfig(config),
  };
}

function clock(epoch) {
  return new Date(epoch * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Always use textContent for data: an alert can contain the name of a process,
// and an attacker could choose that name to be HTML.
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
