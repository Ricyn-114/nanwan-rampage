import {clamp,dt,PI,wrap,distance} from './drive.mjs';
import {entryClear,startPatrol} from './dispatch.mjs';

// A dockworker's loading skid. Keep it separate from the permanent city ramps
// so it can appear with the barricades and cannot be spent during the hunt.
export const skid={x:-79,z:-30.75,half:3.7,width:2.55,rise:1.56,a:PI};
const crossing={x:-92.5,z:-27};

export function closePier(g,m){
  for(const [x,z] of [[-86,-30.9],[-86,-27],[-86,-23.1],[-99,-29],[-99,-25.1]]){
    if(distance({x,z},g.car)>6)m.blocks.push({x,z,w:1,d:3.9,broken:false});
  }
  if(distance(g.car,skid)>8)m.skid={...skid,foldedAt:null};
}

// Assign one free patrol car to a single pass across the intersection.
// It must enter from out of sight up the side street, never appear on the
// player's line. Once committed it can be dodged, rammed, hooked or pulsed.
export function approach(g,m){
  const c=g.car,dx=c.x-crossing.x,dz=c.z-crossing.z;
  if(!m.boat||dx<21||dx>83||Math.abs(dz)>28||c.vx>-4)return;
  if(!m.signalled&&m.skid?.foldedAt===null&&dx>24&&dx<=61&&Math.abs(dz)<=10){
    m.signalled=true;
    g.event('notice',c,{title:g.profile.fixed?'冲破路障，或走青色跳台':'冲破路障，或走右侧跳台'});
  }
  if(m.intercept||!g.stars||dx<29)return;
  // A landscape chase lens sees the entire north approach by the time the
  // truck reaches the last straight. Start the longer south run while the
  // player is still turning into the avenue, using the actual camera.
  const longRun=dx>46;
  if(longRun&&(!g.dispatchView||g.profile.fixed||Math.abs(dz)<11))return;
  if(!longRun&&Math.abs(dz)>10)return;
  const b=g.cops.find(o=>!o.active);
  if(!b)return;
  const dir=longRun?-1:1;
  for(const lead of longRun?[77,84,92,101]:[31,26,37,44,51,58]){
    const p={x:crossing.x+(longRun?1:0),z:crossing.z-dir*lead};
    if(!entryClear(g,p))continue;
    const speed=clamp(lead*Math.max(longRun?19.5:22,-c.vx)/dx,14,26);
    startPatrol(g,b,p,dir*PI/2,speed);
    m.intercept={b,speed,dir,until:g.t+(lead+6)/speed};
    b.ramReady=m.intercept.until+.5;
    break;
  }
}

export function crossStreet(g,pass,b){
  if(!pass||pass.b!==b)return;
  if(g.t>=pass.until||!b.alive||b.retiring||g.tow===b||b.stun>0||b.owned>0||
     Math.abs(b.vx)>3||b.vz*pass.dir<pass.speed*.78||b.impact>0||b.y>.2){
    pass.b=null;return;
  }
  // Cancel the chase AI's steering during the pass only. A collision or
  // player action cancels the order, so it can never undo a real impulse.
  b.w=b.vx=b.steer=0;b.a=pass.dir*PI/2;b.speed=pass.speed;b.vz=pass.dir*pass.speed;
}

export function takeSkid(g,m,b){
  const ramp=m.skid;
  if(!ramp||ramp.foldedAt!==null||b.y>skid.rise+.12||b.vy>1||b.jump>0)return;
  const ahead=skid.x-b.x,side=Math.abs(b.z-skid.z);
  if(Math.abs(ahead)>skid.half||side>skid.width)return;
  const u=(ahead+skid.half)/(2*skid.half),height=u*skid.rise;
  if(b.y>height+.19)return;
  if(b.vx>1||b.y<height-.48){
    g.foldRamp(ramp,b,true);return;
  }
  b.y=height;b.vy=0;b.tilt=.185;
  if(u<.91||b.vx>-.9)return;
  const powered=g.rush>0;
  // The spring launches even a stock car. Set a shallow inward angle so
  // a straight run lands between the mooring posts. Steering stays live.
  const speed=clamp(-b.vx,27,39),flight=31/speed;
  b.vx=-speed;b.vz=(-27-b.z)/flight;
  b.a=wrap(Math.atan2(b.vz,b.vx));b.w*=.12;
  b.vy=9.05*(flight+dt)-b.y/flight;
  b.jump=.35;b.jumpX=b.x;b.jumpZ=b.z;
  g.foldRamp(ramp,b,false);g.jumps++;
  g.event('jump',b,{powered});
  m.flewAt=g.t;
}
