const asset = (url) => {
  const a = new Image();
  a.src = url;
  return a;
};
const portraits = asset("portraits.png"),
  sea = asset("sea.png"),
  arenas = asset("arenas.png"),
  moon = asset("moon.png"),
  squad = asset("squad.png");
const landscapes = [bg, null, null, null, moon, null];
const areaTile = [-1, 0, 1, 2, -1, 3];
function painting() {
  const id = matchConfig.venue;
  if (!landscapes[id] && arenas.naturalWidth) {
    const layer = document.createElement("canvas"),
      n = areaTile[id];
    layer.width = 832;
    layer.height = 466;
    layer
      .getContext("2d")
      .drawImage(
        arenas,
        (n % 2) * 836 + 2,
        Math.floor(n / 2) * 470 + 2,
        832,
        466,
        0,
        0,
        832,
        466,
      );
    landscapes[id] = layer;
  }
  return landscapes[id]?.width ? landscapes[id] : bg;
}
function faceTile(id, mood) {
  return id < 2 ? id * 8 + mood : 4 * (id - 2) + [0, 1, 1, 1, 3, 2, 2, 3][mood];
}
function faceAt(el, id, mood, right) {
  const key = faceTile(id, mood),
    tag = [id, key, right].join();
  if (el.dataset.pose === tag) return;
  el.dataset.pose = tag;
  el.style.backgroundImage =
    "url(" + (id < 2 ? "faces.png" : "portraits.png") + ")";
  el.style.backgroundPosition =
    ((key % 4) * 100) / 3 + "% " + (Math.floor(key / 4) * 100) / 3 + "%";
  el.style.scale = Boolean(right) !== (id === 1) ? "-1 1" : "1";
}
function syncTeams() {
  document.querySelectorAll(".team").forEach((el, i) => {
    const h = hero(team[i]);
    el.style.setProperty("--tone", h.color);
    el.querySelector("div").firstChild.textContent = h.name.toUpperCase();
    const intro = document.querySelectorAll("#intro div")[i];
    faceAt(intro.querySelector("span"), team[i].id, 1, i);
    intro.querySelector("em").textContent = h.name.toUpperCase();
    intro.querySelector("em").style.color = h.color;
    intro.lastChild.textContent = h.ultimate + " · " + h.element;
  });
  $("#game").setAttribute(
    "aria-label",
    hero(team[0]).name + " contre " + hero(team[1]).name,
  );
  $('footer [data-key="z"] small').textContent =
    "Maintenir · Charge  ×2 " + hero(team[0]).element;
  $("#choose").textContent =
    venues[matchConfig.venue] + "  ·  " + levels[matchConfig.level] + "  ▾";
}
function flowHud() {
  document.querySelectorAll(".flow").forEach((el, i) => {
    const p = team[i],
      v = p.flowTime ? p.flowTime / 7 : p.flow / 100;
    el.style.setProperty("--fill", 100 * v + "%");
    el.textContent = p.flowTime
      ? "FLOW " + Math.ceil(p.flowTime) + " s"
      : "FLOW " + p.flow + "%";
    el.classList.toggle("active", !!p.flowTime);
  });
  $("#choose").hidden = phase !== "serve" || !!server;
  if (phase === "serve" && !server) {
    const caption = team[0].power
      ? "CHARGE " + Math.round(team[0].power * 100) + " %"
      : "<kbd>A</kbd> SERVIR";
    if ($("#serve").innerHTML !== caption) $("#serve").innerHTML = caption;
  }
}
let draft,
  side = 0;
