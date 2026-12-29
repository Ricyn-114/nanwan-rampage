// Keep scoring, tow/throw, and the hazard of a moving chassis in the
// simulation. The renderer only owns the separated, non-damaging parts.
import {clamp} from './drive.mjs';

export function armBreakup(body,nx,nz,boost,chain){
 if(body.job||!['cop','car','tank'].includes(body.kind))return;
 body.breakup={
   nx,nz,boost,chain,
   // The initial impulse pitches the whole body before its fasteners fail.
   after:body.kind==='tank'?.128:boost?.088:chain?.147:.277,
   held:false
 };
}
export function testBreakup(g,b,wall=0,drop=0,impact=0){
 const err=b.breakup;
 if(!err||b.alive||!b.active||b.split)return;
 if(g.tow===b||b.vacuum){
   err.held=true;
   return;
 }
 if(err.held){
   err.held=false;
   // A winch or coil should throw a car, not scatter it at the player's feet.
   err.after=b.age+.36;
   const s=Math.hypot(b.vx,b.vz)||1;
   err.nx=b.vx/s;err.nz=b.vz/s;
 }
 const hard=wall>4.3||drop>4.6||impact>4.2;
 if(!hard&&b.age<err.after)return;
 const tank=b.kind==='tank';
 const power=clamp(.52+Math.hypot(b.vx,b.vz)*.011+Math.max(wall,drop,impact)*.013,.55,1.38);
 b.breakup=null;
 b.split=++g.fractures;
 g.event('wreck',b,{
   who:b.kind,body:b,serial:b.split,hard,power,
   y:b.y,a:b.a,spin:b.spin,pitch:b.pitch,tilt:b.tilt,roll:b.roll,
   vx:b.vx,vy:b.vy,vz:b.vz,w:b.w,rot:b.rot,aim:b.aim||0,
   nx:err.nx,nz:err.nz,launch:err.boost,seed:(g.tick*1237+g.fractures*43)>>>0
 });
 // The core remains throwable. Shorten its capsule so a missing bumper
 // cannot hit traffic. A new vehicle() replaces these values on recycling.
 b.d=tank?.99:.57;b.r=tank?1.14:.73;b.weight*=tank?.69:.53;
 b.vy*=tank?.82:.72;b.vx*=.8;b.vz*=.8;
 b.rot*=.69;b.w*=.79;
}

export function detachAircraft(g,h,s){
 const vx=(s.end.x-s.land.x)*1.12,vz=(s.end.z-s.land.z)*1.12;
 s.split=true;
 g.event('wreck',h,{
   who:'heli',serial:++g.fractures,hard:true,power:1.19,
   y:h.y,a:h.a,spin:0,pitch:s.pitch,roll:s.roll,tilt:0,vx,vy:1.15,vz,w:s.sign*2.8,rot:0,
   rotor:s.rotorTime*29.36,nx:-s.fx,nz:-s.fz,seed:(g.tick*1237+g.fractures*43)>>>0
 });
}
