import assert from 'node:assert/strict';
import {Game,defaultProfile,fitGadget} from '../src/game.mjs';
import {air} from '../src/ai.mjs';
import {dt} from '../src/drive.mjs';
import {free} from '../src/paths.mjs';
import {vehicle} from '../src/motion.mjs';

// Hold a straight driving line without traffic so that a missed intercept
// cannot be masked by collisions elsewhere on the street.
function lane(stars=3,speed=20,profile=defaultProfile()){
  const g=new Game(profile);
  g.stars=stars;
  Object.assign(g.car,{x:-74,z:27,a:0,vx:speed,vz:0,speed});
  return g;
}
function tick(g){
  g.t+=dt;
  g.car.x+=g.car.vx*dt;g.car.z+=g.car.vz*dt;
  air(g);
}
function reach(g,phase){
  for(let i=0;i<360;i++){
    tick(g);
    if(g.heli.mark?.phase===phase)return g.heli.mark;
  }
  assert.fail('missing phase '+phase);
}
const events=(g,kind)=>g.events.filter(e=>e.kind===kind);
const easy=lane(2);
for(let i=0;i<300;i++)tick(easy);
assert.equal(easy.heli.active,false);
assert.equal(easy.heli.mark,null);

const straight=lane(),tracking=reach(straight,'track'),start=tracking.x;
const locked=reach(straight,'locked');
assert.ok(locked.x>start+8);
assert.ok(locked.left>.88&&locked.x>straight.car.x+17);
const fixed=locked.x;
const live=reach(straight,'live');
assert.equal(live.x,fixed);
assert.ok(Math.abs(live.x-straight.car.x)<2);
assert.ok(straight.car.vx<4);
assert.ok(straight.shock>=1.6);
assert.equal(straight.wait,0);
straight.driver({gas:1});
assert.ok(straight.car.speed<4.1);
straight.fire();assert.equal(straight.shock,0);
assert.ok(events(straight,'discharge').length===1);
for(let i=0;i<130;i++)tick(straight);
for(const k of ['spotlight','gridlock','arc','gridhit'])assert.equal(events(straight,k).length,1,k);
assert.equal(straight.hp,straight.maxHp-8);

const elite=lane(4),strong=reach(elite,'locked');
assert.ok(strong.r>locked.r&&strong.total<locked.total&&strong.left>.72);
reach(elite,'live');
assert.ok(strong.ttl>1.18&&elite.hp===elite.maxHp-11);
assert.ok(elite.shock>=1.9);
elite.mission.surge(elite);assert.equal(elite.shock,0);

const evade=lane(),trap=reach(evade,'locked');
evade.car.vz=6.3;
const cop=evade.cops[0];
Object.assign(cop,vehicle('cop',trap.x,trap.z,0));
reach(evade,'live');
assert.equal(evade.hp,evade.maxHp);
assert.equal(cop.alive,false);
assert.equal(events(evade,'gridcop').length,1);

for(const source of ['rush','shield','jammer']){
  const p=defaultProfile();p.bank=5000;
  assert.ok(fitGadget(p,1));
  const g=lane(3,20,p);
  reach(g,'locked');
  if(source==='rush')g.fire();
  if(source==='shield')g.supplies.grant(g,'shield');
  const entry=g.car.vx;
  for(let i=0;i<102;i++)tick(g);
  assert.equal(events(g,'gridbreak')[0]?.source,source);
  assert.equal(g.spareJammer,source==='jammer'?0:1);
  assert.equal(g.car.vx,entry);assert.equal(g.hp,g.maxHp);assert.equal(g.heli.mark,null);
  if(source==='jammer'){
    g.car.vx=0;g.heli.timer=.02;
    reach(g,'live');
    assert.equal(events(g,'gridhit').length,1);
  }
}
for(const phase of ['track','locked','live']){
  const g=lane();
  reach(g,phase);g.mission.surge(g);
  for(let i=0;i<240;i++)tick(g);
  assert.equal(g.heli.mark,null);
  assert.ok(g.heli.timer>1.7);
}
const stationary=lane(3,0);
reach(stationary,'live');
assert.equal(events(stationary,'gridhit').length,1);
stationary.stars=2;tick(stationary);
assert.equal(stationary.heli.mark,null);

const jump=lane();
reach(jump,'locked');jump.car.y=1.4;
reach(jump,'live');
for(let i=0;i<22;i++)tick(jump);
jump.car.y=0;tick(jump);
assert.equal(events(jump,'gridhit').length,0);

const boarding=lane();
reach(boarding,'locked');
boarding.mission.state='escape';
Object.assign(boarding.car,{x:-113.2,z:-27});
boarding.mission.tick(boarding);
assert.equal(boarding.mission.state,'sail');
assert.equal(boarding.heli.mark,null);

const narrow=lane(3,0);
Object.assign(narrow.car,{x:-72,z:18});
const clipped=reach(narrow,'locked');
for(const s of [-1,1]){
  assert.ok(free(clipped.x-s*clipped.r*clipped.fz,clipped.z+s*clipped.r*clipped.fx,clipped.depth));
}
console.log('Air intercepts passed');
