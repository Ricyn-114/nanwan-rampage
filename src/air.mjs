import {dt,clamp,distance,norm} from './drive.mjs';
import {clear,free} from './paths.mjs';
import {startClaw,updateClaw} from './magnet.mjs';

// The helicopter follows the car during acquisition only. Once the two
// beacons have been released their positions stay fixed, even on a U-turn.
function aim(m,c){
  const speed=norm(c.vx,c.vz);
  const a=speed>3?Math.atan2(c.vz,c.vx):c.a;
  const fx=Math.cos(a),fz=Math.sin(a),pad=m.depth+.08;
  let lead=clamp(speed*(m.lock+.045)+.46,0,m.expert?41:25),centre;
  // Retract to the last clear section of street, then trim each end to
  // avoid dropping a beacon through a wall or across the seawall.
  for(;lead>=0;lead=Math.max(0,lead-1.6)){
    const p={x:c.x+lead*fx,z:c.z+lead*fz};
    if(free(p.x,p.z,pad)&&clear(c,p,.35)){centre=p;break}
    if(!lead)return false;
  }
  function reach(s){
    let len=m.wide?5.24:4.23;
    while(len>0){
      const end={x:centre.x-s*fz*len,z:centre.z+s*fx*len};
      if(free(end.x,end.z,pad)&&clear(centre,end,pad))return len;
      len-=.49;
    }
    return 0;
  }
  const l=reach(-1),r=reach(1),offset=(r-l)*.5;
  if(l+r<3.1)return false;
  m.x=centre.x-fz*offset;m.z=centre.z+fx*offset;
  m.r=(l+r)*.5;m.a=a;m.fx=fx;m.fz=fz;
  return true;
}

// Test the centre of the vehicle with a small contact allowance. A player
// scraping a wing mirror or crossing above the wires keeps their speed.
function inside(m,b){
  const x=b.x-m.x,z=b.z-m.z;
  return b.y<1.17&&Math.abs(x*m.fx+z*m.fz)<m.depth+.68&&
    Math.abs(z*m.fx-x*m.fz)<m.r+.44;
}

function clearGrid(g,m){
  g.heli.mark=null;
  g.heli.timer=m.expert?1.63:m.wide?2.07:3.04;
}

function breakGrid(g,m,source){
  const c=g.car;
  clearGrid(g,m);
  if(source==='rush'){
    // A precise ram turns the charge against the cars right on our bumper.
    g.wait=0;
    for(const b of g.cops){
      if(!b.active||!b.alive||distance(b,c)>10||!clear(c,b))continue;
      const a=Math.atan2(b.z-c.z,b.x-c.x);
      g.launch(b,Math.cos(a),Math.sin(a),true);
    }
    g.addMoney(c,1350,1.6,'电网反击');
  }
  g.event('gridbreak',c,{source});
}
function discharge(g,m){
  const c=g.car;
  for(const b of g.cops){
    if(!b.active||!b.alive||!inside(m,b))continue;
    const side=(b.z-m.z)*m.fx-(b.x-m.x)*m.fz>0?1:-1;
    g.launch(b,-side*m.fz,side*m.fx,true);
    g.event('gridcop',b);
  }
  if(m.hit||!inside(m,c))return;
  let source=g.rush>0?'rush':g.supplies?.shield>0?'shield':null;
  if(!source&&g.profile.jammer&&g.spareJammer>0){
    --g.spareJammer;source='jammer';
  }
  if(source){
    breakGrid(g,m,source);
    return;
  }
  // Stall the motor and bleed off inertia. Steering and the spring
  // remain live, so a well timed input can kick the drivetrain free.
  m.hit=true;
  c.vx*=.19;c.vz*=.19;c.speed*=.19;
  g.shockFor=g.shock=m.wide?1.92:1.62;
  g.damage(m.wide?11:8,'emp');
  g.event('gridhit',c);
}

export function airIntercept(g){
  const h=g.heli,c=g.car,m=h.mark;
  if(m?.claw)return updateClaw(g,m);
  if(!m){
    h.timer-=dt;
    if(h.timer>0||distance(h,c)>36||g.stage===1&&c.x<-103&&Math.abs(c.z+27)<6)return;
    if(startClaw(g))return;
    const wide=g.stars>=4;
    const total=wide?1.38:1.61;
    const mark={wide,expert:g.stars>=5,total,left:total,depth:wide?2:1.72,lock:wide?.79:.94,phase:'track'};
    if(!aim(mark,c)){h.timer=.2;return}
    h.clawNext=true;h.mark=mark;g.event('spotlight',mark);
    return;
  }
  if(m.phase==='live'){
    m.ttl-=dt;
    if(m.ttl<=0)clearGrid(g,m);
    else discharge(g,m);
    return;
  }
  m.left=Math.max(0,m.left-dt);
  if(m.phase==='track'){
    if(!aim(m,c)){clearGrid(g,m);return}
    if(m.left<=m.lock){
      m.phase='locked';
      g.event('gridlock',m);
    }
  }
  if(m.left===0){
    m.phase='live';m.ttl=m.wide?1.52:1.18;
    g.event('arc',m,{x0:h.x,z0:h.z,y0:h.y});
    discharge(g,m);
  }else if(m.phase==='locked'&&g.rush>0&&inside(m,c)){
    // A well-timed boost can beat the beacons to the road.
    breakGrid(g,m,'rush');
  }
}
