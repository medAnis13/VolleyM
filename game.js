const $ = (s) => document.querySelector(s),
  canvas = $("#game"),
  c = canvas.getContext("2d");
const bg = new Image(),
  sheet = new Image(),
  diveSheet = new Image(),
  reactions = new Image(),
  netSheet = new Image();
netSheet.src = "net.png";
reactions.src = "reactions.png";
diveSheet.src = "dive.png";
bg.src = "coast.png";
sheet.src = "players.png";
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  keys = new Set();
const floor = 610,
  gravity = 930,
  colors = ["#45ffeb", "#ff7135"];
const player = (i) => ({
  id: matchConfig.picks[i],
  flow: 0,
  flowTime: 0,
  shield: 0,
  blink: 0,
  frost: 1,
  guardAt: -Infinity,
  set: false,
  home: 971,
  read: 0,
  i,
  x: i ? 971 : 309,
  h: 0,
  vy: 0,
  charge: 1,
  power: 0,
  timedA: -Infinity,
  timedZ: -Infinity,
  guard: false,
  tip: false,
  boost: false,
  pose: 0,
  run: 0,
  v: 0,
  stride: 0,
  brake: 0,
  gaze: 0,
  until: 1,
  reach: false,
  buffer: 0,
  follow: false,
  approach: null,
  rescue: false,
  dive: null,
  wind: false,
  crouch: 0,
  hit: null,
  land: 0,
  reaction: 0,
  swing: 0,
  score: 0,
});
let team = [player(0), player(1)],
  ball = {},
  phase,
  server,
  clock = 0,
  delay = 0,
  slow = 0,
  freeze = 0,
  impact = null,
  paused = false,
  particles = [],
  trail = [],
  notice = "";
let stats,
  daylight = 0,
  tape = 0,
  ensemble = null;
const shots = [];
let lastTap = null;
function cinematic(kind) {
  shots.push({ kind, owner: ball.last, x: ball.x, y: ball.y, age: 0 });
}
// Skill timing uses the simulation clock, so the cues follow slow motion.
let rally = 0,
  feedback = null;
// Weather follows the rally, independently of slow motion and impact freezes.
let weather = 0,
  gustTime = 0,
  elapsed = 0,
  finalRally = false,
  aftermath = 0,
  heartbeat = 0;
const stage = () =>
  finalRally || rally >= 14 ? 3 : rally >= 9 ? 2 : rally >= 5 ? 1 : 0;
const intensity = () =>
  phase === "play" ? (finalRally ? 1 : clamp((rally - 4) / 10, 0, 1)) : 0;
const strength = () => [0, 0.32, 0.69, 1][stage()];
function weatherStep(dt) {
  const playing = phase === "play";
  if (playing) elapsed += dt;
  if (phase === "point") aftermath += dt;
  weather = approach(
    weather,
    playing ? strength() : 0,
    dt * (playing ? 1.12 : 0.72),
  );
  gustTime += dt * weather * weather;
  heartbeat = Math.max(0, heartbeat - dt);
  if (
    playing &&
    stage() === 3 &&
    !heartbeat &&
    team.some((p) => p.h && p.swing && p.until < 0.22 && !p.follow)
  ) {
    heartbeat = 0.74;
    tone(94, 0.19, 0.24, "sine", 40);
    tone(82, 0.21, 0.17, "sine", 39, 0.16);
  }
}
function light(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function sky() {
  if (!weather) return;
  c.save();
  c.globalAlpha = weather;
  const shade = c.createLinearGradient(0, 0, 0, 720);
  shade.addColorStop(0, "#060a2af5");
  shade.addColorStop(0.52, "#22184d9c");
  shade.addColorStop(0.72, "#13244f67");
  shade.addColorStop(0.83, "#12255539");
  shade.addColorStop(1, "#070c2add");
  c.fillStyle = shade;
  c.fillRect(0, 0, 1280, 720);
  c.globalCompositeOperation = "lighter";
  light(80, 352, 440, "#00bfdb68");
  light(1200, 365, 450, "#ff431e75");
  if (!reduced && weather > 0.7 && [0, 2].includes(matchConfig.venue)) {
    // Branching discharges keep their shape throughout a single pulse.
    const n = Math.floor(clock / 1.94),
      t = clock % 1.94,
      power = smooth((weather - 0.7) / 0.3) * (1 - smooth(t / 0.48));
    if (power > 0) {
      const x = (n % 2 ? 935 : 220) + 85 * Math.sin(n * 17);
      c.globalAlpha = power;
      light(x, 90, 280, "#a4aaff8a");
      c.shadowBlur = 14;
      c.shadowColor = "#8989ff";
      function bolt(x, y, dx, steps, width) {
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 0; j < steps; j++) {
          x += dx + Math.sin(j * 23 + n * 3 + steps) * 24;
          y += 17 + 7 * Math.cos(j * 11);
          c.lineTo(x, y);
        }
        c.strokeStyle = "#ddedff";
        c.lineWidth = width;
        c.stroke();
      }
      bolt(x, 0, 3, 17, 2.4);
      bolt(x + 13, 72, -10, 8, 1);
    }
  }
  c.restore();
}
function aura(p) {
  const a = smooth((weather - 0.32) / 0.68);
  if (!a) return;
  const fire = p.id === 1,
    color = colors[p.i],
    time = reduced ? 0 : clock;
  c.save();
  c.translate(p.x, floor - p.h);
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = a * 0.72;
  light(0, -85, 144, color + "a0");
  oval(0, 0, 98, 8, color + "65");
  if (fire) {
    for (let j = 0; j < 17; j++) {
      const x = ((j * 43) % 149) - 74,
        wave = Math.sin(time * 8 + j * 32),
        h = 72 + ((j * 53) % 108) + 33 * wave;
      const g = c.createLinearGradient(0, 0, 0, -h);
      g.addColorStop(0, "#ffaa3070");
      g.addColorStop(0.53, "#ff301678");
      g.addColorStop(1, "#ff1a0822");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 25, 0);
      c.bezierCurveTo(
        x - 45,
        -h * 0.43,
        x + 27 * wave,
        -h * 0.6,
        x + 23 * wave,
        -h,
      );
      c.bezierCurveTo(x + 42, -h * 0.42, x - 5, -h * 0.4, x + 21, 0);
      c.fill();
    }
  } else {
    for (let j = 0; j < 6; j++) {
      const t = (time * 0.77 + j / 6) % 1;
      c.globalAlpha = a * Math.sin(t * Math.PI) * 0.82;
      c.beginPath();
      c.ellipse(
        0,
        -t * 177,
        68 + 39 * t,
        12 + 9 * t,
        -0.26,
        time * 5 + j,
        time * 5 + j + 4.9,
      );
      c.lineWidth = 1 + 4 * (1 - t);
      c.strokeStyle = j % 2 ? "#8fffff" : color;
      c.stroke();
    }
  }
  if (!reduced)
    for (let j = 0; j < 30; j++) {
      const t = (clock * (0.65 + (j % 5) * 0.1) + j * 0.371) % 1,
        x = Math.cos(j * 7 + t * 3) * (60 + (j % 8) * 6),
        y = -t * 230;
      c.globalAlpha = a * Math.sin(t * Math.PI);
      line(
        x,
        y,
        x + Math.sin(j + t * 8) * 5,
        y + 4 + (j % 10),
        fire ? "#ff9b37" : "#72fffc",
        1 + (j % 3),
      );
    }
  c.restore();
}
function energy() {
  if (!weather || phase !== "play") return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = weather;
  light(ball.x, ball.y, 56, colors[ball.last] + "b0");
  for (const p of team) {
    if (!p.h || !p.swing || p.tip || p.guard || p.follow) continue;
    const [x, y] = joints(p)[1],
      k = smooth(1 - p.until / 0.38);
    c.globalAlpha = k * weather;
    light(x, y, 68, colors[p.i]);
    if (!reduced)
      for (let i = 0; i < 13; i++) {
        const theta = i * 2.4 + clock * 2,
          r = 15 + ((i * 0.31 + 1 - ((clock * 2) % 1)) % 1) * 87;
        line(
          x + r * Math.cos(theta),
          y + r * Math.sin(theta),
          x + (r + 8) * Math.cos(theta),
          y + (r + 8) * Math.sin(theta),
          colors[p.i],
          2,
        );
      }
  }
  c.restore();
}
const perfectWindow = 0.145;
function announce(text, color = "#ffdc61") {
  feedback = { text, color, age: 0 };
  tone(880, 0.19, 0.055);
  tone(1318, 0.28, 0.05, "sine", null, 0.07);
}
function release(k) {
  if (k === "z" && phase === "serve" && !server && !paused && keys.has(k))
    serve();
  const p = team[0];
  if (
    k === "z" &&
    keys.has(k) &&
    !paused &&
    phase === "play" &&
    ball.last === 1 &&
    p.swing
  )
    p.timedZ = clock;
  keys.delete(k);
}
function prepareBlock(p) {
  if (p.h || p.dive || p.approach || p.swing || p.x < 475) return false;
  if (ball.last === 1 && !ball.spiked) return false;
  p.guard = true;
  p.guardAt = clock;
  p.crouch = 0;
  p.approach = null;
  return true;
}
function blockStep(p) {
  if (!p.guard || p.h) return;
  const plan = opponent(p).approach;
  if (ball.last === p.i) {
    if (plan && plan.time < 0.27) p.vy = 585;
    return;
  }
  if (!ball.spiked || ball.vx * facing(p) >= 0) {
    p.guard = false;
    p.crouch = 0.095;
    return;
  }
  const t = ((p.i ? 670 : 610) - ball.x) / ball.vx;
  if (t <= 0) {
    p.guard = false;
    return;
  }
  if (t < 0.42) {
    const y = ball.y + ball.vy * t + (gravity * t * t) / 2;
    p.vy = clamp((floor - 204 - y) / t + 0.5 * jumpG * t, 380, 790);
  }
}
function drawNetPlay(p) {
  const block = p.guard || p.hit === "block";
  if (!p.h || (!block && !p.tip && p.hit !== "tip")) return false;
  oval(p.x - 10, floor, 48, 6, "#53332766");
  c.save();
  c.translate(p.x, floor - p.h);
  c.scale(facing(p), 1);
  if (block) {
    c.scale(0.187, 0.187);
    c.drawImage(netSheet, 0, 0, 582, 1230, -304, -1208, 582, 1230);
  } else {
    c.scale(0.197, 0.197);
    c.translate(0, Math.max(0, 42 - p.h) * 5);
    c.translate(0, -620);
    c.rotate(
      p.hit === "tip"
        ? 0.22 * smooth((0.27 - p.pose) / 0.26)
        : -0.28 * smooth(p.until / 0.22),
    );
    c.drawImage(netSheet, 600, 0, 654, 950, -300, -515, 654, 950);
  }
  c.restore();
  return true;
}

