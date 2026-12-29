import assert from 'node:assert/strict';
import {Game,defaultProfile,settle} from '../src/game.mjs';
import {NeonMission} from '../src/neon.mjs';
import {neonMap,jeweller,garage,counters} from '../src/neon-layout.mjs';
import {trail} from '../src/neon-cart.mjs';
import {DEPARTURE_TIME} from '../src/mission.mjs';
import {distance,clamp,wrap,dt} from '../src/drive.mjs';
import {free,clear} from '../src/paths.mjs';

function game(up=0,seed=43856,smash=false){
  const profile={...defaultProfile(),cleared:31,chapter:6,engine:up,ram:up,armor:up,tow:up,demolition:smash};
  return new Game(profile,seed,6);
}
{
  const g=game(),m=g.mission;
  assert.equal(g.map,neonMap);assert.ok(m instanceof NeonMission);
  assert.equal(m.left,190);assert.equal(m.phase,'key');assert.equal(m.boat,false);
  assert.deepEqual(g.vans.map(b=>[b.active,b.job]),[[true,1],[false,2]]);
  assert.equal(g.solids.length,44);assert.equal(g.map.districts.length,9);
  assert.equal(g.ramps.length,8);assert.equal(m.stations.length,3);
  assert.equal(g.supplies.items.length,12);
  assert.equal(m.toggle(g),false);
  for(const p of [g.car,m.guard,jeweller,garage,...counters,...g.ramps,...m.stations,...g.supplies.items]){
    assert.ok(free(p.x,p.z,3.8));
  }
  for(const o of g.props)assert.ok(free(o.x,o.z,o.r));
  for(const b of g.solids)for(const other of g.solids)if(b!==other)
    assert.ok(Math.abs(b.x-other.x)>=(b.w+other.w)/2||Math.abs(b.z-other.z)>=(b.d+other.d)/2);
  g.t=190;m.tick(g);assert.equal(g.done,'missed');assert.equal(m.loot,0);
}
{
  const g=game(),m=g.mission,c=g.car;
  Object.assign(c,jeweller);
  m.blockade(g,c);assert.equal(m.phase,'key');
  m.hit(g,m.guard,1,'hook');assert.equal(m.guard.armor,1);
  assert.equal(m.hit(g,m.guard,2,'boost'),false); // damage immunity
  m.guard.immune=0;m.hit(g,m.guard,2,'boost');
  assert.equal(m.phase,'shop');assert.equal(m.cart,null);
  m.blockade(g,c);assert.equal(m.phase,'shop');assert.equal(g.wait,0);
  c.z=jeweller.z+3;g.rush=.7;m.blockade(g,c);
  assert.equal(m.phase,'sweep');assert.ok(m.cart);assert.equal(m.loot,12000);
  assert.equal(g.tow,null); // player winch is still available
  // A missed corner cannot hold the safe permanently behind the wall.
  Object.assign(c,{x:-132,z:106,a:0});
  Object.assign(m.cart,{x:-104,z:106,vx:0,vz:0});
  assert.equal(trail(g,m.cart),false);assert.equal(m.cart.reels,1);
  assert.ok(free(m.cart.x,m.cart.z,1.7)&&clear(c,m.cart,.2));
  assert.ok(distance(c,m.cart)<8);
  Object.assign(c,garage);m.tick(g);assert.equal(m.state,'escape');
  g.t=190;m.tick(g);assert.equal(g.done,'missed');
  assert.ok(g.payout<12000);
}
// A real handbrake flick swings the safe in while the truck stays
// entirely outside the painted pickup ring. No collection helper is used.
{
  const g=game(),m=g.mission,c=g.car;
  m.guard.active=false;Object.assign(c,{x:-89,z:110,a:Math.PI,vx:-22,speed:22});
  m.open(g);
  let gap=Infinity;
  for(let i=0;i<151&&!m.loaded;i++){
    g.step({gas:1,turn:i>=61&&i<118?-1:0,flip:i===61});
    gap=Math.min(gap,distance(c,m.tables[0]));
  }
  assert.ok(gap>m.tables[0].radius);assert.equal(m.loaded,1);assert.equal(m.swept,1);
  assert.ok(m.cart.sweep>.52);assert.ok(g.events.some(e=>e.title==='甩柜夺金'));
  assert.equal(m.cart.reels,0);
}
{
  const g=game(0,43856,true);
  assert.ok(g.vans.every(b=>!b.active));assert.equal(g.mission.plots.length,44);
  for(const [x,z] of [[-132,0],[132,0],[0,-106],[0,106]])assert.ok(free(x,z,7));
  for(let j=0;j<90;j++)g.step({gas:1,boost:!g.wait});
  assert.equal(g.mission.cart,undefined);
}

