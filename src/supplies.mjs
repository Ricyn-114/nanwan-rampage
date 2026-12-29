import {clamp,dt} from './drive.mjs';

export const supplyDuration={shield:8,rush:7,magnet:10};

// Fixed sites make a detour repeatable without consuming the traffic RNG.
// The first nine follow the island's 3x3 blocks. The last three sit beyond
// the outer traffic lanes, where the long way round needs an incentive.
const sites=[
  [-54,-54,'rush',-.12], [10,-55,'shield',.13], [64,-54,'magnet',-.26],
  [-103,-3.36,'shield',.19], [-9,0,'magnet',-.08], [65,2,'rush',.14],
  [-47.5,57.75,'magnet',.09], [5,55,'rush',-.12], [58,54,'shield',.22],
  [-32,-88,'shield',-.14], [103,-81,'rush',.12], [62,88,'magnet',-.13]
];
export const supplyCount=sites.length;

export class Supplies{
 constructor(g){
   this.shield=this.rush=this.magnet=0;
   this.items=(g?.map?.sites||sites).map(([x,z,type,a])=>({x,z,type,a,spent:false}));
 }
 grant(g,type,p=g.car,seconds=supplyDuration[type]){
   if(typeof supplyDuration[type]!=='number'||g.done||g.mission?.state==='sail')return false;
   const duration=seconds+(type==='shield'?g.profile?.screen||0:0);
   this[type]=Math.max(duration,this[type]);
   if(type==='rush')g.wait=0;
   if(type==='magnet'&&g.winch)g.winch.wait=0;
   g.event('supply',p,{type,duration});
   return true;
 }
 tick(g){
   if(g.done||g.mission?.state==='sail')return;
   for(const type in supplyDuration){
     this[type]=this[type]>dt+1e-8?this[type]-dt:0;
   }
   // Test the actual capsule and extended blade. Crates never steer traffic,
   // slow the driver, or award a distant pickup for an unrelated explosion.
   const b=g.car;
   if(b.y>1.47)return;
   const x=Math.cos(b.a),z=Math.sin(b.a);
   for(const p of this.items){
     if(p.spent)continue;
     const dx=p.x-b.x,dz=p.z-b.z;
     if(dx*dx+dz*dz>36)continue;
     const f=x*dx+z*dz,side=x*dz-z*dx;
     const gap=f-clamp(f,-b.d,b.d+1.65*(g.punch||0));
     if(gap*gap+side*side>(b.r+.94)**2)continue;
     p.spent=true;p.at=g.t;
     p.vx=b.vx;p.vz=b.vz;p.side=side<0?-1:1;
     this.grant(g,p.type,p);
   }
 }
}
