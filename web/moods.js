// The seven moods, most urgent first. Miro shows the first one whose rule is true.
//
// To add a mood, add one entry:
//   name, face, says   what the page writes
//   color, sound       the page colour and two notes (in Hz)
//   pose               which drawing to use (the class names in index.html)
//   when(s)            the rule: s is the object made by loadState() in data.js
//   why(s)             the reason, from real data

const MOODS = [
  {
    name: "scared", pose: "scared", color: "#6b3fa0", sound: [900, 1300],
    face: "=(O.O#)=!",
    says: "Someone is touching my computer. I am behind the armchair.",
    when: s => minutesSince(lastAlert(s, "guard"), s) < s.config.SCARED_MIN,
    why: s => lastAlert(s, "guard").message,
  },
  {
    name: "feverish", pose: "feverish", color: "#b3261e", sound: [400, 300],
    face: "=(>.<#)=",
    says: "I am burning up. Cancel my appointments.",
    when: s => s.now.feeling === "feverish",
    why: s => lastAlert(s, "senses").message,
  },
  {
    name: "hungry", pose: "hungry", color: "#b4480f", sound: [500, 800],
    face: "=(o.o#)=~",
    says: "You filled the disk and left my bowl empty. Delete something.",
    when: s => s.now.feeling === "hungry",
    why: s => lastAlert(s, "senses").message,
  },
  {
    name: "tired", pose: "tired", color: "#8a5a00", sound: [350, 250],
    face: "=(-.-#)=z",
    says: "All this work, and none of it is for me.",
    when: s => s.now.feeling === "tired",
    why: s => lastAlert(s, "senses").message,
  },
  {
    name: "worried", pose: "worried", color: "#1f5f99", sound: [450, 550],
    face: "=(._.#)=?",
    says: "My whiskers say trouble is coming.",
    when: s => s.predictions.some(p => p.trouble === 1),
    why: s => {
      const p = s.predictions.find(p => p.trouble === 1);
      return `${p.metric} ${p.reason}, so I expect ${p.forecast}%`;
    },
  },
  {
    name: "sleeping", pose: "sleeping", color: "#5a6472", sound: [250, 200],
    face: "=(u.u#)=",
    says: "Do not move the mouse.",
    when: s => isQuiet(s),
    why: s => `CPU at or below ${s.config.SLEEP_CPU}% for ${s.config.SLEEP_MIN} minutes`,
  },
  {
    name: "happy", pose: "happy", color: "#2f7a4d", sound: [600, 900],
    face: "=(^.^#)=",
    says: "Everything is in order. You may pet me.",
    when: () => true,                       // the default
    why: () => "every number is below its limit",
  },
];

function pickMood(s) {
  return MOODS.find(mood => mood.when(s));
}

// The newest alert of one part. The empty one keeps the rules simple.
function lastAlert(s, part) {
  return s.alerts.filter(a => a.part === part).pop() || { epoch: 0, message: "" };
}

function minutesSince(alert, s) {
  return (s.now.epoch - alert.epoch) / 60;
}

// Quiet: we have (almost) every line of the last minutes, and the CPU was low in all.
function isQuiet(s) {
  const { SLEEP_MIN, SLEEP_CPU, INTERVAL } = s.config;
  const lines = s.rows.filter(r => r.epoch > s.now.epoch - SLEEP_MIN * 60);
  const expected = (SLEEP_MIN * 60) / INTERVAL;
  return lines.length > expected * 0.8 && lines.every(r => r.cpu <= SLEEP_CPU);
}
