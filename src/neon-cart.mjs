import {dt,distance,spot,wrap,clamp,mix,PI} from './drive.mjs';
import {vehicle,integrate,contact,bounce} from './motion.mjs';
import {clear,free} from './paths.mjs';

// A short drawbar with a telescoping safety reel. Rather than steering a
// second car, apply tension in the direction of the hitch. Keep transverse
// inertia on corners: a flick can swing the case into a car alongside us.
export const reach=6.35;
const cos=Math.cos,sin=Math.sin;
const empty=(p)=>free(p.x,p.z,1.78);
function mount(c){
  for(const offset of [0,PI/5,-PI/5,PI/2,-PI/2,PI])for(const r of [reach,5,4.4]){
    const p=spot({...c,a:c.a+offset},-r);
    if(empty(p)&&clear(c,p,.94))return p;
  }
  return {x:c.x,z:c.z};
}

export function attach(g){
  const c=g.car,p=mount(c);
  const cart=Object.assign(vehicle('car',p.x,p.z,c.a),{
    r:1.32,d:.42,weight:3.8,vx:c.vx*.64,vz:c.vz*.64,owned:1,trail:[],
    reels:0,at:g.t,sweep:0,contactAt:-10,spinAt:-10,rollAngle:0,crushes:0
  });
  g.event('cable',cart);
  return cart;
}

// The centre of the truck leaves a path on drivable land. If an inside
// corner blocks a straight cable, wind the safe along that path. There is
// no scoring when a hard corner requires an emergency recovery.
function reel(c,p){
  if(!p.trail.length||distance(p.trail[0],c)>.52){
    p.trail.unshift({x:c.x,z:c.z});
    if(p.trail.length>25)p.trail.pop();
  }
  if(distance(p,c)<9.7&&clear(c,p,.14))return false;
  let best;
  for(const q of p.trail){
    const d=distance(q,c);
    if(d>8||!empty(q)||!clear(c,q,.32))continue;
    if(!best||Math.abs(d-reach)<Math.abs(distance(best,c)-reach))best=q;
  }
  if(!best||distance(best,c)<3.3)best=mount(c);
  p.x=best.x;p.z=best.z;p.vx=c.vx;p.vz=c.vz;p.reels++;
  return true;
}

function collision(g,p){
  if(p.y>1.68)return;
  const fast=Math.hypot(p.vx,p.vz)>8;
  for(const b of g.enemies){
    if(!b.active||!b.alive||b.vacuum||distance(p,b)>6)continue;
    const touch=contact(p,b);
    if(!touch)continue;
    if((fast||g.rush>0||g.flick)&&clear(p,b,.12)&&
       (b.kind!=='tank'||p.sweep>.43||Math.hypot(p.vx,p.vz)>29)){
      g.launch(b,touch.nx,touch.nz,true);
      p.crushes++;p.contactAt=g.t;
      if(p.sweep>.28)g.stunt('cart','甩柜扫街',2300);
      p.vx*=.81;p.vz*=.81;
      g.wait=Math.min(.68,g.wait);
    }else bounce(p,b,touch);
  }
}

export function trail(g,p){
  const c=g.car;
  const x=cos(c.a),z=sin(c.a);
  const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz)||.001;
  const nx=dx/d,nz=dz/d;
  const speed=Math.hypot(c.vx,c.vz);
  const radial=(p.vx-c.vx)*nx+(p.vz-c.vz)*nz;
  const out=(d-reach)*55+radial*10.8;
  const side=dx*z-dz*x;
  const turn=Math.abs(c.w);
  const spring=g.flick?1.7:turn>1.1?2.9:8.4;
  const damping=g.flick?.7:turn>1.1?1.65:3.9;
  const drag=clamp(out,-107,174);
  const ax=-nx*drag-(dx+x*reach)*spring-(p.vx-c.vx)*damping;
  const az=-nz*drag-(dz+z*reach)*spring-(p.vz-c.vz)*damping;
  p.vx+=dt*ax;p.vz+=dt*az;
  // A locked handbrake turn still carries the safe around the outside.
  if(g.flick){
    p.vx+=z*c.w*6*dt;p.vz-=x*c.w*6*dt;
  }
  const beforeX=p.x,beforeZ=p.z;
  const angle=Math.atan2(-dz,-dx);
  p.w=clamp(wrap(angle-p.a)*8.2,-7,7);
  const hit=integrate(p);
  if(hit>9&&g.t-p.contactAt>.4){
    g.event('bump',p);p.contactAt=g.t;
  }
  p.vy+=dt*((c.y*.62-p.y)*17-p.vy*3.1-(c.y>.64?0:15));
  p.y=Math.max(0,p.y+p.vy*dt);
  if(!p.y)p.vy=0;
  // Keep the truck and cart on opposite sides of the hitch, even
  // under hard braking or a low-speed reverse out of a dead end.
  if(distance(c,p)<4.38){
    const next=spot({x:c.x,z:c.z,a:angle},-4.44);
    if(empty(next)&&clear(c,next,.43)){
      p.x=next.x;p.z=next.z;
      p.vx-=nx*Math.min(0,radial);p.vz-=nz*Math.min(0,radial);
    }
  }
  p.roll=mix(p.roll,clamp(-side*.032,-.2,.2),dt*10);
  p.sweep=clamp(Math.abs(side)/reach)*clamp(speed/12);
  p.pitch=mix(p.pitch,clamp(p.vy*.031,-.18,.22),dt*10);
  if(reel(c,p)){p.spinAt=g.t;return false}
  p.rollAngle=(p.rollAngle+Math.hypot(p.x-beforeX,p.z-beforeZ)/.41)%(PI*2);
  p.owned=1;
  g.hitProps(p);
  collision(g,p);
  return true;
}

// Additional rolling resistance scales with accumulated cargo. Only drag
// velocity parallel to the truck so that throttle/steering stay responsive.
export function weight(g,p,loaded){
  const c=g.car;
  if(g.flick||c.y>.6||g.power.thrust)return;
  const x=cos(c.a),z=sin(c.a),speed=c.vx*x+c.vz*z;
  // A tug on a taut chain accelerates BOTH bodies. At corner exit the
  // slack lets the player get a clean start before pulling the cart.
  if(g.lastBoost===g.t&&speed>0){
    const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz);
    if(d>5.5){
      const extra=Math.max(0,((c.vx-p.vx)*dx+(c.vz-p.vz)*dz)/d);
      const impulse=Math.min(11,extra*(.38+.043*loaded));
      c.vx-=dx/d*impulse;c.vz-=dz/d*impulse;
      p.vx+=dx/d*impulse;p.vz+=dz/d*impulse;
    }
  }
  const rolling=speed*(.16+.048*loaded);
  const drag=Math.max(0,speed-18)**2*(.087+.008*loaded);
  const resistance=dt*(rolling+drag);
  c.vx-=resistance*x;c.vz-=resistance*z;
}
