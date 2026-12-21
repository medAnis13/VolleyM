const faces = new Image(),
  guardians = new Image();
faces.src = "faces.png";
guardians.src = "spirits.png";
let scenery = null,
  detail = 1.5;
function prepareArt() {
  const low = innerWidth < 1100 || navigator.hardwareConcurrency <= 4;
  detail = low ? 1 : 1.5;
  canvas.width = 1280 * detail;
  canvas.height = 720 * detail;
  try {
    scenery = coastRenderer($("#coast"), bg, low);
  } catch (e) {
    console.warn("Mode 2D", e);
  }
}
function horizon() {
  const m = c.getTransform(),
    t = reduced ? 0 : clock;
  const wind = reduced
    ? 0
    : weather * 0.55 + (ball.magic && !ball.last ? 0.65 : 0);
  const fade = reduced
    ? 0
    : Math.max(
        0,
        ...shots.map((s) =>
          s.kind === "ultimate" ? 1 - smooth(s.age / 0.34) : 0,
        ),
      );
  let gpu = false;
  if (scenery)
    try {
      gpu = scenery(
        { a: m.a / detail, e: m.e / detail, f: m.f / detail },
        t,
        daylight,
        wind,
        ball,
        fade,
      );
    } catch (e) {
      scenery = null;
      console.warn("Mode 2D", e);
    }
  $("#coast").hidden = !gpu;
  if (!gpu) {
    c.drawImage(painting(), 0, 0, 1280, 720);
    c.save();
    c.globalAlpha = daylight;
    const g = c.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, daylight > 0.88 ? "#2c1556cc" : "#76456a9e");
    g.addColorStop(0.46, "#ff693b86");
    g.addColorStop(1, "#6e255969");
    c.fillStyle = g;
    c.fillRect(0, 0, 1280, 720);
    c.restore();
    light(820, 104 + daylight * 197, 280, "#ffdf9244");
  }
  c.save();
  if (daylight > 0.74) {
    c.globalAlpha = smooth((daylight - 0.74) / 0.26);
    for (let j = 0; j < 68; j++)
      oval(210 + ((j * 179) % 870), 12 + ((j * 43) % 227), 1.3, 1.3, "#fff8df");
  }
  c.globalAlpha = 0.72;
  for (let j = 0; j < 5; j++) {
    const x = ((t * 31 + j * 19 + 390) % 1510) - 125,
      y = 219 + Math.sin(j * 3 + t * 0.59) * 18 + j * 6;
    const flap = Math.sin(j * 4 + t * 6) * 4;
    c.beginPath();
    c.moveTo(x - 9, y + flap);
    c.quadraticCurveTo(x - 4, y - 4, x, y);
    c.quadraticCurveTo(x + 4, y - 4, x + 9, y + flap);
    c.strokeStyle = "#17355b";
    c.lineWidth = 1.6;
    c.stroke();
  }
  if (!matchConfig.venue || matchConfig.venue === 4)
    for (let j = 0; j < 8; j++) {
      const x = 490 + ((j * 53 + t * 9) % 300),
        y = 404 + Math.sin(t * 1.6 + j) * 3 + j * 6;
      line(x, y, x + 12 + 8 * Math.sin(t + j), y, "#fff7dd87", 1.3);
    }
  c.restore();
}
function grass() {
  c.save();
  for (const side of [1, -1]) {
    c.save();
    c.translate(side === 1 ? 0 : 1280, 726);
    c.scale(side, 1);
    for (let i = 0; i < 36; i++) {
      const x = i * 7,
        h = (1 - i / 36) * (30 + 54 * Math.sin(i * 9) ** 2);
      const dx = reduced
        ? 0
        : (9 + weather * 18 + (ball.magic ? 18 : 0)) *
          Math.sin(clock * 2 - x * 0.015);
      c.beginPath();
      c.moveTo(x, 0);
      c.quadraticCurveTo(x - 14, -h * 0.64, x + dx - 18, -h);
      c.quadraticCurveTo(x + 3, -h * 0.5, x + 9, 0);
      c.fillStyle = ["#123e43df", "#447f48dc", "#94ae4ddd"][i % 3];
      c.fill();
    }
    c.restore();
  }
  c.restore();
}
function portrait(el, i, expression) {
  faceAt(el, team[i].id, expression, i);
}
function expressions() {
  document.querySelectorAll(".team .portrait").forEach((el, i) => {
    const p = team[i],
      opponent = ball.last !== i;
    let mood = 0;
    if (phase === "point" || phase === "end")
      mood = i === server ? (stats.streak >= 3 || p.score === 7 ? 6 : 5) : 7;
    else if (p.hit === "spike") mood = 3;
    else if (impact?.heroic && !i && impact.age < 0.5) mood = 5;
    else if (opponent && impact?.smash && impact.age < 0.28) mood = 2;
    else if (p.swing || finalRally || team.some((q) => q.score === 6)) mood = 1;
    else if (rally >= 9) mood = 4;
    portrait(el, i, mood);
  });
}
function card(end) {
  closeAlbum();
  const box = $("article");
  box.classList.toggle("result", end);
  if (!end) return;
  const i = team[0].score === 7 ? 0 : 1;
  box.style.setProperty("--winner", colors[i]);
  portrait($("#champion"), i, 6);
  const duration = Math.floor(stats.time);
  $("#numbers").innerHTML = [
    ["Pouvoirs activés", stats.wind],
    ["Smashs parfaits", stats.perfect],
    ["Sauvetages héroïques", stats.hero],
    ["Plus long échange", stats.longest + " frappes"],
    [
      "Durée du match",
      Math.floor(duration / 60) + ":" + String(duration % 60).padStart(2, "0"),
    ],
  ]
    .map(
      ([label, value]) =>
        "<div>" + label + "<strong>" + value + "</strong></div>",
    )
    .join("");
}
function ink(x, y, width, height, color) {
  c.save();
  c.translate(x, y);
  c.scale(width / 2, height / 2);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-1, -0.82);
  for (let i = 0; i <= 30; i++)
    c.lineTo(-1 + i / 15, -0.91 + 0.045 * Math.sin(i * 9) - i * 0.004);
  c.lineTo(0.92, -0.13);
  c.lineTo(1, 0.02);
  c.lineTo(0.91, 0.18);
  c.lineTo(0.96, 0.75);
  for (let i = 30; i >= 0; i--)
    c.lineTo(-0.97 + i / 16, 0.95 + 0.06 * Math.sin(i * 3) - i * 0.006);
  c.lineTo(-0.88, 0.5);
  c.lineTo(-1.04, 0.35);
  c.lineTo(-0.94, 0.18);
  c.fill();
  c.restore();
}
function summon() {
  if (reduced || !guardians.naturalWidth) return;
  const shot = shots.find((s) => ["ultimate", "fire", "wind"].includes(s.kind));
  if (!shot) return;
  const t = shot.age / 0.8;
  if (t >= 1) return;
  const i = shot.owner,
    d = i ? -1 : 1;
  const alpha = smooth(t / 0.16) * (1 - smooth((t - 0.45) / 0.55));
  c.save();
  c.globalAlpha = alpha * 0.89;
  const size = 280 + 105 * smooth(t);
  const x = clamp(shot.x - d * (158 - 147 * t), 170, 1110);
  const y = clamp(shot.y - 38, 202, 414);
  const id = team[i].id,
    tex = id < 4 ? guardians : sea,
    dim = tex.width / 2;
  if (tex.naturalWidth) {
    c.translate(x, y);
    if (id % 2 !== i) c.scale(-1, 1);
    c.drawImage(
      tex,
      (id % 2) * dim,
      id < 4 ? Math.floor(id / 2) * dim : 0,
      dim - 1,
      dim - 2,
      -size / 2,
      -size / 2,
      size,
      size,
    );
  }
  c.restore();
}
function cutIn() {
  if (reduced || !faces.naturalWidth) return;
  const shot = shots.find(
    (s) => s.kind === "ultimate" || s.kind === "fire" || s.kind === "wind",
  );
  if (!shot || shot.age > 0.62) return;
  const i = shot.owner,
    k = smooth(shot.age / 0.09) * (1 - smooth((shot.age - 0.31) / 0.31));
  const pos = c.getTransform().transformPoint({ x: ball.x, y: ball.y });
  const x = i ? 1106 : 174;
  if (Math.abs(pos.x / detail - x) < 206 && Math.abs(pos.y / detail - 171) < 85)
    return;
  c.save();
  c.setTransform(detail, 0, 0, detail, 0, 0);
  c.translate(x + (i ? 1 : -1) * 350 * (1 - k), 171);
  c.rotate(-0.07);
  ink(0, 0, 390, 111, colors[i]);
  c.beginPath();
  c.moveTo(-170, -42);
  c.lineTo(179, -49);
  c.lineTo(146, 41);
  c.lineTo(-180, 48);
  c.clip();
  const id = team[i].id;
  if (Boolean(i) !== (id === 1)) c.scale(-1, 1);
  if (id < 2 || portraits.naturalWidth)
    c.drawImage(
      id < 2 ? faces : portraits,
      316 + shot.age * 20,
      87 + (id < 2 ? id * 627 : (id - 2) * 313),
      263,
      75,
      -185,
      -51,
      370,
      103,
    );
  c.restore();
}
function shadow(p) {
  c.save();
  c.translate(p.x, floor);
  c.globalAlpha = 0.16 * (1 - p.h / 400);
  c.transform(1, 0, 0.4 + daylight * 0.94, 0.19, 0, 0);
  c.fillStyle = "#22203e";
  oval(0, -62, 26, 67, "#172143");
  oval(9, -139, 19, 24, "#172143");
  c.restore();
}
function dust(p) {
  if (reduced) return;
  const skid = p.dive?.slide || p.land || p.brake;
  if (!skid) return;
  c.save();
  c.globalAlpha = Math.min(0.57, skid * 4);
  for (let i = 0; i < 13; i++) {
    const t = (clock * 3 + i * 0.723) % 1;
    oval(
      p.x + (i % 2 ? -1 : 1) * (9 + t * 57),
      floor - 3 - t * (10 + i * 2),
      3 + t * 4,
      2 + t * 3,
      "#ffe7b0",
    );
  }
  c.restore();
}
function closeAlbum() {
  $("#gallery").hidden = true;
  $("#album").textContent = "Esprits élémentaires";
}
document.querySelector("#album").onclick = () => {
  if (!$("#gallery").hidden) return closeAlbum();
  $("#gallery").hidden = false;
  $("#album").textContent = "Retour aux commandes";
};
const runner = new Image();
runner.src = "run.png";
// Four key poses, with the pelvis as root. The passing foot pivots under the hip.
function stridePose(p) {
  const phase = (p.stride * 2) / Math.PI,
    frame = Math.floor(phase) % 4;
  const t = phase % 1,
    swing = Math.sin(t * Math.PI);
  const x = [0, 444, 887, 1331][frame],
    hip = [231, 209, 231, 211][frame];
  const planted = frame % 2;
  const speed = clamp(Math.abs(p.run) / 410, 0.35, 1);
  c.save();
  c.translate(p.x, floor - (planted ? 0 : 6 * swing));
  c.scale(facing(p) * 0.39, 0.39);
  c.transform(
    1,
    0,
    -0.045 * speed * Math.cos(phase * Math.PI),
    1 - 0.025 * swing,
    0,
    0,
  );
  c.translate(-hip, -433);
  const paint = () =>
    c.drawImage(runner, x, p.id * 444, 443, 442, 0, 0, 443, 442);
  const limbs = [];
  if (!planted)
    limbs.push([
      "M0 245 H179 L212 288 L130 442 H0Z",
      164,
      300,
      (t - 0.5) * 0.49,
    ]);
  if (!p.id)
    limbs.push([
      "M100 0 H270 L286 83 L185 85 L100 105Z",
      255,
      61,
      0.13 * Math.sin(clock * 15) + 0.09 * weather,
    ]);
  drawJointed(paint, 0, 443, 442, ...limbs);
  c.restore();
}
// Avoid a prolonged frame-rate drop on software WebGL or thermally limited devices.
let slowFrames = 0;
function budgetFrame(dt) {
  slowFrames = clamp(slowFrames + (dt > 0.049 ? 1 : -0.5), 0, 36);
  if (slowFrames < 36) return;
  slowFrames = 0;
  if (detail > 1) {
    detail = 1;
    canvas.width = 1280;
    canvas.height = 720;
  } else if (scenery) {
    scenery.destroy();
    scenery = null;
  }
}
