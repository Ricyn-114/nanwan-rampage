import {Game,maps,defaultProfile,settle} from '../src/game.mjs';
import {quarryMap,pillarSites} from '../src/quarry-layout.mjs';
import {QuarryMission} from '../src/quarry.mjs';
import {free,clear} from '../src/paths.mjs';
import {dt,clamp,distance,wrap} from '../src/drive.mjs';
import assert from 'node:assert/strict';

function start(variant=0,level=2){
 const profile={...defaultProfile(),chapter:4,cleared:7,visits4:variant,engine:level,ram:level,armor:level};
 const g=new Game(profile,profile.seed+variant);
 assert.equal(g.stage,4);
 assert.ok(g.mission instanceof QuarryMission);
 return g;
}

{
 const g=start(),m=g.mission;
 assert.equal(maps[4],quarryMap);
 assert.equal(g.map.solids.length,40);
 assert.equal(g.map.districts.length,9);
 assert.equal(g.map.sites.length,12);
 assert.equal(g.ramps.length,8);
 assert.equal(m.stations.length,3);
 assert.ok(g.vans.every(v=>!v.active));
 assert.ok(free(0,109,7));
 for(const p of [...g.supplies.items,...g.ramps,...m.pillars,...m.stations])assert.ok(free(p.x,p.z,4));
 for(const p of g.props)assert.ok(free(p.x,p.z,p.r));
 for(const p of m.pillars){
   const route=m.guide.route(g.car,p);
   for(let i=1;i<route.length;i++)assert.ok(clear(route[i-1],route[i],1.5));
 }
 assert.equal(m.toggle(g),true);
 assert.equal(m.target,m.pillars[1]);
 // A target switch only changes the navigator. The other detonators remain live.
 Object.assign(g.car,{x:0,z:66,vx:0,vz:0});
 g.step();
 assert.equal(m.count,0);
 g.step({boost:true});
 assert.equal(m.count,1);
 assert.equal(m.blasts.length,2);
 assert.equal(m.target,m.pillars[1]);
 const p=m.blasts[0];
 Object.assign(g.car,{x:p.x,z:p.z});
 m.blockade(g,g.car);
 assert.equal(m.count,1);
 g.t=p.at;
 m.tick(g);
 assert.equal(g.hp,g.maxHp-p.damage);
 m.tick(g);
 assert.equal(g.hp,g.maxHp-p.damage);
}
{
 const g=start(),m=g.mission;
 for(const p of m.pillars)m.plant(g,p);
 assert.equal(m.phase,'truck');
 const b=m.trucks[0];
 Object.assign(g.car,{x:b.x-12,z:b.z});
 m.surge(g);
 assert.equal(m.phase,'cargo');
 assert.equal(m.loot,0);
 g.t=m.unloaded+.66;
 Object.assign(g.car,{x:m.crate.x,z:m.crate.z});
 m.tick(g);
 assert.ok(m.boat&&m.left<=36);
 assert.equal(m.loot,28000);
 m.toggle(g);
 assert.equal(Math.abs(m.target.x),54);
 assert.equal(m.route.at(-1).z,109);
 m.toggle(g);
 assert.equal(m.target.x,0);
 m.left=dt;m.tick(g);
 assert.equal(g.done,'missed');
 assert.ok(g.payout<m.loot);
}
{
 const g=new Game({...defaultProfile(),chapter:4,demolition:true});
 assert.equal(g.mission.plots.length,40);
 assert.equal(g.mission.trucks,undefined);
 assert.ok(free(g.car.x,g.car.z,5));
 const plot=g.mission.plots[0];
 g.mission.damage(g,plot,2,g.car);
 assert.equal(g.solids.length,39);
 assert.equal(quarryMap.solids.length,40);
 assert.equal(start().solids.length,40);
}

// Run both endings with ordinary input at 10 Hz. No position changes,
// invincibility, suppressed opponents or calls into the mission logic.
function drive(seed,level,detour){
 const g=start(seed,level),m=g.mission,c=g.car;
 let flipped=false,stuck=0,reverse=0,cmd;
 const phases=new Set();
 for(let t=0;t<15100&&!g.done;t++){
   phases.add(m.phase);
   if(t%9===0){
     const path=m.route.slice(1);
     const p=path.find(q=>distance(q,c)>5)||m.target;
     const gap=wrap(Math.atan2(p.z-c.z,p.x-c.x)-c.a),d=distance(c,p);
     const corner=p!==path.at(-1);
     const speed=corner&&d<17?12:Math.abs(gap)>.6?11:24;
     let gas=c.speed<speed?1:0;
     let turn=clamp(2.1*gap-c.w*.12,-1,1);
     let boost=(Math.abs(gap)<.18&&!corner&&d>6&&d<=13&&m.phase==='plant'||g.shock>0)&&g.wait===0;
     const flip=Math.abs(gap)>2.44&&g.t>=g.turnReady;
     if(reverse>g.t){gas=-.85;turn=-turn;boost=false}
     cmd={gas,turn:Math.abs(turn)<.16?0:Math.sign(turn),boost,flip};
   }
   if(Math.abs(c.speed)<1.45)stuck+=dt;else stuck=0;
   if(stuck>.63&&g.t>reverse+1.4){reverse=g.t+.62;stuck=0}
   const change=detour&&!flipped&&m.boat;
   if(change)flipped=true;
   g.step({...cmd,switchTarget:change});
   g.clearEvents();
 }
 assert.deepEqual([...phases],['plant','truck','cargo','escape']);
 assert.equal(m.count,pillarSites.length);
 assert.equal(m.loot,28000);
 assert.equal(g.done,'escaped');
 assert.ok(g.payout>=m.loot);
 assert.ok(g.t>m.boardedAt+2.3);
 const profile={...g.profile};
 assert.ok(settle(profile,g));
 assert.equal(profile.cleared&8,8);
 console.log('Quarry',seed,detour?'side':'centre',g.t.toFixed(1)+'s',g.hp+'hp');
}
drive(0,2,true);
drive(1,2,false);
drive(2,1,true);
drive(3,0,false);