function setup(i) {
  rally = 0;
  elapsed = aftermath = heartbeat = weather = 0;
  finalRally = team.every((p) => p.score === 6);
  if (finalRally) team.forEach((p) => (p.charge = 1));
  feedback = null;
  lastTap = null;
  server = i;
  phase = "serve";
  delay = 1.35;
  trail = [];
  shots.length = 0;
  slow = 0;
  freeze = 0;
  impact = null;
  team.forEach((p, j) =>
    Object.assign(p, player(j), {
      charge: p.charge,
      score: p.score,
      flow: p.flow,
      flowTime: p.flowTime,
    }),
  );
  ball = {
    ...held(team[i]),
    sample: clock,
    vx: 0,
    vy: 0,
    spin: 0,
    last: i,
    magic: false,
  };
  $("#serve").hidden = !!i;
}
function restart() {
  colors.splice(0, 2, ...matchConfig.picks.map((id) => roster[id].color));
  stats = {
    habits: { depth: 960, short: 0, spike: 0 },
    time: 0,
    longest: 0,
    wind: 0,
    perfect: 0,
    hero: 0,
    streak: 0,
    last: -1,
  };
  daylight = tape = 0;
  team = [player(0), player(1)];
  setup(0);
  $("#intro").hidden = false;
  panel(false);
  score();
}
function score() {
  document
    .querySelectorAll("b")
    .forEach((el, i) => (el.textContent = team[i].score));
}
function panel(show) {
  lastTap = null;
  paused = show;
  keys.clear();
  document.querySelectorAll(".held").forEach((e) => e.classList.remove("held"));
  $("aside").hidden = !show;
  const end = phase === "end";
  $("h1").textContent = end
    ? team[0].score === 7
      ? "Victoire !"
      : "Défaite"
    : "Pause";
  $("p").innerHTML = end
    ? hero(team[0]).name +
      "   " +
      team[0].score +
      " — " +
      team[1].score +
      "   " +
      hero(team[1]).name
    : "A pour réceptionner · A × 2 pour plonger<br>Z pour smasher · Z × 2 pour le pouvoir à jauge pleine<br>Maintiens Z pour charger · Z puis A pour feinter<br>Espace pour sauter ou contrer près du filet<br>A maintenu puis Z avant réception · Passe et smash<br>Service · A simple, maintenir Z puis relâcher, Espace sauté<br>Vise avec ← et →<br><strong>Au cercle doré</strong>, appuie sur A ou relâche Z.<br>Une réception parfaite renforce le prochain smash.";
  $("#resume").hidden = end;
  $("#reset").textContent = end ? "Revanche" : "Recommencer";
  if (typeof card === "function") card(end);
  ensemble?.update(phase, paused, stage(), intensity(), false);
}
$("#resume").onclick = () => panel(false);
$("#reset").onclick = restart;
$("#pause").onclick = () => panel(true);
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
window.onblur = () => {
  if (phase === "play" || phase === "toss") panel(true);
  keys.clear();
};
const direction = () =>
  Number(keys.has("arrowright")) - Number(keys.has("arrowleft"));
function press(k, now = window.performance?.now() ?? clock * 1000) {
  if (window.picking) return;
  if (k === "escape") {
    if (phase !== "end") panel(!paused);
    return;
  }
  if (paused || keys.has(k)) return;
  keys.add(k);
  const p = team[0];
  if (phase === "serve" && !server && ["a", "z", " "].includes(k)) {
    if (!audio && window.AudioContext) $("#sound").click();
    if (k === "z") return;
    if (k === " ") {
      serviceJump(p);
      return;
    }

    serve();
    return;
  }
  if (phase !== "play") return;
  if (k === "a" || k === "z") {
    const twice = lastTap?.key === k && now - lastTap.at <= 350;
    lastTap = twice ? null : { key: k, at: now };
    if (twice && k === "a") {
      startDive(p);
      return;
    }
    if (twice && k === "z") {
      if (ball.last === 0) useElement(p);
      else if (p.charge >= 1 && !p.dive) p.wind = true;
      return;
    }
  }
  if (p.dive) return;
  if (k === " " && prepareBlock(p)) return;
  if (k === "a" && ball.last === 1) {
    p.timedA = clock;
    if (p.swing && p.approach && !p.wind) {
      p.tip = true;
      return;
    }
  }
  if (k === "z" && ball.last === 1) {
    if (keys.has("a") && !p.h && !p.approach && !ball.self) {
      p.set = true;
      return;
    }
    p.timedZ = clock;
    p.guard = false;
    p.tip = false;
  }
  if (k === " " || k === "z") {
    if (ball.last === 1) prepareAttack(p, k === "z");
    else {
      if (k === " " && !p.h && !p.vy && !p.approach) p.crouch = 0.095;
      if (k === "z") p.swing = 1;
    }
  }
  if (k === "a") p.buffer = 0.32;
}
window.onkeydown = (e) => {
  if (window.picking) return;
  let k = e.key.toLowerCase();
  if (
    ["a", "z", " ", "arrowright", "arrowleft", "escape"].includes(k) &&
    !e.metaKey &&
    !e.ctrlKey
  ) {
    if (
      k === " " &&
      phase !== "play" &&
      e.target.matches("button:focus-visible")
    )
      return;
    e.preventDefault();
    if (!e.repeat) press(k);
  }
};
window.onkeyup = (e) => release(e.key.toLowerCase());
document.querySelectorAll("[data-key]").forEach((el) => {
  const k = el.dataset.key;
  el.onpointerdown = (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    press(k);
  };
  el.onlostpointercapture = () => release(k);
});
$("#serve").onclick = () => {
  press("a");
  keys.delete("a");
};
function burst(x, y, color) {
  for (let i = 0; i < 32; i++) {
    const a = Math.random() * 6.28,
      v = 60 + Math.random() * 355;
    particles.push({
      x,
      y,
      vx: v * Math.cos(a),
      vy: v * Math.sin(a),
      life: 0.45,
      color,
    });
  }
}
// Local coordinates are measured from the player's feet, towards the net and up.
// The same joints drive the sprite pivots and the collision capsules.
const radius = 17,
  ground = floor - radius,
  scale = 0.408,
  jumpG = 1120;
const facing = (p) => (p.i ? -1 : 1);
const smooth = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
const approach = (a, b, d) => a + clamp(b - a, -d, d);
const breath = (p) =>
  Math.sin(clock * 3 + elapsed * intensity() * 1.8 + p.i) *
  (2 + intensity() * 2);
const idleStretch = (p) => 1 - breath(p) / 127;
function held(p) {
  // Palm centres in the standing sprites, relative to their shared foot anchor.
  const [x, y] = p.id === 1 ? [282, 306] : [279, 305];
  return {
    x: p.x + facing(p) * (x - 176) * scale,
    y: floor + (y - 496) * scale * idleStretch(p) - (radius - 3),
  };
}
function serve() {
  $("#intro").hidden = true;
  phase = "toss";
  delay = 0.32;
  $("#serve").hidden = true;
  Object.assign(ball, held(team[server]), {
    // Meet the extended forearms on the way down, about 0.37 s later.
    vx: facing(team[server]) * 91,
    vy: -155,
  });
}
function armAngle(p) {
  if (p.hit === "spike")
    return (
      p.angle +
      (0.98 - p.angle) * smooth((0.27 - p.pose) / 0.14) -
      0.04 * smooth((0.13 - p.pose) / 0.13)
    );
  if (p.hit === "pass")
    return (
      p.angle * (1 - smooth((0.27 - p.pose) / 0.09)) -
      0.34 * Math.sin((Math.PI * p.pose) / 0.27)
    );
  return p.h
    ? p.follow
      ? 0.94
      : -0.94 * smooth((p.until - 0.012) / 0.165)
    : 0.18 * smooth(p.until / 0.13);
}
function joints(p) {
  if (p.h && (p.guard || p.hit === "block"))
    return [
      [p.x + 24 * facing(p), floor - p.h - 211],
      [p.x + 43 * facing(p), floor - p.h - 210],
    ];
  if (p.h && (p.tip || p.hit === "tip"))
    return [
      [p.x + 50 * facing(p), floor - p.h - 184],
      [p.x + 62 * facing(p), floor - p.h - 191],
    ];
  if (p.dive) {
    const d = p.dive,
      y = floor - diveLift(d);
    return [
      [p.x + 85 * d.dir, y - 20],
      [p.x + 111 * d.dir, y - 15],
    ];
  }
  const air = p.h > 0;
  const [cx, cy] = air ? [1374, 120] : [1024, 280];
  const origin = air ? 1354 : 926;
  const a = armAngle(p),
    cos = Math.cos(a),
    sin = Math.sin(a);
  if (air && p.id === 0) {
    const { hx, hy } = rightArm(a);
    const palm = (u, v) => [
      p.x + facing(p) * scale * (hx - origin + u * cos - v * sin),
      floor - p.h + scale * (hy - 496 + u * sin + v * cos),
    ];
    return [palm(8, -9), palm(34, -19)];
  }
  function world(x, y) {
    const u = x - cx,
      v = y - cy;
    return [
      p.x + facing(p) * scale * (cx - origin + u * cos - v * sin),
      floor - p.h + scale * (cy - 496 + u * sin + v * cos),
    ];
  }
  return air
    ? [world(1470, 42), world(1496, 32)]
    : [world(1048, 306), world(1101, 350)];
}
function touches(p) {
  const [[x, y], [X, Y]] = joints(p),
    dx = X - x,
    dy = Y - y;
  const t = clamp(
    ((ball.x - x) * dx + (ball.y - y) * dy) / (dx * dx + dy * dy),
    0,
    1,
  );
  return (
    Math.hypot(ball.x - x - t * dx, ball.y - y - t * dy) <=
    radius + (p.h ? 5 : 7) + p.shield * 5 + (p.flowTime ? 3 : 0)
  );
}
// Descending intercept with a moving hand, including the player's jump parabola.
function intercept(p, air) {
  const g = air ? gravity - jumpG : gravity;
  const speed = ball.vy + (air ? p.vy : 0);
  const gap = floor - (air ? 201 + p.h : 90) - ball.y;
  const disc = speed * speed + 2 * g * gap;
  if (disc < 0 || speed + Math.sqrt(disc) <= 0) return Infinity;
  return Math.max(0, (2 * gap) / (speed + Math.sqrt(disc)));
}
function footTarget(p, t) {
  const future = ball.x + ball.vx * t;
  return future - facing(p) * (p.h ? 70 : 73);
}