function showPicker() {
  window.picking = true;
  draft = { ...matchConfig, picks: [...matchConfig.picks] };
  side = 0;
  keys.clear();
  $("#locker").showModal();
  refresh();
}
function refresh() {
  const locker = $("#locker");
  locker.style.setProperty("--accent", roster[draft.picks[side]].color);
  document.querySelectorAll(".duelist").forEach((el, i) => {
    const id = draft.picks[i],
      h = roster[id];
    el.classList.toggle("current", i === side);
    el.style.setProperty("--t", h.color);
    faceAt(el.querySelector("span"), id, 0, i);
    el.querySelector("em").textContent = h.name;
    el.querySelector("small").textContent = h.element + " · " + h.spirit;
  });
  const active = roster[draft.picks[side]];
  $("#profile").innerHTML =
    "<strong>" +
    active.ultimate +
    "</strong>  " +
    active.description +
    "<br>Vitesse " +
    active.speed +
    "　 Frappe " +
    active.power +
    "　 Défense " +
    active.defense;
  document.querySelectorAll("#pool button").forEach((el, n) => {
    el.setAttribute("aria-pressed", n === draft.picks[side]);
    el.dataset.slot =
      n === draft.picks[0] ? "J1" : n === draft.picks[1] ? "IA" : "";
  });
  for (const key of ["level", "venue"])
    document
      .querySelectorAll("#" + key + " button")
      .forEach((el, n) => el.setAttribute("aria-pressed", n === draft[key]));
}
function makeList(id, list, action) {
  list.forEach((name, n) => {
    const btn = document.createElement("button");
    btn.textContent = name;
    if (id === "pool") {
      const img = document.createElement("span");
      img.className = "portrait";
      faceAt(img, n, 0, false);
      btn.prepend(img);
    }
    if (id === "venue") {
      const tile = areaTile[n];
      btn.style.backgroundImage =
        "linear-gradient(transparent 25%,#071228f5),url(" +
        (n === 0 ? "coast" : n === 4 ? "moon" : "arenas") +
        ".png)";
      if (tile >= 0) {
        btn.style.backgroundSize = "cover,200% 200%";
        btn.style.backgroundPosition =
          "center," +
          (tile % 2) * 100 +
          "% " +
          Math.floor(tile / 2) * 100 +
          "%";
      }
    }
    btn.onclick = () => {
      action(n);
      refresh();
    };
    $("#" + id).append(btn);
  });
}
makeList(
  "pool",
  roster.map((h) => h.name),
  (n) => {
    if (draft.picks[1 - side] === n) draft.picks.reverse();
    else draft.picks[side] = n;
  },
);
makeList("venue", venues, (n) => (draft.venue = n));
makeList("level", levels, (n) => (draft.level = n));
document.querySelectorAll(".duelist").forEach(
  (el, i) =>
    (el.onclick = () => {
      side = i;
      refresh();
    }),
);
$("#choose").onclick = $("#change").onclick = showPicker;
$("#cancel").onclick = () => $("#locker").close();
$("#locker").onclose = () => {
  if (!paused) canvas.focus({ preventScroll: true });
  window.picking = false;
};
$("#play").onclick = () => {
  Object.assign(matchConfig, draft);
  $("#locker").close();
  window.picking = false;
  restart();
  syncTeams();
};
syncTeams();
const saves = asset("saves.png"),
  renActions = asset("ren.png");
