// Hero indices are independent of court side and of the chosen venue.
const roster = [
  [
    "Sora",
    "Vent",
    "Faucon",
    "Dévie le ballon après le filet.",
    "#45ffeb",
    100,
    80,
    78,
    "Typhon",
  ],
  [
    "Ren",
    "Feu",
    "Renard",
    "Accélère le smash et accentue sa descente.",
    "#ff7135",
    86,
    100,
    72,
    "Brasier",
  ],
  [
    "Daichi",
    "Terre",
    "Ours",
    "Renforce la prochaine défense et le contre.",
    "#ffca54",
    74,
    90,
    100,
    "Rempart",
  ],
  [
    "Raiden",
    "Foudre",
    "Loup",
    "Se téléporte à la réception de la riposte.",
    "#c499ff",
    108,
    87,
    68,
    "Éclair",
  ],
  [
    "Mio",
    "Eau",
    "Dragon marin",
    "Courbe le tir et prépare la contre-attaque.",
    "#5dcaff",
    92,
    76,
    96,
    "Tsunami",
  ],
  [
    "Yuki",
    "Glace",
    "Léopard des neiges",
    "Freine le déplacement adverse sur le retour.",
    "#c9f8ff",
    89,
    84,
    86,
    "Blizzard",
  ],
].map(
  ([
    name,
    element,
    spirit,
    description,
    color,
    speed,
    power,
    defense,
    ultimate,
  ]) => ({
    name,
    element,
    spirit,
    description,
    color,
    speed,
    power,
    defense,
    ultimate,
  }),
);
const venues = [
  "Sakura Coast",
  "Crimson Shrine",
  "Storm Peak",
  "Ancient Valley",
  "Moonlight Beach",
  "Frozen Temple",
];
const levels = ["Rookie", "Challenger", "Elite", "Legend"];
const matchConfig = { picks: [0, 1], venue: 0, level: 1 };
const hero = (p) => roster[p.id];
const opponent = (p) => team[1 - p.i];
function gainFlow(p, value) {
  if (!value || p.flowTime > 0) return;
  p.flow += value;
  if (p.flow >= 100) {
    p.flow = 0;
    p.flowTime = 7;
    p.charge = 1;
    burst(p.x, floor - p.h - 110, colors[p.i]);
    announce(hero(p).name.toUpperCase() + " · FLOW", colors[p.i]);
  }
}
function useElement(p) {
  const i = p.i,
    id = p.id;
  if (
    p.charge < 1 ||
    ball.last !== i ||
    ball.magic ||
    ball.y >= ground ||
    ball.vx * facing(p) <= 0
  )
    return;
  const max = p.flowTime > 0 || impact?.perfect;
  p.charge = 0;
  ball.magic = true;
  ball.ultimate = max;
  if (!i) stats.wind++;
  cinematic(max ? "ultimate" : id === 1 ? "fire" : "wind");
  ensemble?.effect(id === 1 ? "fire" : "wind");
  if (id === 0 || id === 4) {
    const remaining =
      (Math.sqrt(ball.vy ** 2 + 2 * gravity * (ground - ball.y)) - ball.vy) /
      gravity;
    const landing = ball.x + ball.vx * remaining;
    const duration = Math.max(
      0.2,
      remaining - Math.max(0, (640 - ball.x) / ball.vx),
    );
    const goal = landing < (i ? 320 : 960) ? (i ? 526 : 1190) : i ? 90 : 750;
    const cap = (id === 4 ? 810 : 1250) * (max ? 1.35 : 1);
    ball.gust = clamp((2 * (goal - landing)) / duration ** 2, -cap, cap);
    if (id === 4) {
      p.boost = true;
      p.shield = max ? 1 : 0.5;
    }
  } else if (id === 1) {
    // Accelerate only after the tape so low attacks still clear the net.
    ball.flame = max ? 1.35 : 1.16;
  } else if (id === 2) p.shield = max ? 2 : 1;
  else if (id === 3) p.blink = max ? 2 : 1;
  else opponent(p).frost = max ? 0.48 : 0.69;
  burst(ball.x, ball.y, colors[i]);
  tone(480 + id * 84, 0.33, 0.13, "triangle", 1040);
  if (max) announce(hero(p).ultimate.toUpperCase() + " !", colors[i]);
}
function stepElement(p) {
  if (!p.blink || p.h || p.dive || p.guard) return;
  const t = intercept(p, false);
  if (t <= 0 || !Number.isFinite(t)) return;
  const dest = clamp(footTarget(p, t), p.i ? 696 : 35, p.i ? 1245 : 584);
  burst(p.x, floor - 80, colors[p.i]);
  p.x = dest;
  p.v = 0;
  p.think = 0;
  p.aim = dest;
  if (p.blink === 2) p.boost = true;
  p.blink = 0;
  burst(p.x, floor - 80, colors[p.i]);
}
function planAI(target, tip, smash, block, serving) {
  const p = team[1],
    level = matchConfig.level;
  const pressure = team.some((q) => q.score >= 5) ? 1.35 : 1;
  const history = stats.habits;
  if (!serving) {
    history.depth = 0.68 * history.depth + 0.32 * target;
    history.short = 0.7 * history.short + 0.3 * Number(tip);
    history.spike = 0.72 * history.spike + 0.28 * Number(smash && !tip);
  }
  const error = (Math.random() - 0.5) * [216, 126, 69, 32][level] * pressure;
  const anticipation = level * 0.085;
  p.think =
    [0.38, 0.22, 0.134, 0.072][level] +
    Math.random() * 0.16 * pressure +
    (tip ? 0.16 - history.short * 0.1 : 0);
  p.aim = clamp(target + 65 + error * (serving ? 0.32 : 1), 700, 1240);
  p.home =
    971 + anticipation * (history.depth - 960) - history.short * level * 40;
  p.jumped = false;
  p.checked = false;
  p.attack =
    !block && !smash && Math.random() < [0.23, 0.54, 0.73, 0.89][level];
  if (level && p.charge === 1 && !smash && !block) p.attack = true;
  p.risk = Math.random();
  p.read = history.spike;
  // A rushed defender sometimes commits to the previous landing zone.
  const fatigue = Math.min(0.38, rally * 0.012);
  if (
    !serving &&
    smash &&
    !p.guard &&
    Math.random() < ([0.27, 0.12, 0.065, 0.025][level] + fatigue) * pressure
  ) {
    p.aim = clamp(history.depth + 65, 700, 1240);
    p.think += 0.44;
    p.risk = 1;
  }
}
function anticipateBlock(p) {
  const plan = team[0].approach;
  if (
    !plan ||
    plan.time > 0.82 ||
    p.h ||
    p.dive ||
    p.guard ||
    p.readPlan === plan
  )
    return;
  p.readPlan = plan;
  const chance = [0, 0.1, 0.27, 0.46][matchConfig.level];
  if (Math.random() < chance * (0.42 + stats.habits.spike)) {
    p.guard = true;
    p.guardAt = clock;
  }
}
function decideAI(p) {
  if (p.h || p.dive || p.guard) return;
  const level = matchConfig.level;
  if (p.think <= 0 && !p.checked) {
    p.checked = true;
    if (
      ball.spiked &&
      p.x < 895 &&
      p.risk < [0, 0.13, 0.4, 0.7][level] + level * p.read * 0.085
    ) {
      p.guard = true;
      p.guardAt = clock;
      return;
    }
    if (p.attack && !p.jumped) {
      p.jumped = true;
      prepareAttack(p, true);
      if (p.approach) {
        p.tip = p.risk < [0, 0.13, 0.23, 0.32][level] && team[0].x < 355;
        if (!p.tip && Math.random() < [0, 0.12, 0.32, 0.54][level])
          p.timedZ = clock + p.approach.time - 0.06;
      }
    }
  }
  const t = intercept(p, false);
  if (
    !p.approach &&
    t > 0 &&
    t < 0.39 &&
    Math.abs(footTarget(p, t) - p.x) > 109 &&
    p.risk < [0, 0.25, 0.56, 0.87][level]
  )
    startDive(p);
}
function serviceJump(p) {
  const duration = 1.05,
    air = 0.59,
    height = 193;
  serve();
  delay = duration;
  Object.assign(ball, {
    jumpServe: true,
    vx: (p.x + facing(p) * 69 - ball.x) / duration,
    vy: (409 - height - ball.y) / duration - (gravity * duration) / 2,
  });
  p.approach = {
    time: duration,
    left: duration - air,
    speed: height / air + (jumpG * air) / 2,
    x: p.x,
  };
  p.swing = 2;
}
function setToSelf(p) {
  const x = clamp(p.x + 100, 150, 524);
  const t =
    Math.sqrt((2 * (ball.y - 147)) / gravity) +
    Math.sqrt((2 * (ground - 147)) / gravity);
  Object.assign(ball, {
    vx: (x - ball.x) / t,
    vy: -Math.sqrt(2 * gravity * (ball.y - 147)),
    last: 1,
    self: true,
    magic: false,
    spiked: false,
    gust: 0,
  });
  p.angle = armAngle(p);
  p.pose = 0.27;
  p.hit = "pass";
  p.set = false;
  p.buffer = 0;
  p.reach = false;
  p.rescue = false;
  if (clock - p.timedA <= perfectWindow) {
    p.boost = true;
    gainFlow(p, 10);
  }
  p.timedA = -Infinity;
  trail = [];
  impact = null;
  freeze = 0.038;
  burst(ball.x, ball.y, colors[0]);
  announce("PASSE !");
  prepareAttack(p, true);
}

function guardMessage(perfect) {
  return perfect ? "CONTRE PARFAIT !" : "CONTRE !";
}