// Search the descending arc for a palm contact inside the receiving court. Pick the
// jump speed from the desired height and flight time, leaving room for a run-up.
function prepareAttack(p, smash) {
  if (smash) p.swing = 2;
  if (p.approach || p.h || p.vy || p.rescue) return;
  p.crouch = 0;
  let best = null,
    cost = Infinity;
  for (let time = 0.055; time < 1.85; time += 1 / 120) {
    const y = ball.y + ball.vy * time + (gravity * time * time) / 2;
    if (ball.vy + gravity * time < 12) continue;
    if (y > 348) break;
    const height = 409 - y;
    const contact = ball.x + ball.vx * time;
    const x = contact - facing(p) * 70;
    const position = p.i ? 1280 - x : x;
    if (position < 35 || position > 548 || height > 228) continue;
    if (!spikePath(contact, y, p.id === 1 && p.charge >= 1, p.i ? 75 : 1205))
      continue;
    const distance = Math.abs(x - p.x);
    if (distance > (p.i ? 420 : 960) * Math.max(0, time - 0.04) + 9) continue;
    let air = Math.min(time, 0.94 * Math.sqrt((2 * height) / jumpG));
    if (
      time > 0.19 &&
      height / (time - 0.095) + (jumpG * (time - 0.095)) / 2 < 800
    )
      air = Math.min(air, time - 0.095);
    const speed = height / air + (jumpG * air) / 2;
    if (speed > 840) continue;
    const score =
      (distance / time) * 0.06 +
      Math.abs(height - 193) +
      Math.max(0, Math.abs(contact - 640) - 210) * 0.35;
    if (score < cost) {
      cost = score;
      best = { x, time, left: time - air, speed };
    }
  }
  p.approach = best;
  // Low balls can still be saved by a forearm pass.
  if (!best && !p.i) p.rescue = true;
}
// Plan a low save on the descending arc. Keep some of the distance for the
// final slide, even if the command comes in very early.
function startDive(p) {
  if (p.h || p.dive || ball.last === p.i || ball.vx * facing(p) >= 0) return;
  const gap = floor - 52 - ball.y;
  if (gap <= 0) return;
  const time =
    (Math.sqrt(ball.vy ** 2 + 2 * gravity * gap) - ball.vy) / gravity;
  const contact = ball.x + ball.vx * time;
  if (contact < (p.i ? 660 : 15) || contact > (p.i ? 1265 : 620)) return;
  const depth = p.i ? 1280 - contact : contact;
  const line = depth < 100;
  const dir = line
    ? -facing(p)
    : depth > 545
      ? facing(p)
      : contact >= p.x
        ? 1
        : -1;
  const target = clamp(contact - dir * 100, p.i ? 696 : 35, p.i ? 1245 : 584);
  p.approach = null;
  p.rescue = false;
  p.crouch = 0;
  p.swing = 0;
  p.wind = false;
  p.guard = p.tip = false;
  p.set = false;
  p.dive = {
    dir,
    target,
    time,
    slide: Math.min(0.36, time),
    recovery: 0,
    line,
    hero: line || Math.abs(target - p.x) > 175 || time < 0.29,
  };
  ensemble?.effect("slide");
  tone(360, 0.18, 0.045, "triangle", 90);
}
function diveLift(d) {
  return 12 + 18 * Math.sin(Math.PI * clamp(d.time / 0.21, 0, 1));
}
function moveDive(p, dt, receiving) {
  const d = p.dive;
  if (!receiving && !d.recovery) d.recovery = 0.44;
  if (d.recovery) {
    d.recovery = Math.max(0, d.recovery - dt);
    p.v *= Math.exp(-12 * dt);
    p.x = clamp(p.x + p.v * dt, p.i ? 696 : 35, p.i ? 1245 : 584);
    p.reach = false;
    if (!d.recovery) {
      p.dive = null;
      p.land = 0.12;
      p.v = 0;
      p.run = 0;
    }
    return;
  }
  d.time -= dt;
  const remaining = d.target - p.x;
  const runup = d.time > d.slide;
  const speed = runup
    ? (Math.sign(remaining) * Math.max(0, Math.abs(remaining) - 184)) /
      Math.max(0.05, d.time - d.slide)
    : remaining / Math.max(0.016, d.time * 0.84);
  p.v = approach(p.v, clamp(speed, -1450, 1450), 23000 * dt);
  p.x = clamp(p.x + p.v * dt, p.i ? 696 : 35, p.i ? 1245 : 584);
  p.run = p.v;
  p.stride += (Math.abs(p.v) * dt) / 31;
  p.reach = d.time <= 0.15;
  if (!runup && Math.random() < dt * 57) {
    particles.push({
      x: p.x - d.dir * 48,
      y: floor - 3,
      vx: -d.dir * (110 + Math.random() * 180),
      vy: -25 - Math.random() * 90,
      color: Math.random() < 0.5 ? "#fff1c5" : "#62ffed",
      life: 0.28,
    });
  }
}
function drawDive(p) {
  const d = p.dive;
  const slide = d.time <= d.slide;
  if (!slide && !d.recovery) return false;
  const elapsed = 0.44 - d.recovery;
  const frame = d.recovery
    ? elapsed < 0.075
      ? 1
      : elapsed < 0.25
        ? 2
        : 3
    : d.time > 0.15
      ? 0
      : 1;
  const [x, y, w, h, hip, base] = [
    [0, 0, 675, 500, 304, 479],
    [744, 0, 792, 380, 1120, 350],
    [0, 630, 752, 335, 316, 919],
    [850, 512, 535, 453, 1090, 940],
  ][frame];
  const lift =
    frame === 1
      ? d.recovery
        ? 12 * (1 - elapsed / 0.075)
        : diveLift(d)
      : frame === 0
        ? 10 * smooth((0.27 - d.time) / 0.12)
        : 0;
  oval(p.x, floor, frame === 3 ? 63 : 101, 7, "#502b2759");
  c.save();
  c.translate(p.x, floor - lift);
  c.scale(d.dir, 1);
  if (frame !== 3) {
    c.globalAlpha = d.recovery ? d.recovery / 0.44 : 0.95;
    for (let j = 0; j < 4; j++) {
      const tail = -115 - 24 * j + 16 * Math.sin(clock * 22 + j);
      line(
        tail,
        -7 - j * 9,
        -42,
        -5 - j * 7,
        j % 2 ? "#fff4c8" : "#55ffef",
        3 - j * 0.45,
      );
    }
    c.globalAlpha = 1;
  }
  c.scale(0.3, 0.3);
  c.drawImage(diveSheet, x, y, w, h, x - hip, y - base, w, h);
  c.restore();
  return true;
}

function move(p, dt, receiving) {
  const ai = p.i;
  p.swing = Math.max(0, p.swing - dt);
  p.buffer = Math.max(0, p.buffer - dt);
  p.pose = Math.max(0, p.pose - dt);
  if (!p.pose) p.hit = null;
  p.land = Math.max(0, p.land - dt);
  if (p.dive) return moveDive(p, dt, receiving);
  if (p.crouch > 0) {
    p.crouch = Math.max(0, p.crouch - dt);
    if (!p.crouch && phase === "play") p.vy = 640;
  }
  if (!receiving) {
    p.approach = null;
    p.rescue = false;
  }
  if (p.approach) {
    const plan = p.approach;
    plan.time -= dt;
    plan.left -= dt;
    if (!p.h && plan.left <= 0) p.vy = plan.speed;
    if (plan.time < -0.045) p.approach = null;
  }
  const wasUp = p.h > 0;
  p.h = Math.max(0, p.h + p.vy * dt - (jumpG * dt * dt) / 2);
  p.vy = p.h ? p.vy - jumpG * dt : 0;
  if (!wasUp && p.h) ensemble?.effect("jump");
  if (wasUp && !p.h) {
    ensemble?.effect("shoe");
    p.guard = p.tip = false;
    p.land = 0.16;
    p.follow = false;
    p.swing = 0;
    p.hit = null;
    p.pose = 0;
  }
  const ready =
    receiving &&
    (ai || p.set || (p.rescue && p.swing) || keys.has("a") || p.buffer > 0);
  const active = receiving && (p.h ? p.swing > 0 : ready || p.approach);
  const t = (p.until =
    p.approach?.time ?? (receiving ? intercept(p, p.h > 0) : 1));
  const target = p.approach ? p.approach.x : footTarget(p, t);
  const error = target - p.x;
  let v = ai
    ? clamp(
        ((receiving ? (p.think > 0 ? p.home : p.aim) : p.home) - p.x) * 8,
        -[244, 314, 415, 510][matchConfig.level],
        [244, 314, 415, 510][matchConfig.level],
      )
    : direction() * 446;
  // A short, visible adjustment step absorbs small timing and positioning errors.
  const guided = p.approach || p.rescue;
  if (guided && t > 0) {
    v = clamp(error / Math.max(0.018, t * 0.61), -960, 960);
  } else if (
    active &&
    t > 0 &&
    t < 0.34 &&
    Math.abs(error) <
      (ai ? 52 + matchConfig.level * 30 : p.swing ? 218 : 139) +
        (hero(p).defense - 78) * 1.6 +
        p.shield * 75 &&
    (!ai || p.think <= 0)
  ) {
    v = clamp(error / Math.max(0.035, t * 0.52), -560, 560);
  }
  if (p.guard) v = clamp(((p.i ? 700 : 580) - p.x) * 20, -650, 650);
  else if (!guided)
    v *= (hero(p).speed / 100) * (p.flowTime ? 1.23 : 1) * p.frost;
  else if (p.frost < 1) v = clamp(v, -960 * p.frost, 960 * p.frost);
  if (p.pose > 0.15 || phase === "point") v = 0;
  p.v = approach(
    p.v,
    v,
    dt * (guided ? 16500 : active && t < 0.34 ? 7800 : p.h ? 3000 : 4700),
  );
  const old = p.x;
  p.x = clamp(p.x + dt * p.v, ai ? 696 : 35, ai ? 1245 : 584);
  const previous = p.run,
    stepIndex = Math.floor(p.stride / Math.PI);
  p.run = (p.x - old) / dt;
  if (!p.h && Math.abs(previous) > 54 && Math.abs(p.run) <= 54) {
    p.brake = 0.16;
    ensemble?.effect("shoe");
  }
  p.stride += Math.abs(p.x - old) / 31;
  if (!p.h && Math.floor(p.stride / Math.PI) !== stepIndex)
    ensemble?.effect("shoe");
  p.reach = !!(
    ready &&
    !p.h &&
    !p.approach &&
    !p.crouch &&
    t < 0.22 &&
    Math.abs(error) < 185
  );
}
function advance(dt) {
  const b = ball;
  b.x += b.vx * dt;
  b.y += b.vy * dt + (gravity * dt * dt) / 2;
  b.vy += gravity * dt;
  b.spin += b.vx * 0.008 * dt;
  if (clock - b.sample >= 0.009) {
    trail.unshift([b.x, b.y, clock]);
    trail.length = Math.min(18, trail.length);
    b.sample = clock;
  }
}

