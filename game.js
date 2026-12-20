const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  c = canvas.getContext("2d");
const bg = new Image(),
  sheet = new Image();
bg.src = "coast.png";
sheet.src = "players.png";
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  keys = new Set();
const floor = 610,
  gravity = 930,
  colors = ["#45ffeb", "#ff7135"];
const player = (i) => ({
  i,
  x: i ? 971 : 309,
  h: 0,
  vy: 0,
  charge: 1,
  pose: 0,
  run: 0,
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
  paused = false,
  particles = [],
  trail = [],
  notice = "";
function setup(i) {
  server = i;
  phase = "serve";
  delay = 1.35;
  trail = [];
  slow = 0;
  team.forEach((p, j) =>
    Object.assign(p, player(j), { charge: p.charge, score: p.score }),
  );
  ball = {
    x: team[i].x + (i ? -85 : 85),
    y: 509,
    vx: 0,
    vy: 0,
    spin: 0,
    last: i,
    magic: false,
  };
  $("#serve").hidden = !!i;
}
function restart() {
  team = [player(0), player(1)];
  setup(0);
  panel(false);
  score();
}
function score() {
  document
    .querySelectorAll("b")
    .forEach((el, i) => (el.textContent = team[i].score));
}
function panel(show) {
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
    ? "Sora   " + team[0].score + " — " + team[1].score + "   Ren"
    : "Maintiens A près du ballon pour le renvoyer.<br>Z pour smasher en hauteur. ← et → pour viser.<br>Après ta frappe, E dévie le ballon loin de Ren.<br>La jauge orange annonce son smash de feu.";
  $("#resume").hidden = end;
  $("#reset").textContent = end ? "Rejouer" : "Recommencer";
}
$("#resume").onclick = () => panel(false);
$("#reset").onclick = restart;
$("#pause").onclick = () => panel(true);
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
window.onblur = () => {
  if (phase === "play") panel(true);
  keys.clear();
};
const direction = () =>
  Number(keys.has("arrowright")) - Number(keys.has("arrowleft"));
function press(k) {
  if (k === "escape") {
    if (phase !== "end") panel(!paused);
    return;
  }
  if (paused || keys.has(k)) return;
  keys.add(k);
  const p = team[0];
  if (phase === "serve" && !server && k === "a") {
    if (!audio) $("#sound").click();
    strike(p, false);
    return;
  }
  if (phase !== "play") return;
  if ((k === " " || k === "z") && !p.h) p.vy = 640;
  if (k === "z") p.swing = 0.72;
  if (k === "e" && p.charge >= 1 && ball.last === 0 && ball.y < 490) {
    p.charge = 0;
    ball.magic = true;
    const remaining =
      (Math.sqrt(ball.vy ** 2 + 2 * gravity * (588 - ball.y)) - ball.vy) /
      gravity;
    const landing = ball.x + ball.vx * remaining;
    const goal = landing < 960 ? 1190 : 750;
    const duration = Math.max(
      0.2,
      remaining - Math.max(0, (640 - ball.x) / ball.vx),
    );
    ball.gust = clamp((2 * (goal - landing)) / duration ** 2, -1250, 1250);
    burst(ball.x, ball.y, colors[0]);
    tone(720, 0.28, 0.1, "sine", 1250);
  }
}
window.onkeydown = (e) => {
  let k = e.key.toLowerCase();
  if (
    ["a", "z", "e", " ", "arrowright", "arrowleft", "escape"].includes(k) &&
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
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
document.querySelectorAll("[data-key]").forEach((el) => {
  const k = el.dataset.key;
  el.onpointerdown = (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    press(k);
  };
  el.onlostpointercapture = () => keys.delete(k);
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
function strike(p, smash) {
  const serving = phase === "serve";
  const b = ball,
    i = p.i,
    fire = i && smash && p.charge >= 1;
  const target = i
    ? 85 + Math.random() * 440
    : direction()
      ? 955 + direction() * 205
      : team[1].x > 965
        ? 805
        : 1080;
  let t = smash ? (fire ? 0.68 : 0.89) : 1.57;
  // Allow enough height to clear the tape on long shots.
  let f = (640 - b.x) / (target - b.x);
  if (f > 0 && f < 1 && b.y > 180)
    t = Math.max(
      t,
      Math.sqrt(
        Math.max(
          0,
          (2 * (b.y + (588 - b.y) * f - 363)) / (gravity * f * (1 - f)),
        ),
      ),
    );
  t = Math.min(t, 1.76);
  Object.assign(b, {
    vx: (target - b.x) / t,
    vy: (588 - b.y) / t - (gravity * t) / 2,
    last: i,
    magic: fire,
    gust: 0,
  });
  phase = "play";
  $("#serve").hidden = true;
  p.pose = 0.24;
  p.swing = 0;
  if (fire) p.charge = 0;
  if (smash) slow = 0.22;
  burst(b.x, b.y, smash ? colors[i] : "#fff3ae");
  tone(smash ? 220 : 350, 0.16, 0.22, "triangle", 55);
  // Ren commits to a landing position after reacting to the shot.
  if (!i) {
    team[1].think = 0.22 + Math.random() * 0.2;
    team[1].aim = target + (Math.random() - 0.5) * (serving ? 60 : 172);
    team[1].attack = Math.random() < 0.54 || team[1].charge === 1;
  }
}
function point(i) {
  team[i].score++;
  score();
  server = i;
  phase = "point";
  delay = 1.45;
  notice = (i ? "REN" : "SORA") + "  +1";
  burst(ball.x, ball.y, colors[i]);
  tone(i ? 196 : 523, 0.5, 0.13);
  tone(i ? 147 : 784, 0.45, 0.11, "sine", null, 0.12);
}
function step(dt) {
  if (paused) return;
  slow = Math.max(0, slow - dt);
  if (slow) dt *= 0.27;
  clock += dt;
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
    if ((delay -= dt) <= 0) {
      if (team[server].score === 7) {
        phase = "end";
        panel(true);
      } else setup(server);
    }
    return;
  }
  if (phase === "serve") {
    b.y = 506 + Math.sin(clock * 3) * 6;
    if (server && (delay -= dt) <= 0) strike(ai, false);
    return;
  }
  ai.think -= dt;
  const incoming = b.last === 0;
  let goal = incoming ? (ai.think > 0 ? ai.x : ai.aim) : 971;
  if (
    incoming &&
    ai.attack &&
    ai.think <= 0 &&
    b.vy > 0 &&
    b.y > 187 &&
    b.y < 300 &&
    Math.abs(ai.x - b.x) < 285 &&
    !ai.h
  )
    ai.vy = 595;
  for (const p of team) {
    const v = p.i ? clamp((goal - p.x) * 8, -268, 268) : direction() * 446;
    p.x = clamp(p.x + dt * v, p.i ? 700 : 62, p.i ? 1218 : 580);
    p.run = Math.abs(v) > 35 ? v : 0;
    p.h = Math.max(0, p.h + p.vy * dt);
    p.vy = p.h ? p.vy - 1050 * dt : 0;
    p.pose = Math.max(0, p.pose - dt);
    p.swing = Math.max(0, p.swing - dt);
  }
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
  if (b.gust && b.x > 640) b.vx += b.gust * dt;
  const prev = b.x;
  b.vy += gravity * dt;
  b.y += b.vy * dt;
  b.x += b.vx * dt;
  b.spin += b.vx * 0.008 * dt;
  if (b.x < 23 || b.x > 1257) {
    b.x = clamp(b.x, 23, 1257);
    b.vx *= -0.66;
    b.gust = 0;
  }
  if ((prev - 640) * (b.x - 640) <= 0 && b.y > 380 && prev !== 640) {
    b.x = prev;
    b.vx *= -0.25;
    b.vy = Math.abs(b.vy) * 0.38;
    b.gust = 0;
  }
  const p = incoming ? ai : you;
  if (
    b.vy > 0 &&
    Math.abs(b.x - p.x) < (p.i ? 94 : 112) &&
    (incoming ? b.x > 652 : b.x < 628)
  ) {
    const height = floor - p.h - b.y;
    if (p.h > 48 && (p.i ? ai.attack : p.swing) && height > 75 && height < 204)
      strike(p, true);
    else if ((p.i || keys.has("a")) && height < 123 && height > 15)
      strike(p, false);
  }
  if (b.y >= 588) {
    b.y = 588;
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
function athlete(p) {
  const i = p.i,
    s = i ? -1 : 1,
    run = p.run && !p.h && !p.pose,
    cycle = Math.sin(clock * 20);
  const frame = p.h
    ? 3
    : p.pose || (!i && keys.has("a") && phase === "play")
      ? 2
      : run && cycle > -0.3
        ? 1
        : 0;
  const [x, width, anchor] = [
    [18, 309, 158],
    [338, 383, 193],
    [722, 417, 204],
    [1181, 349, 173],
  ][frame];
  oval(p.x - 15, floor, 72 - p.h * 0.1, 9, "#6b392e55");
  oval(p.x, floor, 48, 5, "#54243455");
  c.save();
  c.translate(p.x, floor - p.h - (run ? Math.abs(cycle) * 8 : 0));
  c.scale(s * 0.408, 0.408);
  const dy = i ? 512 : 0;
  // Thin overlapping bands let the hair, headband and jersey flutter independently.
  for (let y = 0; y < 504; y += 6) {
    const wind =
      Math.sin(clock * 6 + y * 0.045 + i) *
      Math.max(0, 1 - Math.abs(y - 139) / 105) *
      5;
    const cloth =
      Math.sin(clock * 7 + y * 0.047) *
      Math.max(0, 1 - Math.abs(y - 251) / 55) *
      2;
    c.drawImage(
      sheet,
      x,
      dy + y,
      width,
      6,
      -anchor + wind + cloth,
      y - 496 + Math.sin(clock * 3 + i) * (1 - y / 504) * 9,
      width,
      6.9,
    );
  }
  c.restore();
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
function volleyball() {
  const b = ball;
  oval(b.x, 610, 23, 4, "#60342b55");
  if (!paused && phase === "play") {
    trail.unshift([b.x, b.y]);
    trail.length = Math.min(trail.length, 16);
    trail.forEach(([x, y], j) => {
      c.globalAlpha = (1 - j / 16) * 0.47;
      oval(x, y, 21 - j, 21 - j, b.magic ? colors[b.last] : "#fffbdc");
    });
    c.globalAlpha = 1;
  }
  if (b.magic && phase === "play") {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(Math.atan2(b.vy, b.vx));
    c.shadowColor = colors[b.last];
    c.shadowBlur = 10;
    for (let j = 0; j < 3; j++) {
      c.strokeStyle = j === 1 ? "#fffbd9" : colors[b.last];
      c.lineWidth = b.last ? 6 : 3;
      c.beginPath();
      c.moveTo(6, 23 * (j - 1));
      c.quadraticCurveTo(
        -40,
        Math.sin(clock * 20 + j) * 45,
        -85 - 17 * j,
        -18 * (j - 1),
      );
      c.stroke();
    }
    c.restore();
  }
  c.save();
  c.translate(b.x, b.y);
  c.rotate(b.spin - 0.38);
  c.shadowColor = b.magic ? colors[b.last] : "#0d1d45";
  c.shadowBlur = b.magic ? 34 : 7;
  oval(0, 0, 23, 23, "#102344");
  c.shadowBlur = 0;
  oval(0, 0, 21.5, 21.5, "white");
  for (const col of ["#ffcc1e", "#1754ac", "#ffcc1e"]) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(8, -6, 5, -21);
    c.arc(0, 0, 21.5, -1.336, -0.35);
    c.quadraticCurveTo(14, 3, 0, 0);
    c.fill();
    c.rotate((Math.PI * 2) / 3);
  }
  const shade = c.createRadialGradient(-7, -8, 3, 0, 0, 22);
  shade.addColorStop(0, "#ffffff60");
  shade.addColorStop(0.63, "#ffffff00");
  shade.addColorStop(1, "#0e184855");
  oval(0, 0, 22, 22, shade);
  c.restore();
}
const petals = Array.from({ length: 63 }, () => [
  Math.random() * 1340,
  Math.random() * 720,
  Math.random() * 4 + 1,
]);
function render() {
  c.setTransform(1.5, 0, 0, 1.5, 0, 0);
  const zoom = 1 + Math.sin((Math.PI * slow) / 0.22) * 0.055;
  c.translate(640, 360);
  c.scale(zoom, zoom);
  c.translate(-640, -360);
  c.drawImage(bg, 0, 0, 1280, 720);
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
  court();
  team.forEach(athlete);
  volleyball();
  for (const a of particles)
    line(a.x, a.y, a.x - a.vx * 0.04, a.y - a.vy * 0.04, a.color, a.life * 9);
  for (const [u, v, r] of petals) {
    let x = ((u + clock * (27 + r * 11)) % 1340) - 30,
      y = (v + clock * (13 + r * 4) + 19 * Math.sin(u + clock * 2)) % 720;
    oval(
      x,
      y,
      r * 1.35,
      r * (0.27 + 0.34 * Math.abs(Math.sin(v + clock * 3))),
      r > 3 ? "#ffc6d9ee" : "#fff6eff0",
      Math.sin(clock + v),
    );
  }
  if (phase === "point" || (phase === "serve" && server)) {
    c.shadowBlur = 8;
    c.shadowColor = "#12294a";
    c.shadowOffsetY = 3;
    label(
      phase === "point" ? notice : "SERVICE DE REN",
      640,
      263,
      phase === "point" ? 52 : 29,
    );
    c.shadowBlur = c.shadowOffsetY = 0;
  }
  document
    .querySelectorAll("meter")
    .forEach((m, i) => (m.value = team[i].charge));
  document
    .querySelectorAll("[data-key]")
    .forEach((e) => e.classList.toggle("held", keys.has(e.dataset.key)));
}
let audio,
  beat = 0,
  next = 0;
function tone(freq, duration, volume, type = "sine", end = null, offset = 0) {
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
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + duration);
}
function music() {
  if (!audio || audio.state !== "running" || paused || audio.currentTime < next)
    return;
  const root = [50, 46, 53, 48][Math.floor(beat / 8) % 4],
    hz = (n) => 440 * 2 ** ((n - 69) / 12);
  if (beat % 8 === 0)
    for (let k of [0, 7, 12]) tone(hz(root + k), 3.7, 0.044, "triangle");
  const melody = [
    74, 76, 77, 81, 84, 81, 77, 76, 74, 69, 72, 74, 77, 76, 72, 69,
  ];
  if (beat % 2 === 0) tone(hz(melody[(beat / 2) % 16]), 1.75, 0.066);
  tone(
    hz(root + [12, 19, 24, 19, 26, 24, 19, 24][beat % 8]),
    0.62,
    0.038,
    "triangle",
  );
  if (beat % 4 === 0) tone(112, 0.48, 0.12, "sine", 45);
  beat++;
  next = audio.currentTime + 0.245;
}
$("#sound").onclick = async () => {
  if (!audio) audio = new AudioContext();
  else if (audio.state === "running") await audio.suspend();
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
let last = 0;
function loop(now) {
  let d = Math.min(0.06, (now - last) / 1000);
  last = now;
  while (d > 0) {
    step(Math.min(d, 1 / 120));
    d -= 1 / 120;
  }
  render();
  music();
  requestAnimationFrame(loop);
}
restart();
Promise.all([sheet.decode(), bg.decode()]).then(() =>
  requestAnimationFrame(loop),
);
