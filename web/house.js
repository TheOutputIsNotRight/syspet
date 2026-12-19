// Turns the numbers into things in the house. Each function moves one object.
// Positions are pixels of the original painting (see index.html).

// A door plate with a name and a value. It turns red when a limit is crossed.
function setPlate(id, name, value, over) {
  const plate = document.getElementById(id);
  plate.replaceChildren(element("span", name), element("b", value));
  plate.classList.toggle("over", over);
}

function setVisible(id, visible) {
  document.getElementById(id).style.display = visible ? "" : "none";
}

// Kitchen. The dial goes from 150 degrees (0%) to 390 degrees (100%).
function drawKitchen({ cpu, temp }, config) {
  document.getElementById("needle").setAttribute("transform", `rotate(${150 + 2.4 * cpu} 401 673)`);
  document.getElementById("dial").textContent = cpu + "%";
  setPlate("cpu", "CPU", cpu + "%", cpu > config.CPU_MAX);
  setVisible("fire", cpu > config.CPU_MAX);

  const height = 136 * Math.min(temp, 100) / 100;     // the tube ends at y = 768
  const mercury = document.getElementById("mercury");
  mercury.setAttribute("y", 768 - height);
  mercury.setAttribute("height", height);
  document.getElementById("temp").innerHTML = temp === 0
    ? '<tspan x="620" y="690">no</tspan><tspan x="620" y="714">sensor</tspan>'
    : `<tspan x="620" y="690">${temp} °C</tspan>`;
}

// Library. Four shelves of 25% each, filled from the bottom one up.
function drawLibrary({ mem }, config) {
  document.querySelectorAll(".shelf").forEach((shelf, i) => {
    const full = Math.min(1, Math.max(0, (mem - 25 * i) / 25));
    shelf.setAttribute("width", 158 * full);
  });
  setPlate("mem", "MEMORY", mem + "%", mem > config.MEM_MAX);
}

// Pantry. The jar is empty at y = 1318 and full at y = 1100.
function drawPantry({ disk }, config) {
  const levelOf = percent => 1318 - 218 * percent / 100;
  document.getElementById("biscuit-level").setAttribute("transform", `translate(0 ${levelOf(disk)})`);
  document.getElementById("jar-limit").setAttribute("transform", `translate(0 ${levelOf(config.DISK_MAX)})`);
  setVisible("overflow", disk > config.DISK_MAX);
  setPlate("disk", "DISK", disk + "%", disk > config.DISK_MAX);
}

// Hallway. More traffic means more envelopes in the tubes, up to six.
function drawHallway({ net, zombies }, config) {
  const wanted = net === 0 ? 0 : Math.min(6, 1 + Math.floor(net / 100));
  const post = document.getElementById("post");
  if (post.childElementCount !== wanted) {
    let envelopes = "";
    for (let i = 0; i < wanted; i++) {
      envelopes += `<g><use href="#envelope"/>
        <animateMotion dur="4s" begin="${-4 * i / wanted}s" repeatCount="indefinite">
          <mpath href="#tube-${i % 2 + 1}"/></animateMotion></g>`;
    }
    post.innerHTML = envelopes;
  }
  setPlate("net", "NETWORK", net + " KB/s", false);
  document.getElementById("post-call").hidden = net <= config.BUSY_NET;   // his habit

  const fleas = document.getElementById("fleas");
  fleas.textContent = zombies;
  fleas.classList.toggle("over", zombies > config.ZOMBIE_MAX);
}

// Attic. Ten stars for the last hour of CPU, then dots to the predicted value.
function drawAttic(s) {
  const y = cpu => 452 - 0.9 * cpu;
  const size = Math.ceil(s.rows.length / 10);
  const points = [];
  for (let i = 0; i < s.rows.length; i += size) {
    const part = s.rows.slice(i, i + size);
    const average = part.reduce((sum, r) => sum + r.cpu, 0) / part.length;
    points.push([972 + 20 * points.length, y(average)]);
  }
  const prediction = s.predictions.find(p => p.metric === "CPU");
  const known = prediction && prediction.forecast !== "";
  const [lastX, lastY] = points[points.length - 1];

  document.getElementById("past").setAttribute("d", "M" + points.join("L"));
  document.getElementById("future").setAttribute("d",
    known ? `M${lastX} ${lastY}L${lastX + 50} ${y(prediction.forecast)}` : "");
  if (known) points.push([lastX + 50, y(prediction.forecast)]);
  document.getElementById("stars").innerHTML = points.map(([px, py]) =>
    `<path transform="translate(${px} ${py})" d="M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z"/>`).join("");

  const trouble = s.predictions.find(p => p.trouble === 1);
  const shown = trouble || prediction;
  setPlate("next", `In ${s.config.AHEAD_MIN} min`,
    shown && shown.forecast !== "" ? `${shown.metric} ${shown.forecast}%` : "learning", Boolean(trouble));
}

// Porch. Roy guards the door; the storm itself belongs to the scared pose.
function drawPorch(scared) {
  setPlate("guard", "ROY", scared ? "On alert!" : "All quiet", scared);
}

function drawHouse(s, scared) {
  drawKitchen(s.now, s.config);
  drawLibrary(s.now, s.config);
  drawPantry(s.now, s.config);
  drawHallway(s.now, s.config);
  drawAttic(s);
  drawPorch(scared);
}