// Vertical coordinates grow downwards. A spike starts with a fraction of
// the total drop already supplied by its launch velocity, then gravity adds the rest.
function spikePath(x, y, fire, aim, bonus = 0) {
  const drop = ground - y;
  const clearance = 356 - y;
  if (clearance <= 0) return null;
  const fraction = fire ? 0.42 + bonus * 0.65 : 0.27 + bonus;
  const time = Math.sqrt((2 * drop * (1 - fraction)) / gravity);
  // Solve drop*(fraction*f + (1-fraction)*f²) = clearance at the net.
  // A deep contact may require a deeper landing than the requested aim.
  const f =
    (Math.sqrt(fraction ** 2 + (4 * (1 - fraction) * clearance) / drop) -
      fraction) /
    (2 * (1 - fraction));
  const sign = Math.sign(640 - x);
  const limit = x + (640 - x) / f;
  const target = sign > 0 ? Math.max(aim, limit) : Math.min(aim, limit);
  if (target < 60 || target > 1220) return null;
  return { target, time };
}
function strike(p, smash, block = false) {
  const serving = phase === "toss";
  const repel = ball.spiked && !smash && !p.dive && stage() === 3;
  const b = ball,
    i = p.i,
    powered = smash && !p.tip && (p.wind || i) && p.charge >= 1,
    fire = powered && p.id === 1;
  if (p.set && !smash && !block && !serving && !p.dive && !b.self) {
    setToSelf(p);
    return;
  }
  const perfectBlock = block && (clock - p.guardAt < 0.56 || p.shield > 0);

  let target = i
    ? 145 + Math.random() * 372
    : direction()
      ? 955 + direction() * 205
      : team[1].x > 965
        ? 805
        : 1080;
  if (
    i &&
    matchConfig.level > 1 &&
    !p.tip &&
    Math.random() < matchConfig.level * 0.22
  )
    target = team[0].x > 310 ? 144 : 514;
  const tip = smash && p.tip;
  const perfect = smash && !tip && Math.abs(clock - p.timedZ) <= perfectWindow;
  const clean =
    !i &&
    !serving &&
    !smash &&
    !block &&
    !p.dive &&
    clock - p.timedA <= perfectWindow;
  const heroic = !!p.dive?.hero && b.y > floor - 65;
  const bonus =
    smash && !tip
      ? Math.min(
          0.29,
          (hero(p).power - 80) * 0.0015 +
            0.135 * p.power +
            (perfect ? 0.13 : 0) +
            (p.boost ? 0.105 : 0),
        )
      : 0;
  let t;
  if (tip || block) {
    target = block ? 825 : 735;
    if (i) target = 1280 - target;
    const f = (640 - b.x) / (target - b.x);
    const minTime = Math.sqrt(
      Math.max(
        0,
        (2 * (b.y + (ground - b.y) * f - 349)) / (gravity * f * (1 - f)),
      ),
    );
    t = Math.max(block ? (perfectBlock ? 0.49 : 0.69) : 0.96, minTime);
  } else if (smash) {
    // Decrease the speed bonus first if a short shot would clip the tape.
    let path;
    for (let n = 6; n >= 0 && !path; n--)
      path = spikePath(b.x, b.y, fire, target, (bonus * n) / 6);
    if (!path) return;
    target = path.target;
    t = path.time;
  } else {
    // Keep the apex below the scoreboard, independent of the contact height.
    const apex = serving ? 164 + p.power * 110 : 143;
    const rise = Math.sqrt((2 * (b.y - apex)) / gravity);
    const fall = Math.sqrt((2 * (ground - apex)) / gravity);
    t = rise + fall;
    // Cross the net before the receiver needs to jump.
    const depth = Math.abs(640 - b.x) * 0.58;
    target = i ? Math.min(target, 640 - depth) : Math.max(target, 640 + depth);
    if (p.dive) {
      // A low dig at the net needs a shorter landing target to clear the tape.
      const toTape = rise - Math.sqrt((2 * (350 - apex)) / gravity);
      if (toTape > 0)
        target = i
          ? Math.max(target, Math.min(574, b.x + ((640 - b.x) * t) / toTape))
          : Math.min(target, Math.max(706, b.x + ((640 - b.x) * t) / toTape));
    }
  }
  Object.assign(b, {
    vx: (target - b.x) / t,
    vy: (ground - b.y) / t - (gravity * t) / 2,
    self: false,
    jumpServe: false,
    flame: 0,
    ultimate: false,
    last: i,
    spiked: smash && !tip,
    magic: false,
    gust: 0,
  });
  phase = "play";
  $("#serve").hidden = true;
  p.angle = armAngle(p);
  p.approach = null;
  p.rescue = false;
  p.follow = smash && !tip;
  p.pose = 0.27;
  p.hit = block ? "block" : tip ? "tip" : smash ? "spike" : "pass";
  if (!serving) rally++;
  stats.longest = Math.max(stats.longest, rally);
  if (perfect && !i) stats.perfect++;
  p.shield = 0;
  p.frost = 1;
  p.set = false;
  gainFlow(p, heroic ? 25 : block ? 20 : perfect ? 15 : clean ? 10 : 0);
  if (heroic && !i) stats.hero++;
  ensemble?.effect(fire ? "fire" : smash ? "palm" : "pass");
  if (!i) {
    if (block) announce(guardMessage(perfectBlock), "#94fff3");
    else if (tip) announce("FEINTE", "#94fff3");
    else if (heroic)
      announce(p.dive.line ? "SUR LA LIGNE !" : "SAUVETAGE HÉROÏQUE !");
    else if (clean) {
      announce("RÉCEPTION PARFAITE !");
      p.boost = true;
    } else if (perfect) announce("SMASH PARFAIT !");
    else if (smash && p.boost) announce("CONTRE-ATTAQUE !");
    else if (smash && p.power > 0.65) announce("SMASH CHARGÉ !");
    if (smash && !tip) p.boost = false;
    p.power = 0;
    p.timedA = p.timedZ = -Infinity;
    p.guard = p.tip = false;
  }
  p.reach = false;
  p.buffer = 0;
  freeze = perfect || heroic ? 0.064 : smash ? 0.032 : 0.036;
  impact = {
    x: b.x,
    y: b.y,
    age: 0,
    smash: smash && !tip,
    perfect,
    heroic,
    repel,
    block,
    tip,
    bonus,
    color: perfect || heroic ? "#ffdb43" : smash ? colors[i] : "#fff9ce",
  };
  trail = [];
  b.sample = clock;

  p.swing = 0;
  if (p.dive) {
    p.dive.recovery = 0.44;
    p.v = p.dive.dir * 305;
    burst(b.x, b.y, colors[i]);
    tone(610, 0.18, 0.1, "sine", 910);
  }
  if (repel) {
    burst(b.x, b.y, colors[i]);
    tone(116, 0.22, 0.14, "triangle", 46);
  }
  if (i) {
    p.guard = false;
    p.tip = false;
    p.timedZ = -Infinity;
    p.power = 0;
    if (perfect) announce(hero(p).name + " · SMASH PARFAIT !", colors[i]);
  }
  if (stage() === 3 && smash && !tip && (perfect || fire || p.wind)) {
    freeze = 0.088;
    slow = 0.35;
    cinematic("ultimate");
    burst(b.x, b.y, "#fff8cd");
    tone(178, 0.48, 0.24, "sine", 32);
  } else if (heroic || perfect || block) {
    slow = heroic ? 0.38 : perfect ? 0.32 : 0.21;
    cinematic(heroic ? "save" : perfect ? "perfect" : "block");
  } else if (smash && !tip) {
    slow = 0.23;
    cinematic(fire ? "fire" : "smash");
  }
  burst(b.x, b.y, smash ? colors[i] : "#fff3ae");
  tone(smash ? 220 : 350, 0.16, 0.22, "triangle", 55);
  if (p.wind || powered) {
    useElement(p);
    p.wind = false;
  }
  if (i) lastTap = null;
  if (!i) planAI(target, tip, smash, block, serving);
}
function point(i) {
  stats.streak = stats.last === i ? stats.streak + 1 : 1;
  stats.last = i;
  team[i].score++;
  document.querySelectorAll("b").forEach((el, j) => {
    if (j === i && !reduced)
      el.animate(
        [
          { transform: "scale(1.65)", color: colors[i] },
          { transform: "scale(1)", color: "white" },
        ],
        { duration: 420 },
      );
  });
  score();
  server = i;
  phase = "point";
  delay = stage() >= 2 ? 2.25 : 1.45;
  if (stage() >= 2) {
    shots.push({ kind: "ground", x: ball.x, y: ball.y, age: 0 });
    burst(ball.x, ball.y, "#ffed97");
    tone(153, 0.55, 0.26, "triangle", 31);
  }
  notice = hero(team[i]).name.toUpperCase() + "  +1";
  burst(ball.x, ball.y, colors[i]);
  tone(i ? 196 : 523, 0.5, 0.13);
  tone(i ? 147 : 784, 0.45, 0.11, "sine", null, 0.12);
}
function step(dt) {
  if (paused) return;
  if (phase === "play" || phase === "toss") {
    stats.time += dt;
    for (const p of team) p.flowTime = Math.max(0, p.flowTime - dt);
  }
  daylight = approach(
    daylight,
    (team[0].score + team[1].score) / 12,
    dt * 0.13,
  );
  tape = Math.max(0, tape - dt);
  for (const p of team) {
    p.brake = Math.max(0, p.brake - dt);
    const angle = Math.atan2(
      ball.y - (floor - p.h - 139),
      Math.max(64, Math.abs(ball.x - p.x)),
    );
    p.gaze = approach(p.gaze, clamp(angle, -1, 0.44), dt * 4);
  }
  if (
    rally >= 9 &&
    Math.floor(elapsed / 2.5) !== Math.floor((elapsed + dt) / 2.5) &&
    phase === "play"
  )
    ensemble?.effect("breath");
  weatherStep(dt);
  if (feedback) feedback.age += dt;
  for (const shot of shots) shot.age += dt;
  while (shots.length && shots[0].age > 0.85) shots.shift();
  if (freeze > 0) {
    freeze = Math.max(0, freeze - dt);
    return;
  }
  slow = Math.max(0, slow - dt);
  if (slow) dt *= 1 - 0.62 * smooth(slow / 0.17);
  // Give the second button a forgiving window when jump was pressed first.
  const plan = team[0].approach;
  if (plan && !team[0].swing && plan.time > 0 && plan.time < 0.14) dt *= 0.38;
  dt *= 1 + intensity() * 0.18;
  clock += dt;
  if (impact) impact.age += dt;
  for (const a of particles) {
    a.life -= dt;
    a.x += dt * a.vx;
    a.y += dt * a.vy;
    a.vy += 400 * dt;
  }
  particles = particles.filter((a) => a.life > 0);
  const b = ball,
    [you, ai] = team;
  for (const p of team) p.charge = Math.min(1, p.charge + dt / 7);
  if (phase === "point") {
    for (const p of team) {
      move(p, dt, false);
      if (!p.h && !p.dive && !p.land && !p.pose && Math.abs(p.run) < 10)
        p.reaction += dt;
    }
    if (b.y < ground || b.vy < 0) {
      advance(dt);
      if (b.y >= ground) {
        b.y = ground;
        b.vy = b.vy > 75 ? -b.vy * 0.35 : 0;
        b.vx *= 0.6;
      }
    }

    if ((delay -= dt) <= 0) {
      if (team[server].score === 7) {
        phase = "end";
        panel(true);
      } else setup(server);
    }
    return;
  }
  if (phase === "serve") {
    if (!server && keys.has("z"))
      you.power = Math.min(1, you.power + dt / 0.82);
    Object.assign(b, held(team[server]));
    if (server && (delay -= dt) <= 0) serve();
    return;
  }
  if (phase === "toss") {
    const p = team[server];
    delay -= dt;
    advance(dt);
    if (b.jumpServe) {
      move(p, dt, true);
      if (p.h > 40 && b.vy > 0 && touches(p)) strike(p, true);
      if (delay < -0.16 && phase === "toss") setup(server);
      return;
    }
    p.until = delay;
    p.reach = delay < 0.17;
    if (p.reach && b.vy > 0 && touches(p)) strike(p, false);
    else if (delay < -0.12) setup(server);
    return;
  }
  ai.think -= dt;
  const incoming = b.last === 0;
  if (!b.self) stepElement(incoming ? ai : you);
  if (incoming) decideAI(ai);
  else anticipateBlock(ai);
  if (
    !incoming &&
    !you.set &&
    !you.guard &&
    !you.dive &&
    keys.has("z") &&
    !you.swing &&
    !you.h
  )
    prepareAttack(you, true);
  if (!incoming && you.swing && keys.has("z") && !you.tip)
    you.power = clamp(you.power + dt / 0.6, 0, 1);
  blockStep(you);
  blockStep(ai);
  move(you, dt, !incoming);
  move(ai, dt, incoming);
  if (b.magic && Math.random() < dt * 85) {
    particles.push({
      x: b.x,
      y: b.y + (Math.random() - 0.5) * 34,
      vx: -b.vx * 0.12,
      vy: Math.random() * 110 - 75,
      life: 0.32,
      color:
        Math.random() < 0.5 ? colors[b.last] : b.last ? "#ffde47" : "#ffffff",
    });
  }
  if ((b.x - 640) * facing(team[b.last]) > 0) {
    if (b.gust) b.vx += b.gust * dt;
    if (b.flame) {
      b.vx *= b.flame;
      b.vy *= b.flame;
      b.flame = 0;
    }
  }
  advance(dt);
  if (b.x < radius || b.x > 1280 - radius) {
    b.x = clamp(b.x, radius, 1280 - radius);
    b.vx *= -0.66;
    b.gust = 0;
  }
  // The tape has a round edge. A grazing shot can roll over it.
  const dx = b.x - 640,
    dy = Math.min(0, b.y - 387);
  const distance = Math.hypot(dx, dy);
  if (distance < radius + 4 && distance > 0) {
    const nx = dx / distance,
      ny = dy / distance;
    const normal = b.vx * nx + b.vy * ny;
    b.x += nx * (radius + 4 - distance);
    b.y += ny * (radius + 4 - distance);
    if (normal < 0) {
      b.vx -= 1.36 * normal * nx;
      b.vy -= 1.36 * normal * ny;
      b.gust = 0;
      if (normal < -60) {
        tape = 0.43;
        ensemble?.effect("net");
        tone(155, 0.13, 0.09, "triangle", 70);
        trail = [];
      }
    }
  }
  const p = incoming ? ai : you;
  if (
    p.guard &&
    p.h > 36 &&
    b.spiked &&
    (incoming ? b.x > 651 : b.x < 629) &&
    b.y < 355 &&
    touches(p)
  ) {
    strike(p, false, true);
    return;
  }
  const attack = p.h > 40 && p.swing > 0;
  if (
    (attack || p.reach) &&
    b.vy > 0 &&
    (incoming ? b.x > 652 : b.x < 628) &&
    touches(p)
  ) {
    strike(p, attack);
    return;
  }
  if (b.y >= ground) {
    b.y = ground;
    b.vy = -Math.abs(b.vy) * 0.38;
    b.vx *= 0.22;
    trail = [];
    b.magic = false;
    point(b.x < 640 ? 1 : 0);
  }
}
function oval(x, y, w, h, fill, angle = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
  c.fill();
}
function line(x, y, X, Y, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
function label(t, x, y, size, color = "#fff") {
  c.font = size + "px Kanit";
  c.fillStyle = color;
  c.textAlign = "center";
  c.fillText(t, x, y);
}
function court() {
  const white = "#fffde6ed";
  line(85, 551, 1195, 551, white, 3);
  line(-20, 659, 1300, 659, white, 5);
  for (let x of [-1, 1]) {
    line(640 + x * 555, 551, 640 + x * 670, 659, white, 5);
    line(640 + x * 182, 551, 640 + x * 216, 659, white, 4);
  }
  line(620, 551, 659, 659, white, 5);
  line(657, 643, 548, 660, "#64383155", 10);
  c.save();
  if (tape && !reduced) {
    const q = tape * Math.sin((0.43 - tape) * 46);
    c.translate(639, 477);
    c.transform(1, 0, q * 0.27, 1 - Math.abs(q) * 0.21, 0, 0);
    c.translate(-639, -477);
  }
  for (let j = 0; j <= 8; j++)
    line(616, 372 + j * 11, 660, 402 + j * 12, "#102038cf", 1.8);
  for (let j = 0; j <= 8; j++)
    line(
      616 + j * 5.5,
      372 + j * 3.75,
      616 + j * 5.5,
      460 + j * 4.75,
      "#102038cc",
      1.5,
    );
  line(616, 460, 660, 498, white, 4);
  line(616, 372, 660, 402, "#15284b", 11);
  line(616, 371, 660, 401, "white", 8);
  c.restore();
  for (const [x, y, z, w] of [
    [616, 372, 552, 10],
    [660, 402, 644, 16],
  ]) {
    oval(x, z, 17, 4, "#65382766");
    line(x, y - 38, x, y + 12, "white", 4);
    for (let a = 0; a < 3; a++)
      line(x, y - 38 + a * 14, x, y - 31 + a * 14, "#ea4729", 4);
    line(x, y - 5, x, z, "#142444", w + 3);
    line(x, y - 4, x, z - 3, "#27579a", w);
    line(x - 2, y - 3, x - 2, z - 9, "#5089c8", w * 0.35);
    for (let h of [y + 8, z - 17])
      line(x - w / 2, h, x + w / 2, h, "#ffcb48", 6);
  }
}
function drawJointed(paint, x, width, height, ...parts) {
  const rest = new Path2D();
  rest.rect(x, 0, width, height);
  const masks = parts.map(([path]) => new Path2D(path));
  for (const mask of masks) rest.addPath(mask);
  c.save();
  c.clip(rest, "evenodd");
  paint();
  c.restore();
  parts.forEach(([, px, py, a], j) => {
    c.save();
    c.translate(px, py);
    c.rotate(a);
    c.translate(-px, -py);
    c.clip(masks[j]);
    paint();
    c.restore();
  });
}
// The reaction starts on landing, including after a diving save.
function drawReaction(p) {
  const win = p.i === server;
  const t = clamp(p.reaction / (p.reaction + delay), 0, 1);
  const peak = win ? t > 0.16 && t < 0.84 : t > 0.24 && t < 0.8;
  const col = (win ? 0 : 2) + Number(peak);
  const anchor = [184, 558, 931, 1321][col];
  const row = p.id ? 511 : 0;
  const base = p.i ? 498 : 500;
  const rise = smooth((t - 0.05) / 0.21);
  const settle = smooth((t - 0.72) / 0.22);
  const gesture = rise - settle;
  const hop = clamp((t - 0.16) / 0.34, 0, 1);
  const lift =
    win && !reduced
      ? 4 * hop * (1 - hop) * (stats.streak >= 3 ? 30 : p.i ? 21 : 15)
      : 0;
  oval(p.x - 10, floor, 60 - lift * 0.55, 8, "#6b392e55");
  oval(p.x, floor, 40 - lift * 0.4, 5, "#54243455");
  c.save();
  c.translate(p.x, floor - lift);
  c.scale(facing(p) * 0.396, 0.396);
  if (!reduced) {
    if (win) {
      const bend =
        Math.sin(Math.PI * clamp(t / 0.16, 0, 1)) +
        0.58 * Math.sin(Math.PI * clamp((t - 0.5) / 0.14, 0, 1));
      c.scale(1, 1 - 0.085 * bend);
    } else {
      // Lower the shoulders and breathe out while the feet stay planted.
      const slump = smooth(t / 0.46) - smooth((t - 0.63) / 0.37);
      c.scale(1, 1 - (rally >= 9 ? 0.18 : 0.095) * slump);
    }
  }
  c.translate(-anchor, -base);
  const draw = () =>
    c.drawImage(reactions, 384 * col, row, 384, 507, 384 * col, 0, 384, 507);
  if (peak && !reduced) {
    if (win) {
      const angle =
        1.2 * (1 - gesture) -
        0.09 * Math.sin(Math.PI * clamp((t - 0.26) / 0.17, 0, 1));
      drawJointed(draw, 384, 384, 507, [
        "M599 10 L622 0 H699 V132 L622 126 Q583 133 599 99Z",
        605,
        118,
        angle,
      ]);
    } else {
      const bow = 0.18 * Math.sin((Math.PI * (t - 0.24)) / 0.56);
      drawJointed(draw, 1152, 384, 507, [
        "M1270 100 H1500 V244 L1405 224 L1378 166 L1260 184Z",
        1387,
        186,
        bow,
      ]);
    }
  } else draw();
  c.restore();
  if (win && !reduced) {
    const pulse = clamp((t - 0.22) / 0.42, 0, 1);
    c.save();
    c.globalAlpha = Math.sin(Math.PI * pulse);
    for (let j = 0; j < 5; j++) {
      const a = -2.7 + j * 0.57;
      const x = p.x + facing(p) * (39 + Math.cos(a) * (21 + 29 * pulse)),
        y = floor - 198 - lift + Math.sin(a) * (20 + 20 * pulse);
      line(
        x,
        y,
        x + facing(p) * Math.cos(a) * 10,
        y + Math.sin(a) * 10,
        j % 2 ? "#fff" : "#ffda54",
        3,
      );
    }
    c.restore();
  }
}
// The unmirrored sheet shows Sora winding up with her right elbow back.
// Keep the guide arm behind the body and drive the open hand to the collision segment.
function rightArm(a) {
  const reach = smooth((a + 0.94) / 0.77);
  const wx = 1374 + 88 * Math.cos(a) + 69 * Math.sin(a),
    wy = 120 + 88 * Math.sin(a) - 69 * Math.cos(a);
  const ex = 1217 + (wx - 1144) * reach * 0.57,
    ey = 190 + (wy - 221) * reach * 0.55 - 75 * Math.sin(reach * Math.PI);
  const hx = 1250 + (wx - 1250) * reach,
    hy = 134 + (wy - 134) * reach;
  return { reach, ex, ey, hx, hy };
}
function soraSpike(p, paint) {
  const a = armAngle(p),
    { reach, ex, ey, hx, hy } = rightArm(a);
  const guide = new Path2D(
    "M1336 122 L1344 96 L1380 0 H1530 V133 L1390 139 L1376 154Z",
  );
  const bent = new Path2D(
    "M1182 112 L1281 112 L1279 137 L1311 143 L1309 169 L1270 202 L1182 220Z",
  );
  const leg = new Path2D(
    "M1182 240 H1272 L1351 352 Q1352 392 1329 401 L1182 398Z",
  );
  function part(mask, x, y, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.translate(-x, -y);
    c.clip(mask);
    paint();
    c.restore();
  }
  oval(1360, 133, 25, 20, "#d8d5ea");
  part(guide, 1368, 125, 1.48 * reach);
  part(leg, 1327, 366, 0.16 * Math.sin(p.h * 0.024));
  const body = new Path2D();
  body.rect(1181, 0, 349, 504);
  for (const mask of [guide, bent, leg]) body.addPath(mask);
  c.save();
  c.clip(body, "evenodd");
  paint();
  c.restore();
  c.save();
  c.lineCap = "round";
  for (const [color, d] of [
    ["#391d2b", 3],
    ["#d88955", 0],
    ["#ffcd95", -7],
  ]) {
    line(1294, 160, ex, ey, color, 29 + d);
    line(ex, ey, hx, hy, color, 23 + d);
  }
  c.translate(hx, hy);
  c.rotate(a);
  c.translate(-1462, -51);
  c.clip(new Path2D("M1444 52 L1461 27 L1528 4 V58 L1454 68Z"));
  paint();
  c.restore();
  c.save();
  c.translate(1294, 160);
  c.rotate(Math.atan2(ey - 160, ex - 1294) - Math.PI);
  c.fillStyle = "#ede9f4";
  c.strokeStyle = "#392b42";
  c.lineWidth = 2;
  const sleeve = new Path2D("M14 -15 Q-6 -37 -46 -19 L-40 20 Q-3 28 12 13Z");
  c.fill(sleeve);
  c.stroke(sleeve);
  c.fillStyle = "#bcb6d2";
  c.fill(new Path2D("M-41 18 L-43 3 L-20 9 L-32 0 L10 12 Q-3 25 -41 18"));
  c.restore();
}
function athlete(p) {
  if (specialPose(p)) return;
  if (phase === "point" && p.reaction > 0) {
    if (team[server].score < 7 || delay > 0.55) return drawReaction(p);
    c.save();
    c.translate(p.x, floor);
    c.scale(facing(p) * scale, scale);
    const bow = Math.sin((Math.PI * delay) / 0.55);
    c.transform(1, 0, -0.24 * bow, 1 - 0.23 * bow, 0, 0);
    c.drawImage(sheet, 18, p.id * 512, 309, 504, -158, -496, 309, 504);
    c.restore();
    return;
  }
  if (drawNetPlay(p)) return;
  if (p.dive && drawDive(p)) return;
  const i = p.i,
    s = p.dive?.dir ?? facing(p);
  const running = Math.abs(p.run) > 54,
    air = p.h > 0;
  const frame = air ? 3 : p.hit === "pass" || p.reach ? 2 : running ? 1 : 0;
  const [x, width, anchor] = [
    [18, 309, 176],
    [338, 383, 531],
    [722, 417, 926],
    [1181, 349, 1354],
  ][frame];
  oval(p.x - 15, floor, 72 - p.h * 0.1, 9, "#6b392e55");
  if (frame === 1 && runner.naturalWidth) return stridePose(p);
  oval(p.x, floor, 48, 5, "#54243455");
  c.save();
  c.translate(p.x, floor - p.h);
  if (!reduced && impact?.repel && ball.last === i && impact.age < 0.26) {
    const kick = Math.sin((Math.PI * impact.age) / 0.26);
    c.transform(1, 0, s * 0.1 * kick, 1 - 0.08 * kick, 0, 0);
  }
  if (frame === 0 && p.brake)
    c.transform(
      1,
      0,
      -s * 0.095 * Math.sin((Math.PI * p.brake) / 0.16),
      1,
      0,
      0,
    );
  c.scale(s * scale, scale);
  const cycle = Math.sin(p.stride);
  if (frame === 1)
    c.transform(
      1,
      0,
      -0.055 * Math.cos(p.stride),
      1 - 0.035 * Math.abs(cycle),
      0,
      0,
    );
  if (frame === 0)
    c.scale(1, idleStretch(p) - 0.12 * Math.sin((Math.PI * p.land) / 0.16));
  if (frame === 1) {
    const angle = -0.23 * (cycle + 1);
    const foot = 305 - 137 * Math.sin(angle) + 175 * Math.cos(angle);
    c.translate(0, 491 - foot - 8 * (1 - cycle * cycle));
  }
  if (frame === 3 && p.h < 40) c.translate(0, 89 * (1 - smooth(p.h / 40)));
  if (frame === 0 && (p.approach || p.crouch)) {
    const remaining = p.approach ? p.approach.left : p.crouch;
    c.scale(1, 1 - 0.095 * smooth(1 - remaining / 0.095));
  }
  c.translate(-anchor, -496);
  const dy = p.id ? 512 : 0;
  // Clip the moving limb at its joint. Draw the sleeve over the pivot.
  function paint() {
    c.drawImage(sheet, x, dy, width, 504, x, 0, width, 504);
  }
  const articulated = (...parts) => drawJointed(paint, x, width, 504, ...parts);
  if (frame === 3 && !p.guard && !p.tip) {
    // Pivot the torso around the striking shoulder. Preserve the palm's contact frame.
    const twist = 0.085 * smooth((p.until - 0.08) / 0.12) * smooth(p.h / 115);
    if (!p.follow) {
      c.translate(1374, 120);
      c.rotate(twist);
      c.translate(-1374, -120);
    }
  }
  if (frame === 3 && !p.id) soraSpike(p, paint);
  else if (frame === 3) {
    articulated(
      [
        "M1352 103 L1340 0 H1530 V141 L1396 135 Q1360 153 1352 103Z",
        1374,
        120,
        armAngle(p),
      ],
      [
        "M1182 240 H1272 L1351 352 Q1352 392 1329 401 L1182 398Z",
        1327,
        366,
        0.16 * Math.sin(p.h * 0.024),
      ],
    );
  } else if (frame === 2) {
    articulated([
      "M993 272 L1019 246 L1060 230 L1139 289 V390 H1081 L1013 300Z",
      1024,
      280,
      armAngle(p),
    ]);
  } else if (frame === 1) {
    articulated(
      [
        "M480 255 L547 295 L471 386 L441 500 H339 V365 L439 353Z",
        506,
        305,
        -0.23 * (cycle + 1),
      ],
      [
        "M566 375 L611 319 Q636 303 662 343 L625 391 L598 461 H494 V412Z",
        634,
        338,
        -0.39 * (cycle + 1) + 0.09 * Math.cos(p.stride),
      ],
      [
        "M380 118 H561 L542 185 L525 200 L454 249 H380Z",
        541,
        162,
        -0.23 * (cycle + 1),
      ],
    );
  } else {
    const look = p.gaze * 0.26;
    c.save();
    const neck = new Path2D(
      "M107 48 H312 V201 L266 213 L218 172 L199 147 H107Z",
    );
    const rest = new Path2D();
    rest.rect(18, 0, 309, 504);
    rest.addPath(neck);
    c.clip(rest, "evenodd");
    const flutter =
      (reduced ? 0 : 0.044 + 0.08 * weather + (ball.magic ? 0.06 : 0)) *
      Math.sin(clock * 8 + i);
    articulated([
      "M102 199 L143 215 L129 245 L145 261 L102 263Z",
      139,
      230,
      flutter,
    ]);
    c.restore();
    c.save();
    c.translate(238, 176);
    c.rotate(look);
    c.translate(-238, -176);
    c.save();
    c.clip(neck);
    if (!p.id)
      articulated([
        "M110 76 H195 L214 129 L183 154 H110Z",
        190,
        130,
        (0.08 + 0.14 * weather) * Math.sin(clock * 6),
      ]);
    else paint();
    c.restore();
    if ((clock + p.i * 1.35) % 3.52 < 0.11) {
      const y = i ? 130 : 131;
      oval(264, y, 8, 6, "#efb182");
      line(257, y, 270, y + 1, "#432132", 2.5);
    }
    c.restore();
  }
  c.restore();
}
function serveLabel(p) {
  const i = p.i;
  if (phase === "serve") {
    const y = 411 + 3 * Math.sin(clock * 3 + i);
    c.fillStyle = "#0c203cf5";
    c.beginPath();
    c.roundRect(p.x - 36, y - 25, 72, 29, 9);
    c.fill();
    label(i ? "IA" : "VOUS", p.x, y - 5, 18, colors[i]);
    c.fillStyle = colors[i];
    c.beginPath();
    c.moveTo(p.x - 7, y + 9);
    c.lineTo(p.x + 7, y + 9);
    c.lineTo(p.x, y + 17);
    c.fill();
  }
}
// Orthographic projection of a spinning sphere. The light stays in world space.
// Cache a rotation cycle so each frame only costs a drawImage after warm-up.
const textures = new Map();
function ballSurface(spin) {
  const tau = 2 * Math.PI;
  const index = ((Math.round((spin * 120) / tau) % 120) + 120) % 120;
  if (textures.has(index)) return textures.get(index);
  const tex = document.createElement("canvas");
  const n = (tex.width = tex.height = 80);
  const ctx = tex.getContext("2d"),
    pixels = ctx.createImageData(n, n);
  const a = (index * tau) / 120,
    cs = Math.cos(a),
    sn = Math.sin(a);
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++) {
      const x = ((col + 0.5) * 2) / n - 1,
        y = ((row + 0.5) * 2) / n - 1;
      const r = x * x + y * y;
      if (r > 1) continue;
      const z = Math.sqrt(1 - r);
      const u = cs * x + sn * z,
        v = cs * z - sn * x;
      const latitude = 0.8 * y + 0.6 * v;
      const phase =
        (3 * (Math.atan2(u, 0.8 * v - 0.6 * y) + latitude * 0.83)) / tau;
      const panel = phase - Math.floor(phase);
      const seam = Math.min(
        panel,
        1 - panel,
        Math.abs(panel - 0.34),
        Math.abs(panel - 0.65),
      );
      const rgb =
        panel < 0.34
          ? [255, 206, 27]
          : panel < 0.65
            ? [31, 97, 195]
            : [255, 255, 248];
      const light = 0.56 + 0.47 * Math.max(0, -0.43 * x - 0.64 * y + 0.63 * z);
      const shine = 105 * Math.max(0, -0.32 * x - 0.43 * y + 0.844 * z) ** 34;
      const shade =
        light *
        (0.67 + 0.33 * smooth(seam / 0.028)) *
        (0.36 + 0.64 * smooth((1 - r) * 9));
      const offset = (row * n + col) * 4;
      for (let j = 0; j < 3; j++)
        pixels.data[offset + j] =
          rgb[j] * shade + shine + (j === 2 ? 18 : 0) * (1 - light);
      pixels.data[offset + 3] = 255 * smooth((1 - r) * 21);
    }
  ctx.putImageData(pixels, 0, 0);
  textures.set(index, tex);
  return tex;
}

