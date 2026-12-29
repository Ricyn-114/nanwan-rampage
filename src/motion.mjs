import {dt,clamp,norm,wrap,mix,spot,PI} from './drive.mjs';
import {bounds,X} from './paths.mjs';
export {bounds};
export function vehicle(kind,x,z,a,id=0){
 const [r,d,weight]=({hero:[1.16,1.66,2.9],cop:[1.055,1.34,1.84],car:[1,1.24,1.54],tank:[1.74,1.61,5.65]})[kind];
 return {kind,id,x,z,a,y:0,vx:0,vz:0,vy:0,w:0,speed:0,slide:0,r,d,weight,steer:0,pitch:0,roll:0,active:true,alive:true,retiring:false,split:false,breakup:null,vacuum:false,
   stuck:0,reverse:0,age:0,recent:-3,bodyHit:-9,damage:0,spin:0,aim:0,pivot:0,fire:0,activeShot:null,
   timer:0,scale:1,impact:0,nextHit:0,thrown:false,thrust:0,owned:0,wraps:0,tilt:0,rot:0,boost:0,jump:0};
}
export function handle(b,gas,steer,top,force,grip,yaw,skid=false){
 const x=Math.cos(b.a),z=Math.sin(b.a);
 const f=b.vx*x+b.vz*z, side=b.vz*x-b.vx*z;
 const turn=steer*yaw*clamp((Math.abs(f)+Math.abs(gas)*3.82)/6.25,0,1)*(f<-1.4?-1:1);
 b.steer=mix(b.steer,-steer*.47,dt*14);
 b.w=mix(b.w,b.y>.34?turn*.54:turn,dt*(b.kind==='hero'?13:7.35));
 const accel=(gas!==0?(gas*f<-1?43:force)*gas:0)
   -(Math.abs(gas)>.05?Math.abs(gas)*force*f/(f<0?top*.53:top):f*2.47)
   -(skid?.27:0)*f;
 const lateral=side*(b.y>.3?1.1:grip);
 const throttle=accel*(b.y>.3?.12:1);
 b.vx+=(x*throttle+z*lateral)*dt;b.vz+=(z*throttle-x*lateral)*dt;
 b.roll=mix(b.roll,clamp(-f*b.w*.0044,-.162,.162),dt*9);
 b.pitch=mix(b.pitch,clamp(accel*.0022,-.067,.093),dt*7);
 b.speed=f;b.slide=side;
}
export function velocity(b,x,z){return b.vx*x+b.vz*z}
export function circles(b){
 const x=Math.cos(b.a)*b.d,z=Math.sin(b.a)*b.d;
 return [{x:b.x+x,z:b.z+z},{x:b.x,z:b.z},{x:b.x-x,z:b.z-z}];
}
export function resolve(b,rect){
 const [l,r,t,m]=rect,R=b.r+b.d;
 if(b.x<l-R||b.x>r+R||b.z<t-R||b.z>m+R)return 0;
 let hit=0;
 for(const side of [1,-1,0]){
   const p=spot(b,b.d*side);
   let x=p.x-clamp(p.x,l,r),z=p.z-clamp(p.z,t,m),len=x*x+z*z;
   if(len>=b.r*b.r)continue;
   let depth;
   if(len<1e-9){
     const nearest=Math.min(p.x-l,r-p.x,p.z-t,m-p.z);
     x=nearest===p.x-l?-1:nearest===r-p.x?1:0;z=x?0:nearest===p.z-t?-1:1;
     depth=nearest+b.r;
   }else{
     len=Math.sqrt(len);x/=len;z/=len;depth=b.r-len;
   }
   b.x+=x*depth;b.z+=z*depth;
   const speed=-velocity(b,x,z);
   if(speed>0){
     const v=speed*(b.alive?1.285:1.55);
     b.vx+=x*v;b.vz+=z*v;
     const k=Math.cos(b.a)*z-Math.sin(b.a)*x;
     b.w+=clamp(k*side*(speed*.16+.06),-2.5,2.5);
     hit=Math.max(speed,hit);
   }
 }
 return hit;
}
const westPassage=[[-158,-X,-160,-33],[-158,-X,-21,160],[-158,-129,-33,-21]];
export function integrate(b,boarding=false){
 b.age+=dt;b.owned=Math.max(0,b.owned-dt);
 b.impact=Math.max(0,b.impact-dt*3.3);b.fire=Math.max(0,b.fire-dt*3);
 const speedCap=Math.max(1,Math.sqrt(b.vx*b.vx+b.vz*b.vz)/(b.alive?46:56));
 b.vx/=speedCap;b.vz/=speedCap;
 b.a=wrap(b.a+clamp(b.w,-10,10)*dt);
 b.x+=b.vx*dt;b.z+=b.vz*dt;
 if(!b.alive){
   b.spin+=b.rot*dt;
   const fric=b.y>.25?.32:2.72;
   b.vx*=1-dt*fric;b.vz*=1-dt*fric;b.w*=1-dt*fric;
   if(b.y<.42&&b.vy<2){
     b.rot*=1-6*dt;b.spin+=wrap(Math.round(b.spin/PI)*PI-b.spin)*dt*6;
   }
 }
 let hit=0;
 for(let i=boarding?1:0;i<bounds.length;i++)hit=Math.max(hit,resolve(b,bounds[i]));
 if(boarding)for(const wall of westPassage)hit=Math.max(hit,resolve(b,wall));
 return hit;
}
export function contact(a,b){
 const dx=a.x-b.x,dz=a.z-b.z,r=a.r+b.r+a.d+b.d;
 if(dx*dx+dz*dz>r*r||Math.abs(a.y-b.y)>(a.kind==='tank'||b.kind==='tank'?2.43:1.42))return;
 const r2=a.r+b.r;
 let sq=r2*r2,nx=0,nz=0,px,pz,found=false;
 const as=circles(a),bs=circles(b);
 for(const p of as)for(const q of bs){
   let x=q.x-p.x,z=q.z-p.z,dist=x*x+z*z;
   if(dist<sq){sq=dist;nx=x;nz=z;px=(p.x+q.x)*.5;pz=(p.z+q.z)*.5;found=true}
 }
 if(!found)return;
 const d=Math.sqrt(sq);
 if(!d){nx=1;nz=0}else{nx/=d;nz/=d}
 const v=velocity(a,nx,nz)-velocity(b,nx,nz);
 const k=b.weight/(a.weight+b.weight),depth=r2-d;
 a.x-=nx*k*depth;a.z-=nz*k*depth;b.x+=nx*(1-k)*depth;b.z+=nz*(1-k)*depth;
 return {nx,nz,x:px,z:pz,v,k};
}
export function bounce(a,b,c){
 const {k,nx,nz,v}=c;
 if(v<=0)return;
 const scale=1.28*v;
 a.vx-=nx*k*scale;a.vz-=nz*k*scale;b.vx+=nx*(1-k)*scale;b.vz+=nz*(1-k)*scale;
 const sa=Math.cos(a.a)*nz-Math.sin(a.a)*nx,sb=Math.cos(b.a)*nz-Math.sin(b.a)*nx;
 a.w-=clamp(sa*.085*v*k,-1.5,1.5);b.w+=clamp(sb*.107*v*(1-k),-2,2);
}
