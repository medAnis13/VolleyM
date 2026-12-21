// Local screen coordinates, in court pixels. The root follows physics exactly.
// Animate secondary motion on the simulation clock, never on requestAnimationFrame.
const strideLength = 198;
const mix = (a, b, t) => a + (b - a) * t;
const blendPoint = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const shift = (a, x, y) => [a[0] + x, a[1] + y];
const turn = ([x, y], a) => [
  x * Math.cos(a) - y * Math.sin(a),
  x * Math.sin(a) + y * Math.cos(a),
];
const motionState = () => ({
  cycle: 0.75,
  pace: 0,
  drag: 0,
  velocity: 0,
  load: 0,
  pass: 0,
  attack: 0,
  raise: 0,
  windup: 0,
  look: 0,
  slide: 0,
  back: 1,
});
function advanceMotion(p, dt) {
  const m = p.motion,
    v = p.run * facing(p);
  function track(key, target, rate) {
    m[key] = mix(m[key], target, 1 - Math.exp(-rate * dt));
  }
  if (!p.h && (!p.dive || p.dive.time > p.dive.slide)) {
    const next = m.cycle + (v * dt) / strideLength;
    if (Math.floor(m.cycle * 2) !== Math.floor(next * 2))
      ensemble?.effect("shoe");
    m.cycle = next;
  }
  track(
    "pace",
    p.dive?.recovery ? 0 : smooth(Math.abs(v) / 225),
    p.run ? 30 : 21,
  );
  track("velocity", clamp(v / 460, -1.25, 1.25), 16);
  // Hair and fabric trail the torso when accelerating or changing direction.
  track("drag", m.velocity + 0.46 * weather + clamp(p.vy / 720, -1, 1), 9);
  track("look", p.gaze, 14);
  const anticipation = p.approach?.left ?? (p.crouch || 1);
  track("load", p.h ? 0 : smooth(1 - anticipation / 0.18), p.h ? 24 : 35);
  const presenting = !p.dive && (p.reach || p.hit === "pass");
  m.pass = approach(m.pass, presenting ? 1 : 0, dt * (presenting ? 8 : 6));
  track("attack", p.swing || p.follow || p.tip || p.hit === "tip" ? 1 : 0, 28);
  track("raise", p.guard || p.hit === "block" ? 1 : 0, 24);
  track("windup", p.tip || p.hit === "tip" ? 1 : 0, 31);
  if (p.dive) {
    const d = p.dive;
    m.back = d.dir * facing(p);
    m.slide = d.recovery
      ? smooth((d.recovery - 0.02) / 0.31)
      : smooth((d.slide - d.time) / Math.min(0.22, d.slide * 0.72));
  } else m.slide = 0;
}
// Circle intersection for a two-bone chain. Shorten projected limbs as they
// turn into the depth axis, and ease to a straight joint at full extension.
function hinge(a, b, l, r, side) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    d = Math.max(0.001, Math.hypot(x, y));
  const reach = Math.min(1, d / (l + r)),
    u = mix(0.5, l / (l + r), reach);
  const bend =
    side *
    Math.min(
      0.92 * d,
      Math.sqrt(Math.max(0, 1 - reach * reach)) * Math.min(l, r),
    );
  return [a[0] + u * x - (bend * y) / d, a[1] + u * y + (bend * x) / d];
}
function gait(cycle) {
  const u = cycle - Math.floor(cycle);
  // Stance lasts 40 percent of a stride. Foot speed cancels root speed.
  const halfStep = strideLength * 0.2;
  if (u < 0.4) return [halfStep - u * strideLength, 0, 0];
  const t = (u - 0.4) / 0.6,
    lift = Math.sin(Math.PI * t);
  return [
    mix(-halfStep, halfStep, smooth(t)) -
      strideLength * 0.6 * t * (1 - t) * (1 - 2 * t),
    -lift * lift * (38 - 18 * t),
    -0.98 * lift * (1 - t) + 0.2 * lift * t,
  ];
}
function skeleton(p) {
  const m = p.motion,
    side = facing(p),
    h = p.h;
  const slide = m.slide,
    back = m.back;
  const air = smooth(h / 92),
    high = smooth(h / 155);
  const turnDepth = back < 0 ? smooth(slide / 0.64) : 0;
  const rotation = 1 - 2 * turnDepth;
  const profile = Math.abs(rotation);
  const facingDive = rotation < 0 ? -1 : 1;
  const crouchTurn = 1 - profile;
  const powerStyle = [1, 1.08, 0.88, 1.12, 1.03, 0.96][p.id];
  const load = m.load,
    land = Math.sin((Math.PI * p.land) / 0.16);
  const guard = m.raise,
    tip = m.windup;
  const raised = p.guard || p.hit === "block";
  const passing = !p.dive && (p.reach || p.hit === "pass");
  const pass = passing
    ? Math.max(smooth(m.pass), smooth((0.22 - p.until) / 0.155))
    : smooth(m.pass);
  const serveHold =
    p.i === server
      ? phase === "serve"
        ? 1
        : phase === "toss"
          ? 1 - smooth((ball.jumpServe ? 1.05 - delay : 0.32 - delay) / 0.22)
          : 0
      : 0;
  const pace = m.pace * (1 - air) * (1 - load * 0.7) * (1 - slide);
  const wave = Math.cos(m.cycle * 2 * Math.PI);
  const reaction =
    phase === "point" ? smooth(p.reaction / 0.26) * smooth(delay / 0.32) : 0;
  const joy = server === p.i ? reaction : 0,
    loss = reaction - joy;
  const hop = reduced
    ? 0
    : joy * 22 * Math.sin(Math.PI * clamp((p.reaction - 0.12) / 0.41, 0, 1));
  const follow = p.follow ? smooth((0.27 - p.pose) / 0.21) : 0;
  const brace = p.brake ? Math.sin((p.brake / 0.16) * Math.PI) : 0;
  const swing = air * (1 - guard);
  const flex = load * 17 + land * 14 + brace * 5;
  const drive = m.velocity * (1 - air);
  const lift = p.dive
    ? diveLift(p.dive) *
      (p.dive.recovery ? smooth((p.dive.recovery - 0.31) / 0.13) : 1)
    : 0;
  const lean =
    0.15 * drive +
    0.12 * load +
    0.06 * land -
    0.08 * brace -
    0.53 * air +
    0.41 * follow * air +
    0.09 * pass +
    0.23 * loss -
    0.47 * joy;
  const tilt = mix(lean, 0.64, slide) - 0.57 * crouchTurn;
  const hip = [
    mix(-12 + 8 * drive + 9 * air - 6 * load + 6 * follow * air, -7, slide),
    mix(
      -82 +
        breath(p) +
        flex -
        pace * (3 + 6 * wave * wave) -
        15 * air +
        9 * pass +
        6 * loss -
        12 * joy -
        hop,
      -17 - lift,
      slide,
    ),
  ];
  hip[0] *= profile;
  const local = (x, y) => {
    const [dx, dy] = turn([x, y], tilt);
    return shift(hip, dx, dy);
  };
  const targets = joints(p).map(([x, y]) => [(x - p.x) * side, y - floor + h]);
  const legs = [],
    arms = [];
  for (let n = 0; n < 2; n++) {
    const sign = n ? 1 : -1;
    const root = shift(hip, -sign * 5 * profile, 0);
    const [dx, dy, roll] = gait(m.cycle + n * 0.5);
    const stand = [n ? -43 : 30, -13 - hop];
    const planted = blendPoint(stand, [dx - 7, dy - 13], pace);
    const tuck = high * (1 - guard) * (1 - follow * 0.6) * powerStyle;
    const flight = [
      -14 - sign * 13 - tuck * (n ? 53 : 5),
      -11 - (n ? 43 : 16) * tuck,
    ];
    let foot = blendPoint(planted, flight, air);
    foot = blendPoint(
      foot,
      [
        n ? -107 : -85,
        -13 - lift - (n ? 4 : 24) * Math.sin(slide * Math.PI * 0.85),
      ],
      slide,
    );
    foot[0] *= profile;
    const angle = mix(mix(roll * pace, 0.76 + tuck * 0.44, air), 1.25, slide);
    // A rolling foot pivots over the toe, which must stay above the court.
    foot[1] = Math.min(
      foot[1],
      h - 12 * Math.cos(angle) - (angle > 0 ? 26 : -8) * Math.sin(angle),
    );
    let knee = hinge(root, foot, 46, 46, -profile);
    knee = blendPoint(knee, blendPoint(root, foot, 0.54), slide);
    knee[1] = Math.min(knee[1], -11);
    legs.push({ root, knee, foot, angle });
    const shoulder = local(n ? 15 : 31, n ? -42 : -39);
    const u = Math.sin((m.cycle - 0.2) * 2 * Math.PI) * sign * powerStyle;
    let hand = blendPoint(
      local(n ? 21 : 63, n ? 22 : 14),
      shift(shoulder, 12 + u * 50, 24 - 29 * u),
      pace,
    );
    hand = blendPoint(hand, shift(shoulder, -51 - sign * 6, 25), load);
    hand = blendPoint(hand, shift(hip, n ? 23 : 48, 26), land * 0.62);
    if (serveHold) {
      const heldBall = held(p);
      hand = blendPoint(
        hand,
        [(heldBall.x - p.x) * side + sign * 3, heldBall.y - floor + radius - 1],
        serveHold,
      );
    }
    const palm = targets[1];
    hand = blendPoint(hand, shift(palm, 0, n ? 0 : -3), pass * (1 - air));
    // Guide hand reaches first. The striking wrist follows the collision capsule,
    // then finishes across the chest as the body releases its rotation.
    let overhead = n
      ? palm
      : blendPoint([47, -184], [48, -88], smooth((0.28 - p.until) / 0.213));
    if (n && !raised && !p.follow && p.swing) {
      // Fold at the elbow instead of stretching a straight arm behind the head.
      const pull = smooth((p.until - 0.059) / 0.14) * (1 - tip);
      overhead = blendPoint(palm, shift(shoulder, -26, -29), pull);
    }
    if (!n && p.follow) overhead = [48, -88];
    if (n && p.follow) overhead = blendPoint(palm, [42, -93], follow);
    if (!raised && !p.follow)
      overhead = blendPoint(
        [sign * 43, -145],
        overhead,
        Math.max(m.attack, p.swing ? smooth(1 - p.until / 0.22) : 0),
      );
    if (!raised && guard > 0.001)
      overhead = blendPoint(overhead, n ? [43, -210] : [24, -211], guard);
    if (raised) overhead = targets[n];
    if (!n && tip) overhead = blendPoint(overhead, [44, -132], tip);
    if (n && tip && !p.tip && p.hit !== "tip")
      overhead = blendPoint(overhead, [62, -191], tip);
    hand = blendPoint(hand, overhead, raised ? smooth(h / 37) : air);
    hand = blendPoint(hand, shift(hip, n ? -14 : 35, n ? -112 : -73), joy);
    hand = blendPoint(hand, shift(shoulder, 7, 69), loss);
    hand = blendPoint(hand, [n ? 111 : 88, -lift - (n ? 15 : 20)], slide);
    hand[0] *= profile;
    shoulder[0] *= profile;
    let elbow = hinge(shoulder, hand, 33, 40, profile);
    if (n && air && !raised && !p.follow) {
      const wind =
        smooth((p.until - 0.059) / 0.14) * swing * (1 - tip) * m.attack;
      elbow = blendPoint(elbow, shift(shoulder, -32, 7), wind);
    }
    if (pass > 0 && !p.dive && !p.h)
      elbow = blendPoint(elbow, targets[0], pass);
    if (p.hit === "pass" && !p.dive) {
      hand = targets[1];
      elbow = targets[0];
    }
    if (
      (raised && h > 36) ||
      (n &&
        p.h > 40 &&
        ((p.swing && p.until < 0.04 && !p.follow) ||
          (p.hit === "spike" && p.pose > 0.265)))
    ) {
      hand = targets[n];
      elbow = hinge(shoulder, hand, 33, 40, 1);
    }
    elbow = blendPoint(elbow, blendPoint(shoulder, hand, 0.47), slide);
    if (n && p.dive && p.hit === "pass" && p.pose > 0.18) {
      hand = blendPoint(
        hand,
        [targets[1][0] * back, targets[1][1]],
        smooth((p.pose - 0.18) / 0.09),
      );
    }
    arms.push({ shoulder, elbow, hand });
  }
  return {
    hip,
    tilt,
    legs,
    arms,
    slide,
    pass,
    loss,
    joy,
    air,
    serveHold,
    facingDive,
    profile,
    look: m.look * 0.31 - tilt * 0.66 + 0.23 * loss - 0.14 * joy,
  };
}
// Neck, collar, hem and shoe anchors in the original illustration sheets.
// Keep the painted face and jersey detail while the joints move independently.
const kits = [
  [
    0,
    132,
    285,
    0.413,
    224,
    172,
    "M99 254L143 199L198 154L248 164L264 196L244 231L221 225L187 272L149 282Z",
    "M97 60H303V189L254 175L231 199L209 152H97Z",
    "#faf7ff",
    "#8d92ac",
    "#32bfc3",
  ],
  [
    512,
    132,
    285,
    0.413,
    224,
    172,
    "M99 254L143 199L198 154L248 164L264 196L244 231L221 225L187 272L149 282Z",
    "M97 60H303V189L254 175L231 199L209 152H97Z",
    "#393743",
    "#131322",
    "#fa7427",
  ],
  [
    0,
    105,
    171,
    0.56,
    178,
    78,
    "M81 148L128 83L173 69L206 90L191 132L170 132L130 169Z",
    "M143 0H247V92L199 82L181 99L170 71H143Z",
    "#ffcb52",
    "#a6681e",
    "#2e2331",
  ],
  [
    325,
    105,
    167,
    0.56,
    178,
    76,
    "M80 143L128 76L173 64L205 86L191 128L169 128L127 162Z",
    "M143 0H249V89L198 79L182 98L169 66H143Z",
    "#804c9c",
    "#482454",
    "#dddcfe",
  ],
  [
    636,
    104,
    161,
    0.575,
    177,
    75,
    "M84 126L141 73L173 64L208 83L190 121L169 121L131 153Z",
    "M69 0H245V84L194 75L181 95L166 65L113 106H69Z",
    "#374d9a",
    "#152752",
    "#68dfdb",
  ],
  [
    938,
    105,
    151,
    0.59,
    174,
    72,
    "M83 131L132 75L173 65L201 88L186 122L161 122L127 150Z",
    "M134 0H242V85L191 75L175 97L161 70H134Z",
    "#b3dcf9",
    "#6283a6",
    "#e5fbff",
  ],
].map(([row, x, y, size, nx, ny, body, head, main, shade, trim]) => ({
  row,
  x,
  y,
  size,
  nx,
  ny,
  body,
  head,
  main,
  shade,
  trim,
}));
const contour = "#2c2333";
function segment(a, b, r, s, light, dark, far = false) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy);
  c.save();
  c.translate(...a);
  c.rotate(Math.atan2(dy, dx));
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(l * 0.43, -r * 1.12, l, -s);
  c.arc(l, 0, s, -Math.PI / 2, Math.PI / 2);
  c.quadraticCurveTo(l * 0.38, r * 1.04, 0, r);
  c.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
  const g = c.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, dark);
  g.addColorStop(0.21, light);
  g.addColorStop(0.58, light);
  g.addColorStop(0.61, dark);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.fill();
  if (far) {
    c.fillStyle = "#221d433b";
    c.fill();
  }
  c.strokeStyle = contour;
  c.lineWidth = 0.85;
  c.stroke();
  c.restore();
}
function drawLeg(p, leg, far, k) {
  const { root, knee, foot, angle } = leg;
  const skin = p.id >= 4 ? "#ffdcc0" : "#f8c393",
    shade = p.id >= 4 ? "#e49c7e" : "#c67e53";
  segment(knee, foot, 8.7, 4.1, skin, shade, far);
  segment(
    blendPoint(knee, foot, 0.81),
    foot,
    5,
    4.7,
    "#fffcfa",
    "#b5b4cb",
    far,
  );
  segment(root, knee, 12, 8.2, skin, shade, far);
  segment(
    root,
    blendPoint(root, knee, 0.43),
    14.7,
    12.5,
    "#31344c",
    "#171b31",
    far,
  );
  const stripe = blendPoint(root, knee, 0.41);
  line(stripe[0] - 7, stripe[1] - 5, stripe[0] + 4, stripe[1] + 4, k.trim, 1.3);
  const lo = blendPoint(knee, foot, 0.115),
    hi = blendPoint(knee, root, 0.105);
  segment(hi, lo, 9.3, 9, "#393646", "#191724", far);
  oval(knee[0] + 3, knee[1] - 1, 6, 7, "#17172762", 0.35);
  c.save();
  c.translate(...foot);
  c.rotate(angle);
  c.drawImage(sheet, 202, p.id === 1 ? 950 : 438, 92, 49, -10, -6, 38, 19);
  line(2, 3, 9, 7, k.trim, 1.8);
  c.restore();
}
function drawArm(p, arm, far, k, pose) {
  const { shoulder: a, elbow: b, hand: h } = arm;
  const skin = p.id >= 4 ? "#ffdcc0" : "#f8c393",
    shade = p.id >= 4 ? "#e49c7e" : "#c67e53";
  const angle = Math.atan2(h[1] - b[1], h[0] - b[0]);
  const wrist = shift(h, -8 * Math.cos(angle), -8 * Math.sin(angle));
  segment(a, b, 7.6, 5.2, skin, shade, far);
  segment(b, wrist, 5.5, 3.8, skin, shade, far);
  if (!far) {
    const band = blendPoint(b, wrist, 0.85);
    segment(band, blendPoint(b, wrist, 0.91), 4.3, 4.1, k.trim, k.shade);
  }
  oval(b[0], b[1], 5, 4.6, far ? shade : skin);
  const sleeve = blendPoint(a, b, 0.31);
  segment(a, sleeve, 10.7, 9.1, k.main, k.shade, far);
  const [x, y] = blendPoint(a, sleeve, 0.77);
  line(a[0] - 3, a[1] - 4, x - 2, y - 2, k.trim, 2);
  line(a[0] - 4, a[1] - 6, x - 3, y - 5, "#ffffff6b", 1);
  line(a[0] + 3, a[1] + 3, x + 1, y + 2, k.shade, 1.3);
  c.save();
  c.translate(...wrist);
  c.rotate(angle * (1 - pose.serveHold) + pose.serveHold * 0.05);
  const spread = (pose.air + pose.slide) * 0.15;
  const color = far ? shade : skin;
  if (pose.joy > 0.65) segment([1, 0], [6, 0], 4, 5, skin, shade, far);
  else {
    for (let j = 0; j < 4; j++) {
      const off = j - 1.5;
      line(
        5,
        off * 1.95,
        13 - Math.abs(off) * 2,
        off * (2.15 + spread * 10),
        contour,
        2.65,
      );
      line(
        5,
        off * 1.95,
        13 - Math.abs(off) * 2,
        off * (2.15 + spread * 10),
        color,
        1.7,
      );
    }
    oval(4, 0, 5.9, 4.55, contour);
    oval(4, 0, 5.3, 3.9, color);
    line(2, -2, 7, -6, contour, 3);
    line(2, -2, 7, -6, color, 2);
  }
  c.restore();
}