const reduced = window.matchMedia?.(
  "(prefers-reduced-motion: reduce)",
)?.matches;
function camera() {
  if (reduced) return;
  let weight = 0,
    amount = 0,
    cx = 0,
    cy = 0;
  for (const shot of shots) {
    const power = shot.kind !== "smash";
    const k =
      smooth(shot.age / 0.13) *
      (1 - smooth((shot.age - 0.13) / (power ? 0.54 : 0.38)));
    const strength =
      k *
      (shot.kind === "ultimate"
        ? 0.46
        : shot.kind === "perfect"
          ? 0.4
          : shot.kind === "save"
            ? 0.36
            : power
              ? 0.31
              : 0.21);
    const follow = 0.78 * smooth(shot.age / 0.46);
    cx += strength * (shot.x + (ball.x - shot.x) * follow);
    cy += strength * (shot.y + (ball.y - shot.y) * follow);
    weight += strength;
    amount = Math.max(amount, strength);
  }
  if (!weight) {
    const p = team[phase === "point" ? server : 1 - ball.last];
    const z =
      phase === "point"
        ? 0.115 * smooth(aftermath / 0.38) * smooth(delay / 0.43)
        : phase === "play"
          ? 0.028 + 0.032 * smooth(p.h / 165)
          : 0;
    c.translate(
      -z * clamp(p.x + p.v * 0.14, 0, 1280),
      -z * clamp(ball.y + 40, 0, 720),
    );
    c.scale(1 + z, 1 + z);
    return;
  }
  // Blend focal points when a power follows a smash, keeping the ball in frame.
  const pivotX = clamp((2 * cx) / weight - 640, 0, 1280);
  const pivotY = clamp((1.4 * cy) / weight - 144, 0, 720);
  const left = clamp(55 - ball.x * (1 + amount), -1280 * amount, 0);
  const right = clamp(1225 - ball.x * (1 + amount), -1280 * amount, 0);
  const bottom = clamp(632 - ball.y * (1 + amount), -720 * amount, 0);
  c.translate(
    clamp(-pivotX * amount, left, right),
    Math.min(bottom, -pivotY * amount),
  );
  c.scale(1 + amount, 1 + amount);
}
function shockwaves() {
  for (const { age, x, y, kind } of shots) {
    const wind = kind === "wind",
      fire = kind === "fire";
    const t = age / (wind ? 0.62 : 0.44);
    if (t >= 1) continue;
    const color =
      kind === "ultimate"
        ? colors[x < 640 ? 0 : 1]
        : fire
          ? "#ff6428"
          : wind
            ? "#42ffe3"
            : "#ffe076";
    c.save();
    c.translate(x, y);
    c.globalAlpha = (1 - t) ** 2 * (reduced ? 0.24 : 0.84);
    c.globalCompositeOperation = "lighter";
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 155);
    glow.addColorStop(0, "#fff9cf");
    glow.addColorStop(0.28, color + "98");
    glow.addColorStop(1, color + "00");
    oval(0, 0, 155, 155, glow);
    c.globalCompositeOperation = "source-over";
    const radius = 24 + (kind === "ultimate" ? 275 : 160) * (1 - (1 - t) ** 2);
    c.rotate(wind ? t * 4 : fire ? -0.45 : 0.35);
    if (!wind && !reduced) {
      for (let i = 0; i < 24; i++) {
        c.rotate(Math.PI / 12);
        const length = (i % 3 === 0 ? 135 : 56) + 30 * Math.sin(i * 31);
        c.fillStyle = i % 2 ? color : "#fffed8";
        c.beginPath();
        c.moveTo(radius * 0.55, -3);
        c.lineTo(radius + length, 0);
        c.lineTo(radius * 0.55, 3);
        c.fill();
      }
    }
    for (let i = 0; i < 3; i++) {
      c.rotate(2.094);
      c.strokeStyle = i === 1 ? "white" : color;
      c.lineWidth = (1 - t) * (wind ? 9 : 5);
      c.beginPath();
      c.ellipse(0, 0, radius, radius * (wind ? 0.56 : 0.94), 0, -0.6, 1.3);
      c.stroke();
    }
    c.restore();
  }
}
function wake(b) {
  const fire = team[b.last].id === 1;
  const power = b.magic;
  const spike = impact?.smash && impact.age < 0.42;
  const charged = phase === "play" && weather > 0;
  if (!power && !spike && !charged) return;
  c.save();
  c.translate(b.x, b.y);
  c.rotate(Math.atan2(b.vy, b.vx));
  const len =
    Math.min(1, (impact?.age ?? 1) / 0.135) * (power ? 184 : 97 + 60 * weather);
  const color = power || charged ? colors[b.last] : "#ffdc54";
  c.globalAlpha = power
    ? 0.94
    : Math.max(
        charged ? weather * 0.8 : 0,
        spike ? 1 - smooth(impact.age / 0.42) : 0,
      );
  const g = c.createLinearGradient(-len, 0, 0, 0);
  g.addColorStop(0, color + "00");
  g.addColorStop(0.63, color);
  g.addColorStop(1, "#fffed3");
  c.fillStyle = g;
  c.shadowColor = color;
  c.shadowBlur = 12;
  for (let j = -1; j <= 1; j++) {
    const wave = Math.sin(clock * 23 + j * 7);
    const tip = j * 17 + wave * (fire ? 22 : 35);
    c.beginPath();
    c.moveTo(2, j * 14);
    c.bezierCurveTo(
      -len * 0.34,
      j * 38 + wave * 13,
      -len * 0.7,
      -tip,
      -len * (1 - 0.18 * Math.abs(j)),
      tip,
    );
    c.quadraticCurveTo(-len * 0.55, j * 9 - wave * 20, 0, j * 7);
    c.fill();
  }
  c.shadowBlur = 0;
  if (power && !fire) {
    for (let j = 0; j < 3; j++) {
      const f = (clock * 3 + j / 3) % 1;
      c.strokeStyle = "rgba(225,255,255," + (1 - f) + ")";
      c.lineWidth = 2.8;
      c.beginPath();
      c.ellipse(-len * f, 0, 7 + 9 * f, 17 + 23 * f, 0.25, -1.7, 3.8);
      c.stroke();
    }
  }
  c.restore();
}

