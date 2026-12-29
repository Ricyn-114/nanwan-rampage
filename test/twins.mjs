import assert from 'node:assert/strict';
import {Game,defaultProfile} from '../src/game.mjs';
import {distance,wrap,clamp} from '../src/drive.mjs';

import {DROP_RADIUS,LOAD_SECONDS} from '../src/twins.mjs';
import {hitRail} from '../src/port-rail.mjs';

// From the stock start, use only the game's steering and action inputs.
for(const [seed,raid] of [[4,false],[1,true],[43856,false],[43856,true]]){
  const g=new Game(defaultProfile(),seed,2),m=g.mission,c=g.car;
  assert.ok(m.known&&m.target===m.real&&m.decoy.intercept);
  assert.equal(m.brief.markers.length,1);
  assert.equal(m.toggle(g),false);
  let reverse=0,lastWall=-1,extra=false,stoppedAt=null;
  const stages=[];
  while(!g.done&&g.t<136){
    if(stages.at(-1)!==m.phase)stages.push(m.phase);
    if(m.phase==='train')assert.equal(m.cleared,2);
    if(m.phase==='crane')assert.ok(m.cargo&&m.permit);
    const p=m.route.find(q=>distance(c,q)>5.8)||m.target;
    const off=wrap(Math.atan2(p.z-c.z,p.x-c.x)-c.a);
    const turn=clamp((off-c.w*.085)*2.4,-1,1);
    const boost=!g.wait&&Math.abs(off)<.5&&(m.state==='hunt'?distance(c,m.real)<15:
      m.phase==='gates'&&distance(c,m.target)<16||
      m.phase==='train'&&Math.abs(c.z)<16&&m.train.some(b=>b.gold&&Math.abs(b.x-c.x)<9)||g.captured>.06);
    if(c.recent>lastWall&&Math.abs(c.speed)<3){reverse=40;lastWall=c.recent}
    const switchTarget=raid&&!extra&&m.boat;
    if(switchTarget)extra=true;
    if(m.boat&&distance(c,m.target)<DROP_RADIUS-.35)g.step({});
    else if(reverse>0){reverse--;g.step({gas:-1,turn:-Math.sign(turn)})}
    else g.step({gas:Math.abs(off)>.65?.24:.69,turn,boost,drift:Math.abs(off)>1.25,switchTarget});
    if(!m.loading)stoppedAt=null;
    else stoppedAt??=g.t;
  }
  assert.deepEqual(stages,['hunt','gates','train','crane',...(raid?['train','crane']:[])]);
  assert.equal(g.done,'escaped');
  assert.ok(m.boardedAt-stoppedAt>=2.5);
  assert.equal(m.loading,LOAD_SECONDS);
  assert.equal(m.bullion,raid);
  assert.equal(m.risky,raid);
  assert.equal(g.hauls,raid?2:1);
  assert.equal(m.loot,raid?16000:10500);
  assert.equal(m.train.filter(o=>o.openedAt!=null).length,g.hauls);
  assert.ok(g.car.y>7);
  assert.equal(g.payout,m.loot+g.salvage+g.prize);
  console.log('专列',seed,m.loot,g.t.toFixed(1),'秒');
}

{
  const g=new Game(defaultProfile(),7,2),m=g.mission;
  g.hitVan(m.decoy,3,'boost');
  assert.ok(!m.decoy.alive&&m.target===m.real&&!m.permit);
  assert.equal(g.hauls,0);
  g.hitVan(m.real,3,'chain');
  assert.ok(m.permit);
  assert.equal(m.loot,0);
  Object.assign(g.car,{x:m.target.x,z:m.target.z-2,a:Math.PI*.5,vz:3});
  g.step();
  assert.equal(m.cleared,0);
  g.step({pulse:true});
  assert.equal(m.cleared,1);
  g.tick+=120*90;g.step();
  assert.equal(g.done,'missed');
}
{
  const g=new Game(defaultProfile(),7,2),m=g.mission,c=g.car;
  const o=m.train.find(o=>o.gold&&Math.abs(o.x)<90);
  Object.assign(c,{x:o.x,z:-1,y:2.7,vz:11});
  hitRail(g,m,c);
  assert.ok(!m.cargo);
  g.hitVan(m.real,3,'boost');
  for(const gate of m.gates)m.smash(g,gate);
  assert.equal(m.phase,'train');
  assert.equal(m.toggle(g),false);
  hitRail(g,m,c);
  assert.ok(m.cargo===o&&!o.gold);
  assert.ok(m.toggle(g));
  m.steal(g,o);
  assert.equal(m.loot,10500);
  assert.ok(m.toggle(g));
  Object.assign(c,{x:m.target.x,z:m.target.z,y:0,vy:0,vz:0,vx:15,a:0});
  g.step({gas:1});
  assert.equal(m.loading,0);
  for(let i=0;i<120;i++)g.step();
  assert.ok(m.loading>0&&m.state==='escape'&&m.brief.progress<1);
  g.step({gas:1});
  assert.equal(m.loading,0);
  assert.equal(m.state,'escape');
}
for(const visits2 of [1,2]){
  const game=new Game({...defaultProfile(),visits2},1,2);
  const rail=game.mission.train.find(b=>b.special&&Math.abs(b.x)<60);
  game.hp=60;
  Object.assign(game.car,{x:rail.x,z:visits2===1?-.8:-6,a:Math.PI*.5,vz:12});
  game.step({pulse:visits2===2});
  if(visits2===1)assert.ok(game.supplies.rush>6&&game.car.vz>0);
  else {
    assert.ok(game.supplies.shield>7);
    assert.equal(game.hp,78,'one 18-point repair and a shield from the bonus train');
  }
}
console.log('专列 · 截证、两闸、断钩、飞跃、加抢、停稳吊装与复玩货列通过');