// Full jobs from ignition to the final rolling door, using only ordinary
// input. Save the plough for pursuit or spend it at every straight.
for(const [seed,up,frequent,risky] of [[43856,1,false,false],[43857,2,true,true],[43859,0,false,false],[43859,0,true,false]]){
  const g=game(up,seed),m=g.mission,c=g.car;
  let back=0,stuck=0,recent=-10,travel=0,x=c.x,z=c.z;
  const phases=new Set();
  while(!g.done&&g.t<194){
    phases.add(m.phase);
    const t=m.route.slice(1).find(p=>distance(p,c)>5)||m.target;
    const gap=distance(c,t),err=wrap(Math.atan2(t.z-c.z,t.x-c.x)-c.a);
    if(Math.abs(c.speed)<2)stuck++;else stuck=0;
    if(stuck>80){back=g.t+.62;stuck=0}
    if(c.recent>recent&&Math.abs(c.speed)<4){back=g.t+.46;recent=c.recent}
    const rev=g.t<back,turn=clamp((err-c.w*.13)*2.43,-1,1)*(rev?-1:1);
    const gas=rev?-.9:Math.abs(err)>1.22&&Math.abs(c.speed)>9?0:1;
    const danger=g.shock>0||g.enemies.some(b=>b.active&&b.alive&&distance(b,c)<7);
    const boost=!g.wait&&!rev&&(Math.abs(err)<.35||danger||m.phase==='shop'&&distance(c,m.target)<6)&&
      (frequent&&gap>24||m.phase==='key'&&gap<17||m.phase==='shop'&&gap<16||danger);
    const pulse=m.emp&&(g.captured>.1||g.shock>0);
    // Opening on a stock vehicle demands an active defence. React to the
    // yellow window, or take the faster line with frequent boost instead.
    const counter=up===0&&!frequent&&g.heli.mark?.claw&&g.heli.mark.age>.9;
    const hook=counter||m.phase==='key'&&distance(m.guard,c)<18&&!g.tow;
    const flip=Math.abs(err)>2.54&&!rev&&g.t>g.turnReady&&gap>9;
    const switchTarget=m.branch&&!m.risky&&risky;
    travel+=Math.hypot(c.x-x,c.z-z);x=c.x;z=c.z;
    g.step({gas,turn,boost,pulse,flip,hook,switchTarget});
    if(m.cart&&m.state!=='sail')assert.ok(distance(m.cart,c)<11);
  }
  assert.equal(g.done,'escaped');
  if(!up&&!frequent)assert.ok(g.skyDowns>=1,'the driver caught a magnetic claw');
  assert.deepEqual([...phases],['key','shop','sweep','garage']);
  assert.equal(m.loaded,3);assert.equal(g.hauls,3);assert.equal(m.boat,true);
  assert.equal(m.extra,risky?12000:0);assert.equal(m.risky,risky);
  assert.equal(m.loot,48000+m.extra);
  assert.equal(g.events.filter(e=>e.kind==='payday').length,1);
  assert.equal(m.tables.filter(p=>isFinite(p.at)).length,3);
  assert.ok(Number.isFinite(m.tables[risky?3:2].at));
  assert.ok(travel>1500);assert.ok(m.sail>=DEPARTURE_TIME&&m.sail<=DEPARTURE_TIME+dt*1.1);
  assert.ok(c.x>165&&m.cart.x>160);
  const profile={...g.profile};
  assert.ok(settle(profile,g));assert.equal(profile.bank,g.payout);
  assert.equal(profile.cleared,63);assert.equal(settle(profile,g),false);
  console.log('neon',seed,up,risky?'premium':'near',g.done,g.t.toFixed(1)+'s',Math.round(travel)+'m',g.hp+'hp',m.loot,'cart hits',m.cart.crushes);
}
