// All stems share a single sample clock. Equal rates keep their bars aligned.
function soundtrack(ctx) {
  const master = ctx.createGain(),
    band = ctx.createGain();
  master.connect(ctx.destination);
  band.connect(master);
  band.gain.value = 0;
  const tracks = [],
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function breeze(freq, q, vol, seconds, mod = 0) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = noise;
    src.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    src.connect(filter).connect(gain).connect(master);
    gain.gain.value = vol;
    const t = ctx.currentTime;
    if (seconds) {
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    }
    if (mod) {
      const wave = ctx.createOscillator(),
        depth = ctx.createGain();
      wave.frequency.value = mod;
      depth.gain.value = vol * 0.8;
      wave.connect(depth).connect(gain.gain);
      wave.start();
    }
    src.start(t, (t * 0.73) % 3);
    if (seconds) src.stop(t + seconds);
    return filter;
  }
  const air = breeze(330, 0.8, 0.059, 0, 0.13);
  const leaves = breeze(1700, 1, 0.022, 0, 0.21);
  breeze(6100, 24, 0.009, 0, 15);
  const effects = {
    shoe: [1600, 2, 0.19, 0.12],
    jump: [430, 1, 0.19, 0.29],
    slide: [2400, 1, 0.33, 0.62],
    palm: [1900, 0.8, 0.53, 0.17],
    pass: [740, 1, 0.35, 0.23],
    net: [3700, 3, 0.18, 0.27],
    breath: [1060, 1, 0.1, 0.56],
    wind: [610, 0.8, 0.39, 0.87],
    fire: [180, 1, 0.64, 0.76],
  };
  let victory,
    ending,
    bird = 2,
    nextFlow = 0,
    beat = 0,
    last = "",
    ready = false,
    pending = location.protocol !== "file:";
  if (location.protocol !== "file:")
    Promise.all(
      [
        "shore",
        "strings",
        "drums",
        "rush",
        "choir",
        "crimson",
        "peak",
        "valley",
        "moon",
        "frozen",
        "victory",
      ].map(async (n) => {
        const res = await fetch("music/" + n + ".mp3");
        if (!res.ok) throw Error(n);
        return ctx.decodeAudioData(await res.arrayBuffer());
      }),
    )
      .then((buffers) => {
        victory = buffers.pop();
        const when = ctx.currentTime + 0.08;
        for (const buffer of buffers) {
          const src = ctx.createBufferSource(),
            gain = ctx.createGain();
          src.buffer = buffer;
          src.loop = true;
          src.loopEnd = 16;
          src.connect(gain).connect(band);
          gain.gain.value = 0;
          src.start(when);
          tracks.push({ src, gain });
        }
        ready = true;
      })
      .catch(() => console.warn("Accompagnement de secours actif"))
      .finally(() => {
        pending = false;
      });
  return {
    get ready() {
      return ready;
    },
    effect(name) {
      if (ctx.state === "running") breeze(...effects[name]);
    },
    update(state, paused, level, heat, quiet) {
      const place = matchConfig.venue;
      const key = [place, state, paused, level, heat, quiet, ready].join();
      const t = ctx.currentTime;
      if (t > bird && !paused && level < 2) {
        bird = t + 7 + Math.sin(t) * 3;
        tone(2300, 0.16, 0.012, "sine", 3560);
        tone(3000, 0.22, 0.011, "sine", 2090, 0.17);
      }
      if (!paused && state === "play" && t >= nextFlow) {
        const lead = team.find((p) => p.flowTime > 0);
        if (lead) {
          const notes = [293.66, 349.23, 392, 440, 523.25, 587.33];
          const note = notes[(lead.id + [0, 2, 4, 1][beat++ % 4]) % 6];
          tone(
            note,
            0.28,
            0.034,
            lead.id % 2 ? "triangle" : "sine",
            null,
            0,
            band,
          );
          nextFlow = t + 0.25 / (1 + heat * 0.32);
        }
      }
      if (last !== key) {
        last = key;
        air.frequency.setTargetAtTime(
          [330, 126, 207, 512, 292, 1100][place],
          t,
          0.22,
        );
        leaves.frequency.setTargetAtTime(
          [1700, 800, 2300, 4200, 1340, 3300][place],
          t,
          0.22,
        );
        master.gain.setTargetAtTime(paused && state !== "end" ? 0 : 1, t, 0.05);
        band.gain.setTargetAtTime(
          state === "end" ? 0 : quiet ? 0.06 : 1,
          t,
          0.09,
        );
        tracks.forEach(({ src, gain }, i) => {
          src.playbackRate.setTargetAtTime(1 + heat * 0.32, t, 0.24);
          if (i === 0 || i > 4) {
            const lead = i ? i - 4 : 0;
            gain.gain.setTargetAtTime(place === lead ? 0.26 : 0, t, 0.25);
            return;
          }
          gain.gain.setTargetAtTime(
            [0.26, 0.15, 0.28, 0.13, 0.14][i] *
              Number(level >= [0, 1, 1, 2, 3][i]),
            t,
            0.38,
          );
        });
        if (state === "end" && victory && !ending) {
          ending = ctx.createBufferSource();
          ending.buffer = victory;
          const g = ctx.createGain();
          g.gain.value = 0.36;
          ending.connect(g).connect(master);
          ending.start(t + 0.1);
        } else if (state !== "end" && ending) {
          ending.stop();
          ending = null;
        }
      }
      return ready || pending;
    },
  };
}
