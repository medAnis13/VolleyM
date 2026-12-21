// Run against a static HTTP server. The fixed clock lets tests inspect exact frames.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
for (const fallback of [false, true]) {
  test(
    fallback
      ? "Tactile, mouvements réduits et secours Canvas"
      : "WebGL, audio et bilan de match",
    async () => {
      const browser = await chromium.launch({
        executablePath:
          process.env.CHROMIUM ||
          (fs.existsSync("/usr/bin/chromium")
            ? "/usr/bin/chromium"
            : undefined),
        args: [fallback ? "--disable-webgl" : "--enable-unsafe-swiftshader"],
      });
      try {
        const errors = [];
        const page = await browser.newPage({
          viewport: fallback
            ? { width: 844, height: 390 }
            : { width: 1280, height: 720 },
          hasTouch: fallback,
          reducedMotion: fallback ? "reduce" : "no-preference",
        });
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => {
          if (m.type() === "error") errors.push(m.text());
        });
        await page.addInitScript(() => {
          window.requestAnimationFrame = () => {};
        });
        await page.goto(process.env.ASTRA_URL || "http://localhost:3000/");
        await page.evaluate(async () => {
          await Promise.all(
            [
              bg,
              sheet,
              faces,
              runner,
              guardians,
              netSheet,
              reactions,
              diveSheet,
              arenas,
              squad,
              sea,
              moon,
              portraits,
              saves,
              renActions,
            ].map((s) => s.decode()),
          );
          render();
        });
        assert.equal(await page.evaluate(() => !!scenery), !fallback);
        const action = async (selector) =>
          fallback ? page.tap(selector) : page.click(selector);
        await action("#serve");
        await page.waitForFunction(() => ensemble?.ready, null, {
          polling: 100,
          timeout: 15000,
        });
        const state = await page.evaluate(() => {
          simulate(0.5);
          music();
          const save = c.save.bind(c),
            restore = c.restore.bind(c);
          let depth = 0;
          c.save = () => {
            depth++;
            save();
          };
          c.restore = () => {
            depth--;
            restore();
          };
          tape = 0.25;
          const before = c.getTransform().toString();
          court();
          const stable = before === c.getTransform().toString();
          for (let i = 0; i < 4; i++) {
            team[0].stride = (i * Math.PI) / 2;
            team[0].run = 205;
            rally = [0, 5, 9, 14][i];
            weather = strength();
            daylight = i / 3;
            render();
            music();
          }
          return [stable, depth, phase, audio.state];
        });
        assert.deepEqual(state, [true, 0, "play", "running"]);
        await action("#pause");
        await action("#album");
        assert.equal(await page.locator("#gallery").isVisible(), true);
        await action("#resume");
        await page.evaluate(() => {
          team.forEach((p) => (p.score = 6));
          setup(1);
          score();
          serve();
          simulate(0.42);
          press("z", 100);
          release("z");
          press("z", 280);
          release("z");
          for (let i = 0; i < 440 && ball.last; i++) step(tick);
          simulate(0.17);
          render();
          music();
        });
        assert.equal(await page.evaluate(() => stats.wind), 1);
        await page.evaluate(() => {
          point(0);
          simulate(3);
          render();
        });
        assert.equal(await page.locator("h1").innerText(), "VICTOIRE !");
        assert.equal(await page.locator("#numbers strong").count(), 5);
        await action("#reset");
        assert.deepEqual(
          await page.evaluate(() => [
            phase,
            paused,
            stats.longest,
            stats.wind,
            team[0].score,
          ]),
          ["serve", false, 0, 0, 0],
        );
        await page.evaluate(() => render());
        await action("#choose");
        await action("#pool button:nth-child(5)");
        await action(".duelist:last-child");
        await action("#pool button:nth-child(3)");
        await action("#level button:nth-child(4)");
        await action("#venue button:nth-child(6)");
        await action("#play");
        await page.waitForFunction(
          () => document.activeElement === canvas,
          null,
          { polling: 50 },
        );
        assert.deepEqual(
          await page.evaluate(() => {
            render();
            return [
              hero(team[0]).name,
              hero(team[1]).name,
              matchConfig.venue,
              matchConfig.level,
              window.picking,
              paused,
            ];
          }),
          ["Mio", "Daichi", 5, 3, false, false],
        );
        await page.evaluate(() => {
          for (let id = 0; id < 6; id++) {
            Object.assign(matchConfig, {
              venue: id,
              picks: [id, (id + 1) % 6],
            });
            restart();
            syncTeams();
            render();
            phase = "play";
            weather = 1;
            rally = 15;
            for (const p of team) {
              p.flowTime = 5;
              p.guard = true;
              p.h = 105;
            }
            render();
            music();
            for (const p of team) {
              p.h = 0;
              p.guard = false;
              p.dive = { time: 0.12, slide: 0.3, recovery: 0, dir: facing(p) };
            }
            render();
            point(0);
            for (const p of team) {
              p.dive = null;
              p.reaction = 0.4;
            }
            render();
          }
        });
        assert.deepEqual(errors, []);
      } finally {
        await browser.close();
      }
    },
  );
}
