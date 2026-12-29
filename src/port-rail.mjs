import {clamp,distance,dt} from './drive.mjs';
import {clear} from './paths.mjs';
import {resolve} from './motion.mjs';

// The bridge continues under the freight sheds outside the play area.
// Wrapping individual cars there keeps the next locomotive visible early.
const half=156,spacing=11.8;
export function initRail(g,m){
  m.direction=g.rng()<.5?-1:1;
  m.railSpeed=m.direction*(13.6+g.rng()*2.7);
  m.special=!g.variant?'':g.variant%2?'flat':'rescue';
  m.salvagedAt=-20;
  const start=g.rng()*half;
  m.train=Array.from({length:14},(_,i)=>({
    x:0,z:0,w:spacing,d:3.14,h:i%7===0?3.15:2.59,
    offset:(i<7?0:half)-(i%7)*spacing+start,
    engine:i%7===0,gold:i%7===2||i%7===5,
    special:i%7===3||i%7===4?m.special:''
  }));
  m.lastTrainHit=-4;m.railTravel=0;m.railRate=1;
  moveRail(g,m);
}
export function moveRail(g,m){
  // The signal slows the train through a contested crossing. Integrate
  // travel instead of changing the clock so the wagons never teleport.
  const close=m.phase==='train'&&Math.abs(g.car.z)<22&&
    m.train.some(o=>o.gold&&Math.abs(g.car.x-o.x)<10.5);
  m.railRate+=(close?.27-m.railRate:1-m.railRate)*dt*7;
  if(g.t>0)m.railTravel+=Math.abs(m.railSpeed)*m.railRate*dt;
  for(const b of m.train)b.x=m.direction*((b.offset+m.railTravel+3*half)%(half*2)-half);
}
export function coming(m,x){
  return m.train.some(b=>{
    const lead=(x-b.x)*m.direction;
    return lead>-b.w/2-2&&lead<31;
  });
}

// Choose a visible crossing the van can actually reach. Aiming at the
// wagon's current position would leave the player chasing a moving tail.
export function intercept(g,m){
  const c=g.car;
  const options=[];
  for(const x of [-96,-32,0,32,96]){
    const p={x,z:0,name:'截金车厢'};
    const route=m.guide.route(c,p);
    const travel=route.reduce((len,b,i)=>i?len+distance(b,route[i-1]):0,0)/18;
    const best=m.train.filter(b=>b.gold).reduce((eta,b)=>{
      const t=(x-b.x)/m.railSpeed;
      const span=2*half/Math.abs(m.railSpeed);
      return Math.min(eta,t+Math.ceil((travel-.68-t)/span)*span);
    },Infinity);
    options.push({...p,score:Math.max(travel,best)+.64*Math.abs(best-travel)});
  }
  return options.sort((a,b)=>a.score-b.score)[0];
}
export function hitRail(g,m,b){
  if(Math.abs(b.z)>9||b.y>5.4)return;
  const hero=b===g.car,reach=b.r+b.d;
  const width=b.r+Math.abs(Math.cos(b.a))*b.d;
  const depth=b.r+Math.abs(Math.sin(b.a))*b.d;
  // First check the entire capsule against the gold wagon, including the
  // extended shovel. Centre-first resolution keeps a coupling from snaring
  // a car travelling along the length of the train.
  let nearest=null,dist=Infinity;
  for(const o of m.train){
    const dx=Math.abs(b.x-o.x);
    if(dx>o.w/2+reach)continue;
    const strike=g.rush>0||Math.abs(b.vz)>15;
    if(hero&&o.gold&&m.phase==='train'&&dx<o.w/2+width&&
       Math.abs(b.z)<o.d/2+depth+(g.rush?1.6:.12)&&
       (strike||b.y>1.65&&Math.abs(b.vz)>7)){
      m.steal(g,o);
      b.clearRail=g.t+.72;
    }
    if(dx<dist){dist=dx;nearest=o}
  }
  if(!nearest||hero&&g.t<b.clearRail)return;
  const o=nearest,z=o.d/2;
  if(dist>o.w/2+width||Math.abs(b.z)>z+depth)return;
  if(o.openedAt!=null||o.special==='flat'){
    // A shallow roll-on deck travels with the train. Coming alongside it
    // is safe, but only taking the gap across the tracks earns the boost.
    if(hero&&o.special==='flat'&&Math.abs(b.vz)>6&&Math.abs(b.z)<.9&&b.y<1.25&&g.t-m.salvagedAt>14){
      m.salvagedAt=g.t;
      g.supplies.grant(g,'rush',o);
      g.event('notice',o,{title:'穿过平板车！连冲 7 秒'});
    }
    if(b.y<.49){b.y=.49;b.vy=Math.max(b.vy,0)}
    return;
  }
  if(b.y>=o.h-.06||b.y>1.9&&b.vy>4){
    if(hero&&!b.railJump){
      b.railJump=true;
      g.stunt('rail','飞越货列',1600);
    }
    if(b.y<o.h){b.y=o.h;b.vy=Math.max(b.vy,0)}
    return;
  }
  // Side impacts bounce out of the crossing. The locomotive deflects
  // parallel traffic onto the shoulder instead of pinning it on a seawall.
  const side=Math.sign(b.z)||Math.sign(-b.vz)||1;
  const head=o.engine&&dist>o.w*.5-1.2&&(b.x-o.x)*m.direction>0;
  const impact=Math.max(0,-side*b.vz,head?Math.abs(m.railSpeed-b.vx):0);
  b.z=side*(z+depth+.015);
  b.vz=side*Math.max(2.5,Math.min(12,impact*.52));
  b.vx=clamp(.71*b.vx+m.railSpeed*.24,-19,19);
  b.impact=1;
  if(!hero){
    if(b.alive&&b.kind==='cop'&&impact>6&&b.owned>0)g.launch(b,.15*m.direction,side,true,true);
    return;
  }
  if(impact<3||g.t-m.lastTrainHit<1.18)return;
  m.lastTrainHit=g.t;
  if(g.t-m.goldAt<.35)return;
  if(!g.rush)g.damage(head?13:8,'train');
  g.rush=0;g.wait=Math.min(g.wait,.58);
  g.event('bump',b);
  g.event('notice',b,{title:m.phase==='train'?'等金色车厢，贴近再冲撞':'货列挡路！冲上跳台越过去'});
}

export function hitGate(g,m,b){
  if(b.y>2.48)return;
  const hero=b===g.car;
  for(const gate of m.gates){
    if(gate.broken||Math.abs(b.x-gate.x)>gate.w/2+b.d+b.r||Math.abs(b.z-gate.z)>6)continue;
    const dz=Math.abs(b.z-gate.z),reach=b.r+b.d*Math.abs(Math.sin(b.a));
    const blade=hero&&g.rush>0;
    if(dz>reach+gate.d*.5+(blade?1.68:0))continue;
    if((blade||hero&&Math.abs(b.vz)>16.5||!hero&&b.owned>0&&Math.abs(b.vz)>6)&&
        Math.abs(b.x-gate.x)<gate.w*.5+1&&clear(b,gate)){
      m.smash(g,gate);continue;
    }
    const hit=resolve(b,[gate.x-gate.w/2,gate.x+gate.w/2,gate.z-.36,gate.z+.36]);
    if(!hero||hit<1.2||g.t-gate.bump<1.2)continue;
    gate.bump=g.t;g.wait=0;
    g.event('bump',b);
    g.event('notice',gate,{title:'闸门没开！贴住再按冲撞'});
  }
}
