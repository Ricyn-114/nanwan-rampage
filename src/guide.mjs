import {Model} from './kit.mjs';
import {distance,clamp} from './drive.mjs';

const gold='#ffdb42',green='#7ff7ad';
export function routeColor(m){
 return m.boat||m.brief?.markers?.some(o=>o.body===m.target&&o.tone==='green')?green:gold;
}

function arrow(tone) {
 const m=new Model();
 for(const side of [-1,1]){
   m.glow(0,.085,.69*side,2.15,.016,.86,'#112020',side*.75);
   m.glow(0,.103,.69*side,1.93,.014,.57,tone,side*.75);
   m.glow(.183,.119,.69*side,1.87,.014,.11,'#fff9d4',side*.75);
 }
 return m.pack(false,false);
}
export class Guide {
 constructor(scene){
   this.paths=[gold,green].map(color=>{
     const base=arrow(color);
     return Array.from({length:14},()=>{const mesh=base.clone();scene.add(mesh);return mesh})
   })
 }
 draw(g){
   for(const p of this.paths)for(const el of p)el.visible=false;
   const m=g.mission;
   if(!g.onRoad&&!g.t||g.done||g.trial||g.preview||g.showcase||m.state==='sail')return;
   const pool=this.paths[+(routeColor(m)===green)],pts=m.route;
   let i=0,from=g.car,travel=0,step=6.4;
   for(let j=1;j<pts.length&&i<pool.length;j++){
     const to=pts[j],len=distance(from,to);
     const a=Math.atan2(to.z-from.z,to.x-from.x);
     for(;step<len&&i<pool.length;step+=6.4){
       const d=travel+step;
       if(j===pts.length-1&&len-step<4.5||d>78)return;
       const x=from.x+step*Math.cos(a),z=from.z+step*Math.sin(a);
       if(x<-100&&m.boat&&g.stage===1&&!g.demolition)return;
       const el=pool[i++];el.visible=true;el.position.set(x,0,z);el.rotation.y=-a;
       const pulse=g.profile.steady?0:.09*Math.cos(d*.36-g.t*4.8);
       el.scale.setScalar(.91+.18*clamp((d-6)/16)+pulse)
     }
     step=Math.max(0,step-len);travel+=len;from=to;
   }
 }
}
