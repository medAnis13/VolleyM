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
Promise.all([sheet.decode(), squad.decode(), bg.decode()]).then(() => {
  if (typeof prepareArt === "function") prepareArt();
  requestAnimationFrame(loop);
});
