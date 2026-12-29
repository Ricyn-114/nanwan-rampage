import assert from 'node:assert/strict';
import {Game,defaultProfile,settle} from '../src/game.mjs';
import {StormMission,tail,lift} from '../src/storm.mjs';
import {stormMap as map} from '../src/storm-layout.mjs';
import {clamp,distance,wrap,spot,dt} from '../src/drive.mjs';
import {free} from '../src/paths.mjs';
import {DEPARTURE_TIME} from '../src/mission.mjs';
const storm=(up=0,seed=43856)=>new Game({...defaultProfile(),chapter:5,cleared:15,engine:up,armor:up,ram:up,tow:up},seed,5);

{
  const g=storm(),m=g.mission;
  assert.ok(m instanceof StormMission);assert.equal(g.map,map);
  assert.equal(map.pads.length,3);assert.equal(map.jumps.length,8);
  assert.equal(map.districts.length,9);assert.equal(map.sites.length,12);
  assert.ok(map.solids.length>=30);
  for(const p of [...map.pads,...map.jumps])assert.ok(free(p.x,p.z,4));
  for(const [x,z] of map.sites)assert.ok(free(x,z,2));
  for(const p of g.props)assert.ok(free(p.x,p.z,p.r));
  assert.ok(free(lift.x,lift.z,8));
  for(const [x,z] of [[132,0],[-132,0],[0,104],[0,-104]])assert.ok(free(x,z,7));
  g.hitVan(m.boss,9,'hook');assert.equal(m.phase,'escort');assert.equal(m.loot,0);
  g.t=175;m.tick(g);assert.equal(g.done,'missed');assert.equal(g.payout,0);
}
function follow(){
  const g=storm(),m=g.mission;
  g.hitVan(m.guard,2,'boost');assert.equal(m.phase,'draft');
  Object.assign(g.car,spot(m.boss,-10));
  return g;
}
for(const mode of ['avoid','boost','pulse','hit']){
  const g=follow(),m=g.mission;
  m.nextMine=0;
  m.minefield(g);
  assert.equal(m.mines.length,1);
  if(mode==='avoid')g.car.z+=9;
  if(mode==='boost')g.rush=.4;
  if(mode==='pulse')m.surge(g);
  g.t=1;m.minefield(g);
  assert.equal(m.mines.length,0);
  assert.equal(g.hp,g.maxHp-(mode==='hit'?12:0));
}
{
  const g=follow(),m=g.mission,c=g.car,b=m.boss;
  Object.assign(c,spot(b,-11,tail.width+.1));
  for(let i=0;i<24;i++)m.tick(g);
  assert.equal(m.progress,0);
  Object.assign(c,spot(b,-11,tail.width-.1));
  for(let i=0;i<120;i++)m.tick(g);
  const progress=m.progress;
  assert.ok(progress>1);
  Object.assign(c,spot(b,11));
  m.tick(g);assert.equal(m.progress,progress);
  Object.assign(c,spot(b,-13));
  for(let i=0;i<240;i++)m.tick(g);
  assert.equal(m.phase,'breach');assert.ok(m.breakaway);
  Object.assign(c,spot(b,8));g.hitVan(b,2,'boost');assert.equal(m.loot,0);
  b.immune=0;
  Object.assign(c,spot(b,-9));g.hitVan(b,1,'hook');
  assert.equal(m.loot,38000);assert.equal(m.phase,'sluice');
  Object.assign(c,lift);m.tick(g);assert.equal(m.state,'escape');
  for(const gate of m.gates){
    const before=g.hp;
    c.x=gate.x+gate.side*(gate.id===2?5:-5);c.z=gate.z;
    g.rush=gate.id===1?.3:0;
    m.blockade(g,c);
    if(!gate.id)assert.equal(g.hp,before-12);
    else assert.ok(g.hp>=before);
  }
  assert.equal(m.passed,3);assert.equal(m.clean,1);
  assert.equal(m.phase,'surge');
  Object.assign(c,{x:m.target.x,z:m.target.z-10});
  m.blockade(g,c);assert.equal(m.crossed,0);
  m.surge(g);m.blockade(g,c);assert.equal(m.crossed,1);
  Object.assign(c,{x:m.target.x,z:m.target.z});
  m.blockade(g,c);assert.equal(m.crossed,2);
  assert.equal(m.boat,true);
}
// The following runs use only driving inputs from spawn to the lift.
// A casual driver saves the plough for close quarters.
for(const [up,seed,frequent] of [[0,43856,false],[1,43857,false],[2,43858,true]]){
  const g=storm(up,seed),m=g.mission,c=g.car;
  const phases=new Set();
  let stuck=0,back=0;
  while(!g.done&&g.t<180){
    phases.add(m.phase);
    const t=m.route.slice(1).find(p=>distance(p,c)>5)||m.target;
    const gap=distance(c,t),err=wrap(Math.atan2(t.z-c.z,t.x-c.x)-c.a);
    if(Math.abs(c.speed)<2)stuck++;else stuck=0;
    if(stuck>80){back=g.t+.62;stuck=0}
    const rev=g.t<back,turn=clamp((err-c.w*.13)*2.43,-1,1)*(rev?-1:1);
    const gas=rev?-.9:Math.abs(err)>1.22&&Math.abs(c.speed)>9?0:1;
    const danger=g.shock>0||g.enemies.some(b=>b.active&&b.alive&&distance(b,c)<7);
    const boost=!g.wait&&(frequent||gap<18||danger)&&!rev&&Math.abs(err)<.34&&
      (m.phase!=='draft'||gap>32||m.mines.some(q=>distance(q,c)<8))&&(gap>24||gap<13||g.shock>0);
    const pulse=m.emp&&(g.captured>.1||g.shock>0);
    const hook=m.phase==='breach'&&distance(m.boss,c)<20&&!g.tow;
    g.step({gas,turn,boost,pulse,hook});
  }
  assert.equal(g.done,'escaped');
  assert.deepEqual([...phases],['escort','draft','breach','sluice','surge','lift']);
  assert.equal(m.crossed,2);
  assert.equal(m.passed,3);
  assert.equal(m.loot,38000);assert.equal(g.hauls,1);assert.ok(g.payout>=38000);
  assert.equal(g.events.filter(e=>e.kind==='payday').length,1);
  assert.ok(m.sail>=DEPARTURE_TIME&&m.sail<DEPARTURE_TIME+dt*1.1);
  assert.ok(c.y>10&&c.z>127&&m.boardedAt<175);
  const profile={...g.profile};
  assert.ok(settle(profile,g));assert.equal(profile.bank,g.payout);
  assert.ok(profile.cleared&16);assert.equal(settle(profile,g),false);
  console.log('storm',up,seed,'escaped in',g.t.toFixed(1),'hp',g.hp);
}
