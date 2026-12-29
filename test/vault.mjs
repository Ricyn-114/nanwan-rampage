import assert from 'node:assert/strict';
import {Game,defaultProfile,settle} from '../src/game.mjs';
import {clamp,distance,wrap} from '../src/drive.mjs';
import {DEPARTURE_TIME} from '../src/mission.mjs';
import {VaultMission} from '../src/vault.mjs';

function battle(variant=0,replay=false){
  const p={...defaultProfile(),visits3:variant,cleared:replay?7:3};
  const g=new Game(p,p.seed+variant,3);
  assert.ok(g.mission instanceof VaultMission);
  assert.deepEqual(g.vans.map(b=>b.job),[1,2]);
  assert.equal(g.mission.boat,false);
  if(!replay)assert.equal(g.mission.rematch,'');
  return g;
}

function carrier(variant=0,replay=false){
  const g=battle(variant,replay),m=g.mission;
  m.relays.forEach(p=>p.broken=true);
  m.openRoad(g);
  Object.assign(m.boss,{x:0,z:0,a:0,vx:0,vz:0});
  Object.assign(g.car,{x:-13,z:0,a:0});
  return g;
}
{
  const g=battle(),m=g.mission;
  assert.equal(m.stations.length,4);
  assert.equal(g.map.districts.length,9);
  for(const b of g.map.solids){
    for(const x of [-96,-32,32,96])assert.ok(Math.abs(b.x-x)-b.w/2>=6);
    for(const z of [-81,-27,27,81])assert.ok(Math.abs(b.z-z)-b.d/2>=6);
  }
  for(let i=0;i<900;i++)g.step({gas:1,heldBoost:true,boost:!g.wait});
  assert.equal(m.phase,'defense');assert.equal(g.done,'');
  assert.equal(m.boss.active,false);assert.equal(m.loot,0);
  assert.ok(m.relays.every(p=>!p.broken));
}

// Check both sides of the painted edges. The lock cannot track a turn
// made after a warning, and there is exactly one hit per discharge.
for(const mode of ['wave','mortar'])for(const dodge of [false,true]){
  const g=carrier(),m=g.mission,c=g.car,b=m.target;
  c.x=b.x-13;c.z=b.z;
  m.nextMode=mode;m.arm(g);m.tick(g);
  const shot=m.shot;
  assert.equal(shot.mode,mode);assert.ok(m.brief.titleHint);
  c.z+=(mode==='wave'?shot.width/2:shot.targets[0].r)+(dodge?.36:-.36);
  g.t=shot.end-.01;m.tick(g);assert.equal(g.hp,g.maxHp);
  g.t=shot.end;m.tick(g);
  assert.equal(g.hp<g.maxHp,!dodge);
  assert.equal(m.openUntil>g.t+3,dodge);assert.equal(m.shot,null);
  const hp=g.hp;
  g.t+=1;m.tick(g);assert.equal(g.hp,hp);
}
for(const pulse of [false,true]){
  const g=carrier(),m=g.mission,c=g.car,b=m.target;
  c.x=b.x-11;c.z=b.z;m.guard.active=false;
  b.armor=6;m.arm(g);
  if(pulse)g.step({pulse:true});
  else{
    g.step({hook:true});assert.equal(g.tow,b);
    g.step({hook:false});assert.equal(g.tow,null);
  }
  assert.equal(m.shot,null);assert.ok(m.openUntil>g.t);
  assert.equal(b.armor,6);
  assert.ok(g.events.some(e=>e.title==='打断蓄力'));
}
{
  const g=battle();
  g.t=180;g.mission.tick(g);
  assert.equal(g.done,'missed');assert.equal(g.mission.loot,0);
}

