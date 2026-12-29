import {solids} from './layout.mjs';
import {clamp,norm,distance,PI,roadX,roadZ} from './drive.mjs';
export let X=107,Z=92;
const sizes=new WeakMap();
export function registerSize(solids,extent){if(extent)sizes.set(solids,extent)}
export let walls,bounds;
const terrainCache=new WeakMap();
let terrain,nodes;
export function free(x,z,r=0){
 if(Math.abs(x)>X-r||Math.abs(z)>Z-r)return false;
 for(const [a,b,c,d] of walls)if(x>a-r&&x<b+r&&z>c-r&&z<d+r)return false;
 return true;
}
// Segment/rectangle slab test shared by pursuers and line of sight.
export function clear(p,q,r=0){
 const x=p.x,z=p.z,dx=q.x-x||.0000001,dz=q.z-z||.0000001;
 for(let i=0;i<walls.length;i++){
   const w=walls[i],x1=(w[0]-r-x)/dx,x2=(w[1]+r-x)/dx;
   const a=Math.max(0,Math.min(x1,x2)),b=Math.min(1,Math.max(x1,x2));
   if(a>b)continue;
   const z1=(w[2]-r-z)/dz,z2=(w[3]+r-z)/dz;
   if(Math.max(a,Math.min(z1,z2))<=Math.min(b,Math.max(z1,z2)))return false;
 }
 return true;
}
export function nearest(list,b){
 let best=null,d=Infinity;
 for(const p of list){const r=(b.x-p.x)**2+(b.z-p.z)**2;if(r<d){best=p;d=r}}
 return best;
}
// A mission supplies both the scenery footprints and the traffic's route graph.
// Only the selected terrain participates in the fixed-step simulation.
export function useTerrain(layout=solids){
 if(terrain===layout)return;
 terrain=layout;
 [X,Z]=sizes.get(layout)||[107,92];
 const cached=terrainCache.get(layout);
 if(cached){({walls,bounds,nodes}=cached);return}
 walls=layout.map(b=>[b.x-b.w/2,b.x+b.w/2,b.z-b.d/2,b.z+b.d/2]);
 bounds=[[-230,-X,-230,230],[X,230,-230,230],[-230,230,-230,-Z],[-230,230,Z,230],...walls];
 nodes=[];
for(let z=-Z+4.5;z<Z-3;z+=5)for(let x=-X+4.5;x<X-3;x+=5){
 if(!free(x,z,2.17))continue;
 const node={x,z,i:nodes.length,edges:[]};
 for(let j=nodes.length-1;j>=0&&z-nodes[j].z<7;j--){
   const other=nodes[j];
   if(Math.abs(x-other.x)<=5&&clear(node,other,1.94)){node.edges.push(other);other.edges.push(node)}
 }
 nodes.push(node);
}
 terrainCache.set(layout,{walls,bounds,nodes});
}
useTerrain();
export class Navigator{
 constructor(){this.next=[];this.top=0;this.q=[]}
 update(to){
   const start=nearest(nodes,to);
   if(start===this.prev)return;
   this.prev=start;const q=this.q,n=this.next;
   n.fill(null);n[start.i]=start;q[0]=start;
   let j=0,end=1;
   while(j<end){
     const p=q[j++];
     for(const u of p.edges)if(!n[u.i]){n[u.i]=p;q[end++]=u}
   }
 }
 target(from,to){
   if(clear(from,to,1.84))return to;
   let at=nearest(nodes,from);
   for(let j=0;j<9;j++){
     const p=this.next[at.i];
     if(!p||p===at||!clear(from,p,1.83))break;
     at=p;
   }
   return at;
 }
 route(from,to){
   this.update(to);
   const out=[{x:from.x,z:from.z}];
   if(clear(from,to,2))return out.concat(to);
   let at=nearest(nodes,from);
   const path=[at];
   for(let i=0;i<100&&at!==this.prev;i++){
     const next=this.next[at.i];
     if(!next||next===at)break;
     path.push(next);at=next;
   }
   path.push(to);
   for(let i=0;i<path.length;){
     const pos=out[out.length-1];
     let j=path.length-1;
     while(j>i&&!clear(pos,path[j],2.8))j--;
     out.push(path[j]);i=j+1;
   }
   return out;
 }
}
export function trafficPath(i){
 const x1=roadX[i%3],x2=roadX[3-(i%3===0?Math.floor(i/3)%2:0)];
 const z1=roadZ[(i+1)%3],z2=roadZ[3-((i%3===0&&i%2)?1:0)];
 let pts=[{x:x1,z:z1},{x:x2,z:z1},{x:x2,z:z2},{x:x1,z:z2}];
 if(i%2)pts.reverse();
 let road=[];
 for(let j=0;j<4;j++){
   const a=pts[j],b=pts[(j+1)%4],d=distance(a,b);
   const dx=(b.x-a.x)/d,dz=(b.z-a.z)/d;
   for(let f=6;f<d-3;f+=9)road.push({x:a.x+f*dx-dz*3.48,z:a.z+f*dz+dx*3.48,a:Math.atan2(dz,dx)})
 }
 return road;
}
export const civilRoutes=Array.from({length:16},(_,i)=>trafficPath(i));