function drawJersey(p, pose, k) {
  const image = p.id < 2 ? sheet : squad;
  const w = p.id < 2 ? 317 : 254,
    height = p.id < 2 ? 310 : 191;
  c.save();
  c.translate(...pose.hip);
  c.scale(0.65 + 0.35 * pose.profile, 1);
  c.rotate(pose.tilt);
  c.scale(k.size, k.size);
  c.translate(-k.x, -k.y);
  function paint(mask) {
    c.save();
    c.clip(mask);
    c.drawImage(image, 0, k.row, w, height, 0, 0, w, height);
    c.restore();
  }
  k.bodyPath ??= new Path2D(k.body);
  k.headPath ??= new Path2D(k.head);
  c.fillStyle = k.shade;
  c.beginPath();
  c.moveTo(k.x - 27, k.y - 18);
  c.lineTo(k.x + 23, k.y - 41);
  c.lineTo(k.x + 34, k.y - 9);
  c.lineTo(k.x + 22, k.y + 3);
  c.lineTo(k.x - 9, k.y - 2);
  c.fill();
  paint(k.bodyPath);
  if (!reduced) {
    const hem = 4 * Math.sin(clock * 9 + p.id) + 7 * p.motion.drag;
    c.beginPath();
    c.moveTo(k.x - 20, k.y - 31);
    c.lineTo(k.x - 38 - hem, k.y - 17);
    c.lineTo(k.x - 19, k.y - 8);
    c.fillStyle = k.shade;
    c.fill();
    line(k.x - 32 - hem, k.y - 17, k.x - 20, k.y - 14, k.trim, 2);
  }
  // Close the side panel behind the independently moving sleeve.
  c.save();
  c.clip(k.bodyPath);
  const seam =
    p.id < 2
      ? "M100 260L155 189L183 208L173 284L128 274Z"
      : "M91 154L135 96L159 102L141 171L112 164Z";
  k.seam ??= new Path2D(seam);
  c.fillStyle = k.shade;
  c.fill(k.seam);
  c.clip(k.seam);
  c.fillStyle = k.main;
  c.beginPath();
  c.moveTo(k.x - 30, k.y - 10);
  c.lineTo(k.x + 23, k.y - 86);
  c.lineTo(k.x + 55, k.y - 90);
  c.lineTo(k.x + 26, k.y - 32);
  c.fill();
  line(k.x - 18, k.y - 19, k.x + 17, k.y - 65, k.trim, 5);
  line(k.x - 8, k.y - 20, k.x + 5, k.y - 37, k.trim, 2);
  c.restore();
  c.translate(k.nx, k.ny);
  c.rotate(pose.look);
  c.translate(-k.nx, -k.ny);
  if ((p.id === 0 || p.id === 4) && !reduced) {
    const x = p.id === 0 ? 204 : 150;
    const flutter = 0.07 * Math.sin(clock * 10 + p.i) + 0.12 * p.motion.drag;
    c.save();
    c.beginPath();
    c.rect(x, 0, w, height);
    c.clip();
    paint(k.headPath);
    c.restore();
    c.save();
    c.translate(x, k.ny - 15);
    c.rotate(flutter);
    c.translate(-x, 15 - k.ny);
    c.beginPath();
    c.rect(0, 0, x + 1, height);
    c.clip();
    paint(k.headPath);
    c.restore();
  } else paint(k.headPath);
  c.restore();
}
function athlete(p) {
  const pose = skeleton(p),
    k = kits[p.id];
  const dir = pose.facingDive;
  oval(p.x, floor, 56 + pose.slide * 39 - p.h * 0.1, 6, "#39264333");
  for (const { foot, angle } of pose.legs) {
    const weight = smooth((foot[1] + 35 - p.h) / 22);
    if (weight)
      oval(
        p.x + facing(p) * dir * (foot[0] + 7 * Math.cos(angle)),
        floor,
        17 * weight,
        2.7 * weight,
        "#23142972",
      );
  }
  c.save();
  c.translate(p.x, floor - p.h);
  c.scale(facing(p) * dir, 1);
  c.lineCap = "round";
  c.lineJoin = "round";
  if (weather > 0.3 || ball.magic || daylight > 0.3)
    light(
      pose.hip[0],
      pose.hip[1] - 27,
      86,
      (weather > 0.3 || ball.magic ? colors[p.i] : "#ffd694") + "49",
    );
  if (pose.slide && !reduced) {
    c.save();
    c.globalAlpha = 0.8 * pose.slide;
    for (let j = 0; j < 4; j++)
      line(
        -128 - j * 18 + Math.sin(clock * 20 + j) * 9,
        -9 - j * 8,
        -52,
        -5 - j * 7,
        j % 2 ? "#fff6d2" : "#76f6ea",
        3 - j * 0.55,
      );
    c.restore();
  }
  if (pose.joy && !reduced) {
    const u = clamp((p.reaction - 0.18) / 0.42, 0, 1);
    c.save();
    c.globalAlpha = Math.sin(u * Math.PI);
    for (let j = 0; j < 5; j++) {
      const a = -2.7 + j * 0.57,
        x = pose.hip[0] + Math.cos(a) * (18 + 30 * u),
        y = pose.hip[1] - 109 + Math.sin(a) * (18 + 21 * u);
      line(
        x,
        y,
        x + Math.cos(a) * 11,
        y + Math.sin(a) * 11,
        j % 2 ? "white" : "#ffdc62",
        3,
      );
    }
    c.restore();
  }
  drawLeg(p, pose.legs[0], true, k);
  drawArm(p, pose.arms[0], true, k, pose);
  drawLeg(p, pose.legs[1], false, k);
  oval(...pose.hip, 19, 14, "#20243b", pose.tilt);
  drawJersey(p, pose, k);
  drawArm(p, pose.arms[1], false, k, pose);
  c.restore();
}
