import {clamp,dt,distance,PI,spot} from './drive.mjs';
import {clear,free} from './paths.mjs';

const cycle=3.25,flight=.79,radius=1.13;
export const hammerSlot=4;
export const hammerMask=1<<(hammerSlot-1);
export const reward='破城锤';

// A powered chain reel. It winds in on a blocked side and pays out again
// once the path clears. Loose balls use gravity and skip on the pavement.
export function deployBall(g){
 const b=g.car;
 g.event('cable',b);
 return {x:b.x,y:b.y+1.7,z:b.z,vx:0,vz:0,vy:0,a:b.a+PI,spin:b.w<0?-1:1,
   elapsed:0,reach:0,flying:false,hits:new Set(),struck:0,roll:0};
}
function fire(g,s){
 const c=g.car,aim=spot(c,18);
 const h=Math.atan2(aim.z-s.z,aim.x-s.x);
 s.vx=Math.cos(h)*43;s.vz=Math.sin(h)*43;s.vy=2.26;
 s.y=Math.max(1.39,s.y);s.flying=true;s.elapsed=0;
 g.event('fling',s);
}
function strike(g,s,b){
 if(b===g.car||!b.active||!b.alive||b===g.tow||s.hits.has(b)||Math.abs(s.y-b.y-1)>2.07)return;
 if(distance(b,s)>radius+b.d+b.r)return;
 // Test the full capsule, including the ends of a lorry.
 const u=Math.cos(b.a),v=Math.sin(b.a),dx=s.x-b.x,dz=s.z-b.z;
 const d=clamp(dx*u+dz*v,-b.d,b.d);
 if((dx-u*d)**2+(dz-v*d)**2>(radius+b.r)**2||!clear(s,b))return;
 s.hits.add(b);
 const len=Math.hypot(s.vx,s.vz)||1;
 if(b.job){
   // The vault's closed locks and the convoy's damage grace still apply.
   g.hitVan(b,s.flying?2:1,'chain');
 }else if(b.kind==='tank'&&!s.flying){
   b.stun=Math.max(b.stun||0,.8);
   b.vx+=s.vx*.34;b.vz+=s.vz*.34;
   s.hits.delete(b);s.stagger=g.t+.78;
   g.event('hammerHit',s);
 }else{
   g.launch(b,s.vx/len,s.vz/len,true,true);
   if(++s.struck===4)g.stunt('ball','横扫千军',2300);
 }
}
export function swingBall(g,power,pressed){
 const s=power.ball,c=g.car;
 s.elapsed+=dt;
 if(!s.flying&&(pressed||s.elapsed>=cycle))fire(g,s);
 if(s.flying){
   s.x+=s.vx*dt;s.z+=s.vz*dt;
   s.vy-=23*dt;s.y+=s.vy*dt;
   if(s.y<radius){
     s.y=radius;s.vy=Math.abs(s.vy)*.53;
     g.event('hammerHit',s);
   }
   s.roll+=dt*15;
 }else{
   const lastX=s.x,lastZ=s.z;
   s.a+=s.spin*dt*(4.25+clamp(s.elapsed*4)*1.36);
   const limit=Math.min(6.55,s.reach+dt*21),x=Math.cos(s.a),z=Math.sin(s.a);
   const target={x:c.x+limit*x,z:c.z+limit*z};
   // The chain can swing through a breached wall but cannot hit enemies
   // behind an intact one. Radial shortening keeps it out of scenery.
   let length=limit;
   if(!free(target.x,target.z,radius)||!clear(c,target,radius)){
     let lo=0,hi=length;
     for(let k=0;k<5;k++){
       const d=(lo+hi)*.5;
       target.x=c.x+d*x;target.z=c.z+d*z;
       if(free(target.x,target.z,radius)&&clear(c,target,radius))lo=d;
       else hi=d;
     }
     length=lo;
   }
   s.reach=length;
   s.x=c.x+length*x;s.z=c.z+length*z;s.y=1.58+c.y+Math.sin(2*s.a)*.21+2*clamp((3.8-length)/2);
   s.vx=clamp((s.x-lastX)/dt,-55,55);s.vz=clamp((s.z-lastZ)/dt,-55,55);
   s.roll+=dt*8;
 }
 if(g.demolition&&s.y<4.1)g.mission.hammer(g,s,radius+.29);
 const blocked=s.flying&&!free(s.x,s.z,radius*.88);
 if(!blocked&&(s.flying||s.reach>2.5)){
   for(const b of g.cars)if(b.kind!=='tank'||s.flying||!(s.stagger>g.t))strike(g,s,b);
   g.hitProps({...s,y:s.y-radius,r:radius,d:0,a:0,owned:1,alive:false});
 }
 if(blocked||s.flying&&s.elapsed>=flight){
   g.event('hammerHit',s);power.ball=null;
   power.active=0;power.ready=g.t+power.def.delay;
 }
}