function volleyball() {
  const b = ball;
  const low = clamp(b.y / floor, 0, 1);
  oval(
    b.x,
    610,
    radius * (1.34 - 0.44 * low),
    3 + low,
    "rgba(74,38,25," + (0.12 + 0.32 * low) + ")",
  );
  if (phase === "play") {
    let lastX = b.x,
      lastY = b.y;
    c.lineCap = "round";
    for (const [x, y, at] of trail) {
      const f = 1 - (clock - at) / (b.magic ? 0.16 : 0.11);
      if (f <= 0) break;
      c.globalAlpha = f * (b.magic ? 0.66 : 0.38);
      line(lastX, lastY, x, y, b.magic ? colors[b.last] : "#fff9df", f * 22);
      lastX = x;
      lastY = y;
    }
    c.globalAlpha = 1;
    c.lineCap = "butt";
  }
  if (impact && impact.age < 0.2) {
    const t = impact.age / 0.2;
    c.save();
    c.globalAlpha = (1 - t) ** 2;
    c.lineWidth = 4 * (1 - t);
    c.strokeStyle = impact.color;
    c.beginPath();
    c.arc(
      impact.x,
      impact.y,
      21 + t * (impact.smash ? 82 : 48),
      0,
      2 * Math.PI,
    );
    c.stroke();
    c.restore();
  }
  if (phase === "play") wake(b);
  c.save();
  c.translate(b.x, b.y);
  if (impact && impact.age < 0.085) {
    const squash =
      (impact.smash ? 0.21 : 0.14) * (1 - smooth(impact.age / 0.085));
    const angle = Math.atan2(b.vy, b.vx);
    c.rotate(angle);
    c.scale(1 - squash, 1 + squash * 0.76);
    c.rotate(-angle);
  }
  const size = radius * (0.94 + 0.06 * low);
  c.shadowColor = b.magic ? colors[b.last] : "#0b1c42";
  c.shadowBlur = b.magic ? 21 : 5;
  c.drawImage(ballSurface(b.spin), -size, -size, size * 2, size * 2);
  c.restore();
}
const petals = Array.from({ length: 63 }, () => [
  Math.random() * 1340,
  Math.random() * 720,
  Math.random() * 4 + 1,
]);
function rallyEffects() {
  const p = team[0],
    heat = intensity();
  if (heat && !reduced) {
    c.save();
    c.globalAlpha = heat * 0.36;
    for (let j = 0; j < 20; j++) {
      const x = (j * 173 + clock * 310) % 1340;
      const y = 600 - ((clock * 84 + j * 51) % 355);
      line(x, y, x - 13, y + 4, "#fff0aa", 2.4);
    }
    c.restore();
  }
  if (
    ball.last === 0 &&
    p.x >= 475 &&
    !p.guard &&
    !p.h &&
    team[1].approach?.time < 0.57
  ) {
    c.fillStyle = "#102549ee";
    c.beginPath();
    c.roundRect(p.x - 78, 394, 156, 32, 12);
    c.fill();
    label("ESPACE · CONTRE", p.x, 416, 17, "#ffdc61");
  }
  if (ball.last !== 1 || p.dive || p.guard) return;
  const t = p.approach?.time ?? intercept(p, false);
  const cue = t > 0 && t < perfectWindow + 0.02 && !p.tip;
  if (!cue && !p.power) return;
  c.save();
  c.lineCap = "round";
  c.shadowColor = "#102549";
  c.shadowBlur = 6;
  if (cue) {
    c.strokeStyle = "#ffe15a";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(ball.x, ball.y, 24 + t * 50, 0, Math.PI * 2);
    c.stroke();
  }
  if (p.power && !p.tip) {
    const y = floor - p.h - 226;
    line(p.x - 32, y, p.x + 32, y, "#102549", 8);
    line(
      p.x - 32,
      y,
      p.x - 32 + 64 * p.power,
      y,
      p.power > 0.98 ? "#ffdb42" : "#69fff1",
      5,
    );
  }
  c.restore();
}
function rallyHud() {
  const pos = c.getTransform().transformPoint({ x: ball.x, y: ball.y });
  if (pos.y / detail < 220 && pos.x / detail > 410 && pos.x / detail < 870)
    return;
  c.save();
  c.setTransform(detail, 0, 0, detail, 0, 0);
  const p = team[0];
  if (rally >= 3 || finalRally) {
    const heat = intensity();
    c.fillStyle = "#0a1c39e8";
    c.beginPath();
    c.roundRect(498, 116, 284, 29, 14);
    c.fill();
    label(
      (finalRally
        ? "DERNIER SOUFFLE · "
        : ["", "TENSION · ", "DÉCHAÎNEMENT · ", "ÉVEIL · "][stage()]) +
        rally +
        (rally === 1 ? " FRAPPE" : " FRAPPES"),
      640,
      136,
      18,
      heat > 0.6 ? "#ffd655" : "#fff",
    );
    for (const side of [-1, 1])
      for (let j = 0; j < Math.ceil(heat * 4); j++) {
        const x = 640 + side * (120 + j * 5);
        line(x, 125, x - 3, 135, "#ffbd42", 3);
      }
  }
  const status = p.tip
    ? "FEINTE"
    : p.guard
      ? "CONTRE"
      : p.boost
        ? "SMASH +"
        : null;
  if (status) {
    c.fillStyle = "#0a1c39e8";
    c.beginPath();
    c.roundRect(446, 92, 98, 26, 10);
    c.fill();
    label(status, 495, 111, 16, "#ffe273");
  }
  if (feedback && feedback.age < 0.84) {
    const t = feedback.age;
    c.globalAlpha = 1 - smooth((t - 0.53) / 0.31);
    c.shadowColor = "#102549";
    c.shadowBlur = 7;
    c.shadowOffsetY = 3;
    const y = 190 - (reduced ? 0 : 14 * smooth(t / 0.25));
    const size =
      32 + (reduced ? 0 : 6 * Math.sin(Math.PI * clamp(t / 0.2, 0, 1)));
    c.font = size + "px Kanit";
    c.textAlign = "center";
    c.strokeStyle = "#0d2243";
    c.lineWidth = 6;
    c.lineJoin = "round";
    ink(640, y - 10, feedback.text.length * 21 + 78, 50, "#0a1e39b2");
    c.strokeText(feedback.text, 640, y);
    label(feedback.text, 640, y, size, feedback.color);
  }
  c.restore();
}