function specialPose(p) {
  const id = p.id,
    n = id - 2,
    ren = id === 1;
  const block = p.h && (p.guard || p.hit === "block"),
    tip = p.h && (p.tip || p.hit === "tip");
  const slide =
    p.dive &&
    p.dive.time <= p.dive.slide &&
    (!p.dive.recovery || p.dive.recovery > 0.14);
  const win =
    phase === "point" && p.reaction > 0 && p.i === server && delay > 0.53;
  if (!id || (ren && !block && !slide && !tip)) return false;
  const a = ren ? renActions : saves;
  if (!a.naturalWidth || !squad.naturalWidth) return false;
  const dir = slide ? p.dive.dir : facing(p);
  oval(p.x, floor, 56, 7, "#30233c52");
  c.save();
  c.translate(p.x, floor - p.h);
  c.scale(dir, 1);
  if (slide) {
    const y = ren ? 0 : n * 311;
    c.translate(0, -diveLift(p.dive));
    c.rotate(-0.08 * smooth((p.dive.time - 0.08) / 0.22));
    if (ren) c.drawImage(a, 0, 238, 960, 332, -124, -65, 252, 89);
    else c.drawImage(a, 0, y + 64, 544, 214, -132, -55, 258, 101);
  } else if (block) {
    if (ren) c.drawImage(a, 981, 0, 425, 721, -53, -222, 130, 222);
    else c.drawImage(a, 552, n * 311, 240, 307, -83, -220, 168, 220);
  } else if (ren && tip)
    c.drawImage(a, 1460, 0, 560, 607, -110, -201, 190, 204);
  else if (win) {
    c.translate(
      0,
      -(reduced ? 0 : 18 * Math.sin(Math.min(1, p.reaction * 2) * Math.PI)),
    );
    c.drawImage(a, 908, n * 311 + 5, 220, 305, -63, -178, 128, 178);
  } else {
    const base = [324, 634, 935, 1245][n],
      top = [0, 325, 636, 938][n],
      h = base - top;
    const hold =
      (phase === "serve" || (phase === "toss" && !ball.jumpServe)) &&
      p.i === server;
    const pass = hold || p.reach || p.hit === "pass";
    const running = Math.abs(p.run) > 54 && !p.h && !pass;
    const rhythm = Math.sin(p.stride * [0.86, 1.18, 0.98, 1.06][n]);
    if (p.h) {
      const y = [0, 321, 619, 926][n],
        w = 287;
      const paint = () => c.drawImage(squad, 974, y, w, 296, 0, 0, w, 296);
      const ang = tip ? 0.1 : armAngle(p);
      c.translate(-112, -207);
      c.scale(0.66, 0.7);
      const pivot = n < 2 ? 172 : 160;
      drawJointed(
        paint,
        0,
        w,
        296,
        ["M145 75 L172 48 L230 0 H286 V84 H180 L160 97Z", pivot, 78, ang],
        [
          "M0 178 H85 L132 230 L100 294 H0Z",
          110,
          242,
          [0.08, 0.23, 0.17, 0.13][n] * Math.sin(p.h * 0.03),
        ],
      );
    } else if (pass) {
      const ax = [905, 904, 899, 900][n],
        ay = [216, 530, 826, 1138][n];
      const hand = joints(p)[1],
        blend = hold
          ? phase === "serve"
            ? 0
            : smooth((0.32 - delay) / 0.26)
          : 1;
      const X = 42 + blend * ((hand[0] - p.x) * dir - 42);
      const Y = -80 * idleStretch(p) * (1 - blend) + blend * (hand[1] - floor);
      c.translate(X, Y);
      const sy = -Y / (base - ay);
      c.scale(0.55, sy);
      c.drawImage(squad, 585, top, 352, h, 585 - ax, top - ay, 352, h);
    } else if (running) {
      c.translate(-92, -174 - 5 * rhythm * rhythm);
      c.scale(0.56, 0.56);
      const paint = () => c.drawImage(squad, 265, top, 317, h, 0, 0, 317, h);
      drawJointed(
        paint,
        0,
        317,
        h,
        ["M0 200 H132 L145 237 L92 325 H0Z", 113, 237, -0.34 * (1 + rhythm)],
        ["M190 202 H316 V324 H206 L189 280Z", 254, 220, 0.25 * (1 + rhythm)],
        ["M70 0 H189 L175 98 L100 160 H42Z", 166, 93, 0.25 * rhythm],
      );
    } else {
      const bow =
        phase === "point" && p.reaction > 0 && p.i !== server
          ? Math.sin(Math.min(1, p.reaction / (p.reaction + delay)) * Math.PI)
          : 0;
      c.scale(
        0.562,
        0.57 *
          idleStretch(p) *
          (1 - 0.18 * bow - 0.11 * Math.sin((p.land / 0.16) * Math.PI)),
      );
      c.translate(-133, -h);
      const paint = () => c.drawImage(squad, 0, top, 256, h, 0, 0, 256, h);
      drawJointed(paint, 0, 256, h, [
        "M5 0 H250 V120 L194 93 L159 67 L100 121 H5Z",
        181,
        70,
        p.gaze * 0.16,
      ]);
    }
  }
  c.restore();
  return true;
}
function elementFX(p) {
  const id = p.id,
    x = p.x,
    y = floor - p.h;
  if (
    !p.flowTime &&
    !p.shield &&
    p.frost === 1 &&
    !p.wind &&
    !(ball.magic && ball.last === p.i)
  )
    return;
  const t = reduced ? 0 : clock;
  c.save();
  if (p.flowTime) {
    c.globalAlpha = 0.6;
    light(x, y - 92, 160, colors[p.i] + "98");
    for (let j = 0; j < 20; j++) {
      const u = (j / 20 + t * 0.8) % 1;
      const a = x + Math.sin(j * 23 + u) * 79;
      line(a, y - u * 189, a + 3, y - u * 189 + 16, colors[p.i], 3);
    }
  }
  if (p.shield) {
    for (let j = -2; j < 3; j++)
      oval(
        x + j * 24,
        y - 14,
        10,
        26 + (j % 2) * 7,
        colors[p.i] + "c0",
        0.39 * j,
      );
  }
  if (p.frost < 1)
    for (let j = 0; j < 12; j++)
      line(
        x - 58 + j * 10,
        y,
        x - 45 + j * 10,
        y - 20 - (j % 4) * 7,
        "#dcffff",
        4,
      );
  if (
    p.wind ||
    p.flowTime ||
    (ball.magic && ball.last === p.i && impact?.age < 0.46)
  ) {
    c.globalAlpha = 0.8;
    for (let j = 0; j < 9; j++) {
      const u = (j / 9 + t * 0.72) % 1;
      const dx = x + Math.cos(j * 2.7 + t) * 87,
        dy = y - 190 * u;
      if (id === 0) {
        c.beginPath();
        c.ellipse(x, dy, 83, 14, -0.2, t * 6 + j, t * 6 + j + 2);
        c.strokeStyle = colors[p.i];
        c.lineWidth = 2;
        c.stroke();
      }
      if (id === 1) oval(dx, dy, 3, 13, "#ff974a", Math.sin(t * 7 + j) * 0.5);
      if (id === 2 || id === 5) {
        c.fillStyle = colors[p.i];
        c.save();
        c.translate(dx, dy);
        c.rotate(t + j);
        c.fillRect(-6, -6, 12, 12);
        c.restore();
      }
      if (id === 3) {
        line(dx, dy, dx - 13, dy + 16, "#dfa9ff", 3);
        line(dx - 13, dy + 16, dx + 8, dy + 10, "#fff", 2);
      }
      if (id === 4) {
        c.strokeStyle = "#58dcff";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(dx, dy, 4 + (j % 6), 0, Math.PI * 2);
        c.stroke();
      }
    }
  }
  c.restore();
}
function weatherFX() {
  const id = matchConfig.venue,
    t = reduced ? 0 : clock;
  if (!id) return;
  c.save();
  c.globalAlpha = 0.42 + 0.42 * weather;
  const color = ["", "#ff933a", "#bcadff", "#eeff83", "#65fff7", "#ffffff"][id];
  if (id === 2 && !reduced) {
    for (let i = 0; i < 80; i++) {
      const x = (i * 127 - ((t * 104) % 1280) + 1280) % 1280,
        y = (i * 91 + t * 653) % 665;
      line(x, y, x - 5, y + 20, color, 1.3);
    }
  } else
    for (let i = 0; i < 62; i++) {
      const x = (i * 197 + Math.sin(t + i) * 23 + 1280) % 1280;
      const y =
        id === 5
          ? (i * 131 + t * (38 + weather * 69)) % 656
          : id === 4
            ? 425 + Math.sin(t * 2 + i) * 43
            : 570 - ((i * 73 + t * (39 + weather * 101)) % 556);
      oval(x, y, 1 + (i % 3), id === 1 ? 5 : 2, color, t + i);
    }
  if (weather > 0.3) {
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = smooth((weather - 0.3) / 0.7);
    light(640, 370, 370, color + "48");
    if (id === 1) {
      light(965, 202, 275, "#ff551995");
      for (let j = 0; j < 52; j++) {
        const u = (j / 52 + t * 0.64) % 1;
        const x = 965 + Math.sin(j * 31) * u * 210,
          y = 202 - 650 * u * (1 - u) + u * 57;
        line(x, y, x + 2, y + 7, color, 2);
      }
    } else if (id === 2) light(680, 100, 480, "#905eff66");
    else if (id === 3) {
      for (let j = 0; j < 6; j++) {
        const x = 410 + j * 97 + Math.sin(t + j) * 30;
        line(x, 0, x - 244, 472, "#f1ff9920", 25 + j * 6);
      }
    } else if (id === 4) {
      for (let j = 0; j < 19; j++) {
        const u = (t * 0.55 + j / 19) % 1;
        const x = 640 + Math.sin(j * 67) * 514,
          y = 415 + Math.sin(j) * 32;
        c.strokeStyle = "#60fffb82";
        c.beginPath();
        c.ellipse(x, y, 54 * u, 7 * u, 0, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (id === 5) {
      for (let x = 0; x < 1280; x += 8) {
        const y =
          120 + 44 * Math.sin(x * 0.01 + t) + 28 * Math.sin(x * 0.018 - t);
        line(x, y - 142, x, y, "#54ffe924", 9);
      }
    }
  }
  c.restore();
}

// Start rendering only when all character renderers are registered.
Promise.all([
  sheet.decode(),
  squad.decode(),
  saves.decode(),
  renActions.decode(),
  bg.decode(),
  diveSheet.decode(),
  reactions.decode(),
  netSheet.decode(),
]).then(() => {
  if (typeof prepareArt === "function") prepareArt();
  requestAnimationFrame(loop);
});
