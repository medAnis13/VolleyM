const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = ["duel.js", "motion.js", "game.js"]
  .map((file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8"))
  .join("\n");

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
   press("${first}")
   let jumps=0,spikes=0
   for(let j=0;j<390;j++){
     if(j===Math.round(${ms}/1000/tick))press("${first === "z" ? " " : "z"}")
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
test("Services et manchettes montent au-dessus des joueurs, sous le score", () => {
  match(`
 for(const i of [0,1])for(const serving of [true,false]){
   restart();setup(i)
   if(serving){
     serve()
     for(let j=0;j<120&&phase==="toss";j++)step(tick)
   }else{
     phase="play";ball.y=520;strike(team[i],false)
   }
   assert.ok(ball.vy<0)
   while(ball.vy<0)advance(tick)
   assert.ok(ball.y>130&&ball.y<170)
   assert.ok(Math.abs(ball.y-(serving?164:143))<1)
 }
 `);
});
test("Chaque smash descend dès la paume et franchit le filet, même en visant court", () => {
  match(`
 for(const i of [0,1])for(const fire of [false,true])for(const aim of [-1,0,1]){
  for(const [x,y] of [[320,202],[460,275],[570,318]]){
    restart();phase="play"
    Math.random=()=>aim===-1?.99:.1
    if(aim)keys.add(aim<0?"arrowleft":"arrowright")
    team[i].charge=fire?1:0
    Object.assign(ball,{x:i?1280-x:x,y})
    strike(team[i],true)
    assert.equal(team[i].hit,"spike")
    assert.ok(ball.vy>0)
    let crossed=false
    while(ball.y<ground){
      const previous=ball.y
      advance(tick)
      assert.ok(ball.y>previous)
      if(Math.abs(ball.x-640)<3){
        crossed=true;assert.ok(ball.y+radius<383)
      }
    }
    assert.ok(crossed)
    assert.ok(ball.x>40&&ball.x<1240)
  }
 }
 `);
});
test("Une balle sous la bande du filet appelle une manchette, pas un smash montant", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:490,y:389,vx:-380,vy:350,last:1})
 press("z")
 assert.ok(team[0].rescue)
 for(let j=0;j<110&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"pass")
 assert.ok(ball.vy<0)
 `);
});

test("Double Z arme le vent et ne dépense la jauge qu'au contact", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:557,y:300,vx:-450,vy:70,last:1})
 press("z",0);keys.clear();press("z",190)
 assert.ok(team[0].wind)
 assert.equal(team[0].charge,1)
 for(let j=0;j<160&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"spike")
 assert.equal(team[0].charge,0)
 assert.ok(ball.magic&&ball.gust)
 assert.equal(shots.at(-1).kind,"wind")
 `);
});
test("Le deuxième Z peut arriver juste après le contact", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:557,y:300,vx:-450,vy:70,last:1})
 press("z",0);keys.clear()
 for(let j=0;j<160&&ball.last;j++)step(tick)
 assert.ok(!ball.magic)
 press("z",245)
 assert.ok(ball.magic&&ball.gust)
 `);
});
test("E, l'appui maintenu et deux appuis espacés ne consomment pas la jauge", () => {
  match(`
 phase="play";Object.assign(ball,{x:500,y:300,vx:460,vy:50,last:0})
 press("e",0);press("z",25);press("z",75);keys.clear();press("z",410)
 assert.equal(team[0].charge,1)
 assert.ok(!ball.magic)
 `);
});
test("Double A sauve une balle éloignée des deux côtés et Sora se relève", () => {
  match(`
 for(const dir of [-1,1]){
 restart();phase="play"
 const p=team[0];p.x=dir>0?85:540
 Object.assign(ball,{x:dir>0?746:355,y:dir>0?240:300,vx:dir>0?-400:-480,vy:180,last:1})
 press("a",0);keys.clear();simulate(.115);press("a",115);keys.clear()
 assert.equal(p.dive.dir,dir)
 for(let j=0;j<155&&ball.last;j++)step(tick)
 assert.equal(p.hit,"pass")
 assert.ok(touches(p))
 assert.ok(ball.vx>0&&ball.vy<0)
 assert.ok(impact.heroic&&slow>0)
 simulate(.9)
 assert.equal(p.dive,null)
 for(let j=0;j<240&&ball.x<640;j++)step(tick)
 assert.ok(ball.x>640)
 }
 `);
});

test("Les réactions attendent l’atterrissage et gardent le rythme du service", () => {
  match(`
 for(const winner of [0,1]){
   restart()
   const p=team[winner]
   p.h=60;p.vy=-80
   point(winner)
   simulate(.15)
   assert.equal(p.reaction,0)
   assert.ok(team[1-winner].reaction>0)
   simulate(.6)
   assert.ok(p.reaction>0)
   assert.equal(server,winner)
   simulate(.69)
   assert.equal(phase,"point")
   simulate(.03)
   assert.equal(phase,"serve")
   assert.ok(team.every(q=>q.reaction===0))
 }
 `);
});
test("Le dernier point montre les deux réactions avant la fin", () => {
  match(`
 team[1].score=6
 point(1);simulate(.8)
 assert.equal(phase,"point")
 assert.ok(team.every(p=>p.reaction>0))
 simulate(.7)
 assert.equal(phase,"end")
 assert.equal(team[1].score,7)
 `);
});

test("Maintenir Z accélère le smash, le relâcher au cercle doré ajoute le bonus parfait", () => {
  match(`
 const speeds=[]
 for(const mode of ["tap","charge","perfect"]){
   restart();setup(1);serve()
   while(phase==="toss")step(tick)
   press("z")
   if(mode==="tap")release("z")
   for(let j=0;j<500&&ball.last;j++){
     if(mode==="perfect"&&team[0].approach?.time<.10)release("z")
     step(tick)
   }
   assert.equal(team[0].hit,"spike")
   assert.equal(impact.perfect,mode==="perfect")
   speeds.push(ball.vy)
 }
 assert.ok(speeds[2]>speeds[1]&&speeds[1]>speeds[0])
 `);
});
test("A au dernier instant arme la contre-attaque pour un seul smash", () => {
  match(`
 phase="play"
 Object.assign(ball,{x:420,y:475,vx:-380,vy:430,last:1})
 press("a")
 for(let j=0;j<80&&ball.last;j++)step(tick)
 assert.ok(team[0].boost)
 Object.assign(ball,{x:490,y:212,last:1})
 strike(team[0],true)
 assert.ok(impact.bonus>0)
 assert.equal(team[0].boost,false)
 `);
});
test("Z puis A dépose une feinte derrière le filet", () => {
  match(`
 setup(1);serve();while(phase==="toss")step(tick)
 press("z");simulate(.4);press("a")
 for(let j=0;j<450&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"tip")
 assert.ok(touches(team[0]))
 while(ball.x<640)advance(tick)
 assert.ok(ball.y<360)
 while(ball.y<ground)advance(tick)
 assert.ok(Math.abs(ball.x-735)<5)
 `);
});
test("Espace au filet intercepte le smash à la main", () => {
  match(`
 phase="play";team[0].x=545
 Object.assign(ball,{x:840,y:214,last:1})
 strike(team[1],true)
 press(" ")
 for(let j=0;j<200&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"block")
 assert.equal(team[0].flow,20)
 assert.ok(touches(team[0]))
 assert.ok(ball.vx>0)
 `);
});
test("L'intensité augmente, plafonne et se réinitialise au service", () => {
  match(`
 phase="play"
 const pace=[]
 for(let j=0;j<15;j++){
   Object.assign(ball,{x:j%2?890:390,y:515})
   strike(team[j%2],false);pace.push(intensity())
 }
 assert.ok(pace[1]<pace[4]&&pace[4]<pace[8])
 assert.equal(pace[14],1)
 setup(1);assert.equal(rally,0);assert.equal(intensity(),0)
 `);
});
test("Les paliers suivent les renvois et la météo se dissipe au point", () => {
  match(`
  phase="play"
  for(const [count,level] of [[4,0],[5,1],[8,1],[9,2],[13,2],[14,3]]){
    rally=count
    assert.equal(stage(),level)
  }
  weatherStep(1);assert.equal(weather,1)
  panel(true);step(.1);assert.equal(elapsed,1)
  panel(false);point(0)
  assert.equal(intensity(),0)
  weatherStep(.5);assert.ok(weather>0&&weather<1)
  weatherStep(1);assert.equal(weather,0);assert.equal(elapsed,1)
  setup(0);assert.equal(stage(),0);assert.equal(elapsed,0)
  `);
});
test("Dernier souffle à 6–6, pouvoirs prêts et Éveil dès le premier service", () => {
  match(`
 for(const p of team){p.score=6;p.charge=0}
 setup(1);serve()
 while(phase==="toss")step(tick)
 assert.equal(stage(),3);assert.equal(intensity(),1);assert.equal(rally,0)
 assert.ok(team.every(p=>p.charge===1))
 point(1);simulate(3);assert.equal(phase,"end")
 restart();assert.equal(stage(),0);assert.ok(team.every(p=>p.charge===player(p.i).charge))
 `);
});
test("La paume de Sora suit le bras droit pendant l'armement puis au contact", () => {
  match(`
 const p=team[0];p.h=185;p.until=.4
 const [back]=joints(p)
 assert.ok(back[0]<p.x)
 p.until=0
 const [palm]=joints(p)
 assert.ok(palm[0]>p.x+45)
 assert.ok(palm[1]<floor-p.h-180)
 phase="play";rally=13;p.timedZ=clock
 Object.assign(ball,{x:palm[0],y:palm[1],last:1})
 strike(p,true)
 assert.equal(shots.at(-1).kind,"ultimate")
 assert.ok(touches(p))
 `);
});

test("Le ballon reste sur la paume pendant la respiration et part sans décalage", () => {
  match(`
  for (const i of [0, 1]) {
    const p = team[i];
    for (let j = 0; j < 24; j++) {
      clock = j * Math.PI / 36;
      setup(i);
      step(tick);
      const palmY = floor - (i ? 190 : 191) * scale * idleStretch(p);
      assert.ok(Math.abs((ball.x - p.x) * facing(p) - 43) < 2);
      assert.ok(Math.abs(ball.y + radius - palmY - 3) < 0.01);
      const {x, y} = ball;
      serve();
      assert.equal(ball.x, x);
      assert.equal(ball.y, y);
      for (let k = 0; k < 120 && phase === "toss"; k++) step(tick);
      assert.equal(phase, "play");
      assert.ok(touches(p));
    }
  }`);
});
test("Service sauté et service chargé avec les six joueurs", () => {
  match(`
 for(let id=0;id<6;id++){
 matchConfig.picks=[id,(id+1)%6]
 for(const key of [" ","z","a"]){
 restart();press(key)
 if(key==="z"){simulate(.95);assert.equal(team[0].power,1)}
 release(key)
 for(let n=0;n<340&&phase==="toss";n++)step(tick)
 assert.equal(phase,"play",id+" "+key)
 assert.equal(ball.spiked,key===" ")
 assert.ok(touches(team[0]))
 if(key!==" ")assert.ok(Math.abs(ball.y-ball.vy**2/(2*gravity)-(key==="z"?274:164))<1)
 }
 }`);
});
test("A puis Z prépare une passe et un smash après relâchement des touches", () => {
  match(`
 phase="play";Object.assign(ball,{x:650,y:264,vx:-410,vy:94,last:1})
 press("a");press("z");release("a");release("z")
 for(let j=0;j<240&&!ball.self;j++)step(tick)
 assert.ok(ball.self&&team[0].approach)
 assert.ok(ball.vy<0)
 for(let j=0;j<450&&ball.self;j++)step(tick)
 assert.equal(team[0].hit,"spike")
 assert.ok(ball.vy>0&&ball.vx>0&&!ball.self)
 `);
});
test("Le FLOW se conserve entre les points et se fige en pause", () => {
  match(`
 const p=team[0];p.charge=0
 for(const value of [10,15,20,25,15,15])gainFlow(p,value)
 assert.equal(p.flowTime,7);assert.equal(p.charge,1)
 setup(1);panel(true);simulate(.7);panel(false)
 assert.equal(p.flowTime,7)
 serve();simulate(.5);assert.ok(Math.abs(p.flowTime-6.5)<.01)
 restart();assert.equal(team[0].flowTime,0)
 `);
});
test("Les six pouvoirs suivent le joueur sur chaque côté du filet", () => {
  match(`
 for(let id=0;id<6;id++)for(let i=0;i<2;i++){
 matchConfig.picks[i]=id;restart();phase="play"
 const p=team[i];p.flowTime=4
 Object.assign(ball,{x:i?850:430,y:205,vx:facing(p)*720,vy:40,last:i})
 useElement(p)
 assert.equal(p.charge,0)
 assert.ok(ball.magic&&ball.ultimate)
 assert.ok([ball.gust,ball.flame>1,p.shield===2,p.blink===2,p.boost&&ball.gust,opponent(p).frost<.6][id])
 }`);
});
test("Plongeon près de la ligne de fond et bonus de sauvetage", () => {
  match(`
 phase="play";team[0].x=49
 Object.assign(ball,{x:237,y:320,vx:-375,vy:200,last:1})
 startDive(team[0]);assert.ok(team[0].dive.line)
 for(let j=0;j<180&&ball.last;j++)step(tick)
 assert.equal(team[0].hit,"pass");assert.equal(team[0].flow,25)
 `);
});
test("L’IA mémorise les frappes pendant un match et réinitialise sa lecture à la revanche", () => {
  match(`
 for(const level of [0,1,2,3]){
 matchConfig.level=level;restart()
 for(let n=0;n<6;n++)planAI(760,true,false,false,false)
 assert.ok(stats.habits.short>.8)
 const home=team[1].home
 if(level)assert.ok(home<971)
 setup(0)
 for(let n=0;n<6;n++)planAI(1180,false,true,false,false)
 assert.ok(stats.habits.spike>.8)
 if(level)assert.ok(team[1].home>home)
 restart()
 assert.equal(stats.habits.spike,0)
 }
 `);
});
test("Le pied en appui reste fixe sur le terrain dans les deux sens", () => {
  match(`
 for(const i of [0,1])for(const direction of [-1,1]){
 const p=team[i];p.run=direction*410
 Object.assign(p.motion,{cycle:.2,pace:1,velocity:p.run*facing(p)/460})
 const x=()=>p.x+facing(p)*skeleton(p).legs[0].foot[0]
 const planted=x()
 for(let n=0;n<18;n++){
 p.x+=p.run*tick;advanceMotion(p,tick)
 assert.ok(Math.abs(x()-planted)<.001)
 }
 }`);
});
test("La main visible suit la zone de contact des six smashs et manchettes", () => {
  match(`
 for(let id=0;id<6;id++)for(const key of ["z","a"]){
 matchConfig.picks=[id,(id+1)%6]
 restart();setup(1);serve();simulate(.42);press(key)
 const p=team[0]
 for(let j=0;j<600&&ball.last;j++)step(tick)
 assert.equal(p.hit,key==="z"?"spike":"pass")
 const hand=skeleton(p).arms[1].hand
 const [x,y]=joints(p)[1]
 assert.ok(Math.hypot(p.x+hand[0]-x,floor-p.h+hand[1]-y)<.1)
 }`);
});
test("La pose ne dépend ni du rendu ni de la fréquence de l’écran", () => {
  match(`
 const snapshots=[]
 for(const fps of [30,60,120]){
 restart();clock=0;accumulator=0;setup(1);serve()
 for(let i=0;i<fps*.5;i++)simulate(1/fps)
 press("z")
 for(let i=0;i<fps;i++)simulate(1/fps)
 const p=team[0],a=skeleton(p)
 assert.equal(JSON.stringify(a),JSON.stringify(skeleton(p)))
 snapshots.push(a)
 }
 for(const s of snapshots.slice(1))assert.ok(Math.abs(s.hip[1]-snapshots[0].hip[1])<.2)
 `);
});
test("Le plongeon des deux côtés se termine en appui sans traverser le sol", () => {
  match(`
 for(const dir of [-1,1]){
 restart();phase="play"
 const p=team[0];p.x=dir>0?85:540
 Object.assign(ball,{x:dir>0?746:355,y:dir>0?240:300,vx:dir>0?-400:-480,vy:180,last:1})
 startDive(p)
 for(let j=0;j<330;j++){
 step(tick)
 const s=skeleton(p)
 for(const leg of s.legs){
 assert.ok(leg.foot[1]+12*Math.cos(leg.angle)+26*Math.sin(leg.angle)<=.001)
 }
 if(p.hit==="pass"&&p.pose===.27){
 const hand=s.arms[1].hand
 assert.ok(Math.abs(p.x+hand[0]*s.facingDive-joints(p)[1][0])<.1)
 }
 }
 assert.equal(p.dive,null)
 assert.equal(p.motion.slide,0)
 }
 `);
});