function render() {
  c.setTransform(detail, 0, 0, detail, 0, 0);
  c.clearRect(0, 0, 1280, 720);
  camera();
  horizon();
  if (!matchConfig.venue || matchConfig.venue === 4)
    for (let j = 0; j < 35; j++) {
      const x = 537 + ((j * 73) % 220),
        y = 403 + ((j * 17) % 62);
      line(
        x,
        y,
        x + 6,
        y,
        "rgba(255,255,255," + Math.max(0, Math.sin(clock * 4 + j)) + ")",
        1.7,
      );
    }
  sky();
  weatherFX();
  court();
  if (
    phase === "play" &&
    ball.last === 1 &&
    ball.vy > -480 &&
    !team[0].h &&
    !team[0].dive
  ) {
    const t = intercept(team[0], false),
      x = team[0].approach?.x ?? footTarget(team[0], t);
    if (t > 0 && x > 18 && x < 588) {
      c.save();
      c.globalAlpha = smooth(t / 0.12) * 0.88;
      const color = Math.abs(x - team[0].x) < 105 ? "#65fff1" : "#fff7dd";
      for (const d of [-1, 1]) {
        line(x + d * 21, 622, x + d * 9, 622, "#14314e", 6);
        line(x + d * 21, 621, x + d * 9, 621, color, 3);
      }
      c.restore();
    }
  }
  shockwaves();
  team.forEach(aura);
  team.forEach(elementFX);
  summon();
  for (const p of team) {
    shadow(p);
    c.save();
    if (weather > 0.3 || ball.magic || daylight > 0.3) {
      c.shadowColor = weather > 0.3 || ball.magic ? colors[p.i] : "#ffd694";
      c.shadowBlur = 6 + weather * 6;
      c.shadowOffsetX = daylight * 3;
    }
    athlete(p);
    serveLabel(p);
    c.restore();
    dust(p);
  }
  energy();
  for (const a of particles)
    line(a.x, a.y, a.x - a.vx * 0.04, a.y - a.vy * 0.04, a.color, a.life * 6);

  if (!matchConfig.venue || matchConfig.venue === 3)
    for (const [u, v, r] of petals) {
      let x =
          ((u + (reduced ? 0 : gustTime * 320) + clock * (27 + r * 11)) %
            1340) -
          30,
        y = (v + clock * (13 + r * 4) + 19 * Math.sin(u + clock * 2)) % 720;
      if (!reduced && phase === "play") {
        const dx = x - ball.x,
          dy = y - ball.y,
          d = Math.hypot(dx, dy);
        const force = smooth(1 - d / (ball.magic ? 210 : 108));
        x += force * ball.vx * 0.052;
        y += force * dy * 0.8;
      }
      oval(
        x,
        y,
        r * 1.35,
        r * (0.27 + 0.34 * Math.abs(Math.sin(v + clock * 3))),
        r > 3 ? "#ffc6d9ee" : "#fff6eff0",
        Math.sin(clock + v),
      );
    }
  if (phase === "play") rallyEffects();
  volleyball();
  if (matchConfig.venue === 0 || matchConfig.venue === 3) grass();
  expressions();
  flowHud();
  cutIn();
  if (phase === "play") rallyHud();
  if (phase === "point" || (phase === "serve" && server)) {
    ink(640, 245, phase === "point" ? 350 : 300, 76, "#102145c9");
    c.shadowBlur = 8;
    c.shadowColor = "#12294a";
    c.shadowOffsetY = 3;
    label(
      phase === "point"
        ? notice
        : "SERVICE DE " + hero(team[1]).name.toUpperCase(),
      640,
      263,
      phase === "point" ? 52 : 29,
    );
    if (phase === "point" && rally >= 5) {
      label(
        stage() === 3
          ? "ÉCHANGE LÉGENDAIRE"
          : stage() === 2
            ? "DÉCHAÎNEMENT"
            : "ÉCHANGE INTENSE",
        640,
        307,
        28,
        "#ffdc75",
      );
      label(
        rally + " frappes · " + elapsed.toFixed(1).replace(".", ",") + " s",
        640,
        339,
        23,
      );
    }
    c.shadowBlur = c.shadowOffsetY = 0;
  }
  document
    .querySelectorAll("meter")
    .forEach((m, i) => (m.value = team[i].charge));
  document.querySelectorAll("[data-key]").forEach((e) => {
    const queued =
      e.dataset.key === "z" &&
      phase === "play" &&
      ball.last === 1 &&
      team[0].swing > 0;
    const diving = e.dataset.key === "a" && !!team[0].dive;
    e.classList.toggle("held", keys.has(e.dataset.key) || queued || diving);
    e.classList.toggle(
      "powered",
      e.dataset.key === "z" && team[0].wind && phase === "play",
    );
  });
}
let audio,
  musicBus,
  beat = 0,
  next = 0;
