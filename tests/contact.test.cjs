const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "game.js"), "utf8");

// Exercise the actual game loop with a silent DOM and a repeatable opponent.
function match(scenario) {
  const el = { getContext: () => ({}) };
  return vm.runInNewContext(source + "\nMath.random=()=>.5;\n" + scenario, {
    window: {},
    document: { querySelector: () => el, querySelectorAll: () => [] },
    Image: class {
      decode() {}
    },
    requestAnimationFrame() {},
    assert,
  });
}

test("Les deux services quittent réellement les avant-bras", () => {
  match(`
 for(const i of [0,1]){
  setup(i);serve()
  for(let j=0;j<120&&phase==="toss";j++)step(tick)
  assert.equal(phase,"play")
  assert.equal(ball.last,i)
  assert.ok(touches(team[i]))
  assert.ok(ball.vx*facing(team[i])>0)
  const x=ball.x,y=ball.y
  simulate(.03)
  assert.equal(ball.x,x);assert.equal(ball.y,y)
 }`);
});
test("Aucune réception derrière le dos ou trop loin", () => {
  match(`
 for(const offset of [-50,245]){
  restart();phase="play"
  Object.assign(ball,{x:team[0].x+offset,y:495,vx:-120,vy:630,last:1})
  press('a');simulate(.2)
  assert.equal(phase,"point")
  assert.equal(team[1].score,1)
 }`);
});
test("Réception anticipée sur une balle rapide même après relâchement de A", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:514,y:407,vx:-700,vy:520,last:1})
 press("a");keys.clear()
 for(let j=0;j<60&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"pass")
 assert.ok(touches(team[0]))
 assert.ok(ball.vx>0&&ball.vy<0)
 `);
});
test("Le smash touche la paume et ne traverse pas le filet", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:557,y:300,vx:-450,vy:70,last:1})
 press("z")
 for(let j=0;j<160&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"spike")
 assert.ok(touches(team[0]))
 for(let j=0;j<240&&ball.x<640;j++)step(tick)
 assert.ok(ball.x>=640&&ball.y<364)
 `);
});
test("Un ballon trop bas rebondit du côté du frappeur", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:590,y:400,vx:650,vy:50,last:0})
 simulate(.075)
 assert.ok(ball.vx<0&&ball.x<640)
 `);
});
test("Même échange à 30, 60 et 144 images par seconde", () => {
  const trajectories = [30, 60, 144].map((fps) =>
    match(`
 serve()
 for(let i=0;i<${fps}*2;i++)simulate(1/${fps})
 assert.equal(ball.last,1)
 assert.equal(ball.magic,true)
 ;[ball.x,ball.y]
 `),
  );
  for (const [x, y] of trajectories)
    assert.ok(Math.hypot(x - trajectories[0][0], y - trajectories[0][1]) < 3);
});
test("Espace et Z déclenchent un seul saut dans les deux ordres", () => {
  for (const first of [" ", "z"]) {
    for (const ms of [0, 25, 60, 90])
      match(`
   phase="play"
   Object.assign(ball,{x:557,y:300,vx:-450,vy:70,last:1})
   press("${first}");simulate(${ms}/1000)
   press("${first === "z" ? " " : "z"}")
   let jumps=0,spikes=0
   for(let j=0;j<390;j++){
     const wasUp=team[0].h>0,old=impact
     step(tick)
     if(!wasUp&&team[0].h>0)jumps++
     if(old!==impact&&team[0].hit==="spike"){
       assert.ok(touches(team[0]))
       spikes++
     }
   }
   assert.equal(jumps,1)
   assert.equal(spikes,1)
  `);
  }
});
test("Z en plein saut conserve la vitesse verticale", () => {
  match(`
  phase="play";press(" ");simulate(.23)
  const p=team[0],speed=p.vy
  assert.ok(p.h>0)
  press("z")
  assert.equal(p.vy,speed)
  assert.ok(p.swing>0)
 `);
});

test("Sora couvre les services courts et longs sans déplacement manuel", () => {
  match(`
 for(const aim of [.02,.5,.98])for(const pos of [175,445])for(const early of [true,false]){
   restart();setup(1);team[0].x=pos;Math.random=()=>aim
   serve()
   for(let j=0;j<120&&phase==="toss";j++)step(tick)
   if(early){press("z");keys.clear()}
   else{
     simulate(.54);press(" ");keys.clear()
     simulate(.32);press("z");keys.clear()
   }
   for(let j=0;j<430&&ball.last;j++)step(tick)
   assert.equal(team[0].hit,"spike")
   assert.ok(touches(team[0]))
   assert.ok(ball.vx>0)
 }
 `);
});
test("Le saut seul laisse le temps de déclencher Z en l'air", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:557,y:300,vx:-450,vy:70,last:1})
 press(" ");keys.clear();simulate(.32)
 assert.ok(team[0].h>0)
 assert.equal(ball.last,1)
 press("z");keys.clear()
 for(let j=0;j<80&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"spike")
 assert.ok(touches(team[0]))
 `);
});
test("Sur une balle trop basse, Z sauve l'échange en manchette", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:502,y:442,vx:-625,vy:410,last:1})
 press("z");keys.clear()
 for(let j=0;j<80&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"pass")
 assert.ok(touches(team[0]))
 `);
});
