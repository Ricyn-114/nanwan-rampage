import assert from 'node:assert/strict';
import {Game,defaultProfile,repairProfile,settle} from '../src/game.mjs';
import {distance,clamp,wrap} from '../src/drive.mjs';
import {free,clear} from '../src/paths.mjs';
import {switchHero,installPower} from '../src/fleet.mjs';
import {trial} from '../src/trial.mjs';
import {wave,advanceWaves} from '../src/demolition-wave.mjs';
import {Demolition} from '../src/demolition.mjs';

const profile=repairProfile({paint:2,bank:85000,armor:2,guideSeen:true});
assert.equal(profile.paint0,2);
assert(switchHero(profile,1));assert.equal(profile.paint,1);profile.paint=3;
assert(switchHero(profile,0));assert.equal(profile.paint,2);
assert(switchHero(profile,1));assert.equal(profile.paint,3);
assert.equal(profile.bank,75200);
assert(installPower(profile,2));assert.equal(profile.bank,60000);
const saved=repairProfile(JSON.parse(JSON.stringify(profile)));assert.deepEqual(saved,profile);
assert(!installPower(saved,4));assert.equal(saved.bank,60000);
const ball=trial(saved,4,'power');
for(let i=0;i<226;i++){
 ball.step({power:i===0||i===97});
 if(i===96)assert(!ball.power.ball.flying&&ball.copsHit>=3);
 if(i===98)assert(ball.power.ball.flying);
}
assert(ball.copsHit>=5&&!ball.power.ball&&ball.t<ball.power.ready);
for(const n of [1,2,3]){
 const sample=trial({...profile,demolition:true},n,'power');
 sample.step({power:true,gas:1});
 assert(!sample.demolition&&sample.power.active);
 if(n===2)assert.equal(sample.power.cargo.length,3);
 if(n===3)assert(sample.power.thrust);
 sample.step({power:true,gas:1});
 assert(!sample.power.cargo.length&&!sample.power.anchor);
 sample.finish('wrecked');assert(!settle(profile,sample));
}
function control(g,risk){
 const c=g.car,m=g.mission,t=m.target;
 const t1=m.route.slice(1).find(o=>distance(o,c)>5)||t;
 const gap=wrap(Math.atan2(t1.z-c.z,t1.x-c.x)-c.a);
 const turn=clamp((gap-c.w*.1)*2.42,-1,1);
 const hook=g.heli.active&&g.heli.mark&&g.skyhook.phase==='idle';
 if(m.boat&&m.level<risk)return {switchTarget:true};
 if(g.t-c.recent<.42&&!g.rush)return {turn:-Math.sign(turn),gas:-1};
 return {turn,gas:1,drift:Math.abs(gap)>1.32,flip:Math.abs(gap)>2.5&&!g.flick,
   hook:!!hook,pulse:g.captured>.1&&m.emp,
   boost:g.wait<=0&&(g.captured>.08||g.shock>0||!m.boat&&Math.abs(gap)<.34&&distance(t,c)<20)};
}
// A clean run-up breaks two layers, a point-blank punch breaks just one.
// Neither may remove the three-layer bunker from collision prematurely.
for(const runUp of [false,true]){
 const g=new Game({...defaultProfile(),demolition:true,chapter:3}),m=g.mission;
 const p=m.plots.find(q=>q.body.kind==='bunker'),b=p.body;
 const left={x:b.x-b.w/2,z:b.z};
 m.bonus=p;m.hot={x:left.x-3,z:b.z,axis:'x',s:-1};
 Object.assign(g.car,{x:left.x-4,z:b.z,a:0,vx:27});
 g.lastBoost=runUp?-.21:0;g.rush=.67;g.wait=2;
 m.impact(g,g.car);
 assert.equal(p.hp,runUp?1:2);assert.equal(g.rush,0);
 assert.ok(g.car.vx<0&&g.wait<=.42);
 assert.ok(g.solids.includes(b)&&!free(b.x,b.z));
 assert.equal(m.count,0);
 m.impact(g,g.car);
 assert.equal(p.hp,runUp?1:2);
 g.t=.5;
 m.damage(g,p,2,left);
 assert.ok(free(b.x,b.z));
 assert.equal(m.chain,1);assert.equal(m.charge,1);
 const q=m.plots.find(o=>o.hp&&o!==m.bonus);
 g.t=4.5;g.wait=1;
 m.damage(g,q,3,q.body);assert.equal(m.chain,2);assert.equal(g.wait,0);
 assert.equal(m.charge,3);
 const last=m.plots.find(o=>o.hp);
 g.t=8.6;m.damage(g,last,3,last.body);
 assert.equal(m.chain,1);assert.equal(m.bestChain,2);
 assert.equal(m.charge,4);
 m.impact(g,g.car);assert.equal(m.bursts,0);
 g.t+=.1;g.fire();m.impact(g,g.car);
 assert.equal(m.bursts,1);assert.equal(m.charge,0);
 assert.equal(m.burstLeft,4.5);
}
{
 // Full meter, one press. Drive through two actual buildings with no
 // steering, no second press and no level upgrades.
 const g=new Game({...defaultProfile(),demolition:true}),m=g.mission;
 m.charge=4;
 for(let i=0;i<280;i++)g.step({gas:1,boost:i===0});
 assert.equal(m.bursts,1);assert.equal(m.charge,0);
 assert(m.bestBurst>=2&&m.dominoes>=2&&g.car.z<-55);
 for(let i=0;i<145;i++)g.step({});
 assert.equal(m.burstLeft,0);
}
{
 const g=new Game({...defaultProfile(),demolition:true},123,1),m=g.mission;
 m.burstLeft=4.5;
 m.damage(g,m.bonus,3,m.hot,true);
 const first=m.raw,link=m.links[0];
 assert(link);assert.equal(m.dominoes,0);
 g.t=link.end-.01;advanceWaves(g,m);assert.equal(m.count,1);
 g.t=link.end+.01;advanceWaves(g,m);assert.equal(m.dominoes,1);
 assert.equal(m.raw-first,Math.round(first*.25*1.1));
 assert.equal(m.marked,1);assert.equal(m.charge,0);
 g.t=m.links[0].end+.01;advanceWaves(g,m);
 assert.equal(m.dominoes,2);assert.equal(m.links.length,0);
 assert(m.plots.every(p=>!p.pending));
}
{
 const g=new Game({...defaultProfile(),demolition:true}),m=g.mission;
 const cop=g.cops[0],tank=g.tank,c=g.car;
 for(const [i,b] of [cop,tank].entries()){
   Object.assign(b,{x:c.x+(i?9:-9),z:c.z,y:0,active:true,alive:true});
 }
 wave(g,m,c);
 g.t=.1;advanceWaves(g,m);assert(cop.alive&&tank.alive);
 g.t=.35;advanceWaves(g,m);assert(!cop.alive&&tank.alive&&tank.stun>0);
 assert.equal(m.swept,1);
 wave(g,m,c,true);g.t=.67;advanceWaves(g,m);
 assert(!tank.alive);assert.equal(m.swept,2);
 advanceWaves(g,m);assert.equal(m.swept,2);
}
const streak=defaultProfile();
for(const stage of [1,2,3,4,5,6]){
 const p={...defaultProfile(),demolition:true,chapter:stage};
 const g=new Game(p),m=g.mission,n=g.solids.length;
 const risk=stage===1?1:0;
 let b;
 for(let i=0;i<14500&&!g.done;i++){
   g.step(control(g,risk));
   for(const e of g.clearEvents())if(e.kind==='collapse'){
     assert(free(e.body.x,e.body.z));b=e.body;
   }
 }
 console.log({stage,quota:m.quota,level:m.level,count:m.count,t:g.t.toFixed(2),hp:g.hp,done:g.done,earned:g.payout});
 assert(b);assert.equal(n-m.count,g.solids.length);
 assert(m.bestChain>=2);
 assert.equal(g.done,'escaped');assert.equal(m.level,risk);assert(m.count>=m.quota&&g.payout>0);
 assert(settle(p,g));assert(!settle(p,g));assert.equal(p.cleared,0);
 assert.equal(!!g.hammerWon,risk>0);
 assert.equal(installPower(p,4),!!risk);
 const reload=repairProfile(JSON.parse(JSON.stringify(p)));
 assert.equal(reload.power,risk?4:0);
 assert.equal(reload.bank,g.payout);
 assert.equal(p['visits'+stage],0);
 const clean=new Game({...p,demolition:false});
 assert.equal(clean.solids.length,n);assert(!free(b.x,b.z));
 assert(!(clean.mission instanceof Demolition));assert(!clean.mission.plots);
 streak['smashed'+stage]=p['smashed'+stage];
 assert.equal(new Game(streak).quake,stage>=3);
 assert.equal(new Game({...streak,demolition:true}).quake,false);

 // Verify every plot beyond the first quota also has a navigable impact
 // point. This separate geometry test deliberately skips the driving timer.
 const survey=new Game(p),wreck=survey.mission;
 while(wreck.bonus){
   const wall=wreck.bonus,aim=wreck.hot;
   const path=wreck.guide.route(survey.car,aim);
   assert(free(aim.x,aim.z,1.89));
   for(let i=1;i<path.length;i++)assert(clear(path[i-1],path[i],.6));
   wreck.damage(survey,wall,3,aim);
 }
 assert.equal(wreck.count,n);
 assert.equal(survey.solids.length,0);
 assert.equal(wreck.level,0);assert(!wreck.risky);assert(wreck.award>0);
}