function tone(
  freq,
  duration,
  volume,
  type = "sine",
  end = null,
  offset = 0,
  output = audio?.destination,
) {
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime + offset,
    o = audio.createOscillator(),
    g = audio.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (end) o.frequency.exponentialRampToValueAtTime(end, t + duration);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(
    volume,
    t + Math.min(0.07, duration * 0.08),
  );
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(output);
  o.start(t);
  o.stop(t + duration);
}
function musicNote(freq, duration, volume, type, end, offset) {
  tone(freq, duration, volume, type, end, offset, musicBus);
}
function music() {
  if (!audio || audio.state !== "running" || paused) return;
  if (
    ensemble?.update(
      phase,
      paused,
      stage(),
      intensity(),
      (phase === "point" && aftermath < 0.48 && stage() >= 2) ||
        heartbeat > 0.48,
    )
  )
    return;
  if (!musicBus) {
    musicBus = audio.createGain();
    musicBus.connect(audio.destination);
  }
  const quiet =
    (phase === "point" && aftermath < 0.48 && stage() >= 2) || heartbeat > 0.48;
  const level = quiet ? 0.07 : 1;
  if (musicBus.quiet !== quiet) {
    musicBus.quiet = quiet;
    musicBus.gain.setTargetAtTime(level, audio.currentTime, 0.036);
  }
  if (quiet || audio.currentTime < next) return;
  const root = [50, 46, 53, 48][Math.floor(beat / 8) % 4],
    hz = (n) => 440 * 2 ** ((n - 69) / 12);
  if (beat % 8 === 0)
    for (let k of [0, 7, 12]) musicNote(hz(root + k), 3.7, 0.044, "triangle");
  const melody = [
    74, 76, 77, 81, 84, 81, 77, 76, 74, 69, 72, 74, 77, 76, 72, 69,
  ];
  if (beat % 2 === 0) musicNote(hz(melody[(beat / 2) % 16]), 1.75, 0.066);
  musicNote(
    hz(root + [12, 19, 24, 19, 26, 24, 19, 24][beat % 8]),
    0.62,
    0.038,
    "triangle",
  );
  if (beat % 4 === 0) musicNote(112, 0.48, 0.12, "sine", 45);
  beat++;
  if (intensity() > 0.25 && beat % 2 === 1)
    musicNote(170, 0.115, 0.07, "triangle", 55);
  if (intensity() > 0.6) musicNote(hz(root + 31), 0.23, 0.035, "sine");
  if (phase === "play" && stage() >= 2) {
    const note = hz(melody[Math.floor(beat / 2) % 16]);
    musicNote(note, 0.3, 0.031, "triangle", note * 1.01);
    if (stage() === 3) {
      musicNote(beat % 4 ? 128 : 189, 0.24, 0.11, "sine", 42, 0.08);
      musicNote(note * 1.5, 0.18, 0.022, "triangle", null, 0.08);
    }
  }
  next = audio.currentTime + 0.245 - intensity() * 0.081;
}
$("#sound").onclick = async () => {
  if (!audio) {
    if (!window.AudioContext) {
      $("#sound").disabled = true;
      return;
    }
    audio = new AudioContext();
    if (typeof soundtrack === "function") ensemble = soundtrack(audio);
    if (audio.state === "suspended") await audio.resume();
  } else if (audio.state === "running") await audio.suspend();
  else await audio.resume();
  const on = audio.state === "running";
  $("#sound").setAttribute(
    "aria-label",
    on ? "Couper le son" : "Activer le son",
  );
  $("#waves").setAttribute(
    "d",
    on ? "M16 9q3 3 0 6M19 6q6 6 0 12" : "m16 10 5 5m0-5-5 5",
  );
};
let last = 0,
  accumulator = 0;
const tick = 1 / 240;
function simulate(dt) {
  accumulator += dt;
  while (accumulator >= tick) {
    step(tick);
    accumulator -= tick;
  }
}
function loop(now) {
  const d = Math.min(0.08, (now - last) / 1000);
  if (!paused) budgetFrame(d);
  last = now;
  if (paused) return requestAnimationFrame(loop);
  simulate(d);
  render();
  music();
  requestAnimationFrame(loop);
}
restart();