// Winning the chapter unlocks a second escort or a forked blast. A clean
// dodge pays more than the reliable interrupt. Tanking a branch pays zero.
for(const move of ['interrupt','dodge','branch']){
  const g=carrier(1,true),m=g.mission,b=m.target,c=g.car;
  assert.ok(['gold','fork'].includes(m.rematch));
  m.rematch='fork';b.armor=6;
  c.x=b.x-13;c.z=b.z;
  m.arm(g);const shot=m.shot;
  assert.ok(shot.fork);
  if(move==='interrupt')m.surge(g);
  else{
    const sign=Math.sign(Math.sin(shot.fork.a));
    c.z+=sign*(move==='branch'?6:-6);
    g.t=shot.end;m.tick(g);
    assert.equal(g.hp<g.maxHp,move==='branch');
  }
  assert.equal(m.bonus,move==='interrupt'?2500:move==='dodge'?5000:0);
  assert.equal(m.brief.value,21000+m.bonus);
}
{
  const g=carrier(1,true),m=g.mission,escort=m.guard;
  m.rematch='gold';
  g.hitVan(escort,2,'boost');
  g.t=2;m.tick(g);
  assert.equal(escort,g.cars.at(-1));assert.ok(escort.gold&&escort.alive&&m.intercept);
  g.hitVan(escort,2,'boost');assert.equal(m.bonus,5000);
  assert.equal(m.intercept,null);
  m.boss.armor=1;m.openUntil=g.t+2;
  Object.assign(g.car,{x:-6,z:0});g.hitVan(m.boss,2,'boost');
  assert.equal(m.boss.armor,1,'rear armour must reflect even during exposure');
  m.boss.immune=0;
  Object.assign(g.car,m.weakPoint());g.hitVan(m.boss,2,'boost');
  assert.equal(m.phase,'loot');assert.equal(m.loot,0);assert.equal(g.clinched,false);
  assert.equal(g.done,'');assert.ok(m.caches.length>=2);
  for(const p of m.caches.slice(0,2)){
    Object.assign(g.car,{x:p.x,z:p.z});m.tick(g);
  }
  assert.equal(m.loot,26000);assert.equal(m.phase,'gate');
  assert.ok(!g.events.some(e=>e.kind==='payday'));
  Object.assign(g.car,{x:m.exit.x,z:0});
  m.tick(g);assert.equal(m.phase,'gate');
  m.crush(g,m.gate);m.tick(g);assert.equal(m.state,'sail');
  assert.equal(g.events.find(e=>e.kind==='payday').value,m.loot);
}

// Full runs use stock controls, not teleports or direct damage. Follow
// the lit side, release the winch on a telegraph and use the pulse once.
const roads=new Set();
for(let variant=0;variant<4;variant++){
  const g=battle(variant),m=g.mission,c=g.car,b=m.boss;
  roads.add(JSON.stringify(b.route));
  let back=0,recent=-10,payments=0;
  const stages=new Set();
  while(!g.done&&g.t<185){
    stages.add(m.phase);
    const p=m.route.slice(1).find(o=>distance(o,c)>5)||m.route.at(-1)||m.target;
    const gap=distance(c,p),d=distance(c,b);
    const err=wrap(Math.atan2(p.z-c.z,p.x-c.x)-c.a);
    const turn=clamp((err-c.w*.11)*2.37,-1,1);
    if(c.recent>recent&&Math.abs(c.speed)<4){back=g.t+.52;recent=c.recent}
    const lock=m.phase==='boss'&&b.armor<=6;
    const pulse=!!m.emp&&(lock&&m.openUntil<g.t&&m.sprint<g.t&&d<15||g.hp<26&&g.captured>.08);
    const hook=lock&&m.shot&&d<21&&g.winch.wait===0&&!g.tow&&(!g.heli.active||g.skyhook.wait>0);
    const down=g.heli.active&&g.skyhook.phase==='idle'&&!g.tow&&m.phase==='boss'&&g.heli.mark;
    const throttle=Math.abs(err)>1.3&&Math.abs(c.speed)>12?0:1;
    const final=m.phase==='gate'||m.phase==='defense'||m.phase==='boss';
    const boost=g.wait<=0&&Math.abs(err)<.32&&(gap>24||final&&gap<17||g.captured>.12)&&
      (!lock||d>25||m.openUntil>g.t);
    g.step(back>g.t?{gas:-1,turn:-Math.sign(turn)}:
      {gas:throttle,turn,boost,pulse,hook:!!(hook||down),drift:Math.abs(err)>1.04});
    for(const event of g.clearEvents()){
      assert(Number.isFinite(event.x)&&Number.isFinite(event.z),'invalid event location: '+event.kind);
      assert.notEqual(event.kind,'board');
      if(event.kind==='payday')payments++;
    }
    if(m.state==='sail'){
      assert.equal(g.hauls,1);assert.equal(g.clinched,true);
      assert.equal(g.done,m.sail>=DEPARTURE_TIME?'escaped':'');
    }
  }
  assert.equal(g.done,'escaped');
  assert.deepEqual([...stages],['defense','boss','loot','gate','runway','out']);
  assert.equal(b.alive,false);assert.equal(b.armor,0);
  assert.equal(m.breaks.length,3);assert.equal(payments,1);
  assert.equal(m.loot,m.loaded===3?24000:21000);
  assert.equal(g.payout,m.loot+g.salvage+g.prize);
  const profile=defaultProfile();
  assert.equal(settle(profile,g),true);assert.equal(settle(profile,g),false);
  assert.equal(profile.bank,g.payout);assert.equal(profile.cleared&4,4);
  console.log('Base',variant,'vault at',m.breach.t.toFixed(1),'s, escaped at',g.t.toFixed(1),'s, HP',Math.round(g.hp));
}
assert.equal(roads.size,4);
