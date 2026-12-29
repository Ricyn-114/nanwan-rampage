import {T} from './kit.mjs';
import {clamp,ease,randomStream} from './drive.mjs';
export const fallTime=1.36;
const slabGeometry=new T.BoxGeometry();
const slabMaterial=new T.MeshLambertMaterial({flatShading:true});

// A shop mesh normally has only an outside face. Build a concrete backing
// behind broad cut faces so roofs and walls have thickness as they tumble.
function collectSurface(cell,v,a,b,c,axis){
 const s=(axis+1)%3,t=(axis+2)%3;
 const cross=(v[b+s]-v[a+s])*(v[c+t]-v[a+t])-(v[b+t]-v[a+t])*(v[c+s]-v[a+s]);
 if(Math.abs(cross)<.13)return;
 const plane=v[a+axis],key=Math.round(plane*100)*3+axis;
 cell.planes??=new Map();
 let p=cell.planes.get(key);
 if(!p){
   p={axis,s,t,plane,dir:Math.sign(cross),l:Infinity,r:-Infinity,b:Infinity,h:-Infinity,area:0};
   cell.planes.set(key,p);
 }
 p.area+=Math.abs(cross)*.5;
 p.l=Math.min(p.l,v[a+s],v[b+s],v[c+s]);p.r=Math.max(p.r,v[a+s],v[b+s],v[c+s]);
 p.b=Math.min(p.b,v[a+t],v[b+t],v[c+t]);p.h=Math.max(p.h,v[a+t],v[b+t],v[c+t]);
}
function backing(cells){
 const slabs=[];
 for(const cell of cells.values()){
   if(!cell.planes)continue;
   for(const p of cell.planes.values()){
     const width=p.r-p.l,height=p.h-p.b;
     if(p.area<2||p.area<width*height*.67||width<.64||height<.64)continue;
     const d=.26;
     const size=new T.Vector3(),offset=new T.Vector3();
     size.setComponent(p.axis,d).setComponent(p.s,width-.073).setComponent(p.t,height-.073);
     offset.setComponent(p.axis,p.plane-p.dir*(d*.5+.021))
       .setComponent(p.s,(p.l+p.r)*.5).setComponent(p.t,(p.b+p.h)*.5);
     offset.sub(cell);
     slabs.push({cell,size,offset});
   }
   delete cell.planes;
 }
 return slabs;
}

// Compose a temporary copy of a building's actual façades. Panels on one
// floor share a pivot, including their lettering, window frames and awnings.
// The source LOD and its atlas are never modified or disposed.
function prepare(src,block,cells,limit){
 // Copy straight into the split buffers. Cloning an entire high-detail
 // city mesh first creates a large, short-lived allocation on every hit.
 const attr=src.geometry.attributes;
 const capacity=limit>5?960:2600;
 const channels=Object.entries(attr).map(([key,a])=>{
   const array=new Float32Array(a.array.length+capacity*a.itemSize);
   array.set(a.array);
   if(key==='position'||key==='normal'){
     const points=new T.BufferAttribute(array,a.itemSize);
     points.count=a.count;
     if(key==='position')points.applyMatrix4(src.matrixWorld);
     else points.applyNormalMatrix(new T.Matrix3().getNormalMatrix(src.matrixWorld));
   }
   return {key,n:a.itemSize,src:array};
 });
 const verts=channels.find(d=>d.key==='position').src;
 const groups=new Map();
 let count=0;
 const edge=(a,b)=>(verts[a]-verts[b])**2+(verts[a+1]-verts[b+1])**2+(verts[a+2]-verts[b+2])**2;
 function emit(a,b,c){
   const x=(verts[a]+verts[b]+verts[c])/3,z=(verts[a+2]+verts[b+2]+verts[c+2])/3,y=(verts[a+1]+verts[b+1]+verts[c+1])/3;
   const u=Math.floor((x-block.x)/limit),v=Math.floor((z-block.z)/limit),w=Math.floor(y/3.6);
   const id=u+v*256+w*65536;
   if(!cells.has(id))cells.set(id,{x:block.x+(u+.5)*limit,z:block.z+(v+.5)*limit,y:(w+.5)*3.6});
   if(limit<5)for(let k=0;k<3;k++){
     if(Math.abs(verts[a+k]-verts[b+k])<.001&&Math.abs(verts[a+k]-verts[c+k])<.001){
       collectSurface(cells.get(id),verts,a,b,c,k);break;
     }
   }
   let indices=groups.get(id);
   if(!indices)groups.set(id,indices=[]);
   indices.push(a/3,b/3,c/3);count+=3;
 }
 // Cut broad triangles exactly at the floors and wall bays. Two faces
 // of one shop window now fall as a rectangular panel, not as unrelated
 // diagonal shards. Interpolate the atlas coordinates at each cut as well.
 const n=attr.position.array.length,cut=limit*limit;
 let divided=0;
 function crossing(a,b,u){
   const m=n+3*divided++;
   for(const d of channels){
     const i=a/3*d.n,j=b/3*d.n,k=m/3*d.n;
     for(let t=0;t<d.n;t++)d.src[k+t]=d.src[i+t]+(d.src[j+t]-d.src[i+t])*u;
   }
   return m;
 }
 const offset=[block.x,0,block.z],step=[limit,3.6,limit];
 function panel(indices,axis){
   const first=indices[0];
   for(let k=axis;k<3;k++){
     let min=Infinity,max=-Infinity;
     for(const i of indices){
       const x=verts[i+k];
       if(x<min)min=x;if(x>max)max=x;
     }
     const line=offset[k]+step[k]*(Math.floor((min+.003-offset[k])/step[k])+1);
     if(line>=max-.003)continue;
     if(divided+2>capacity)return;
     let a=indices.at(-1),da=verts[a+k]-line;
     const left=[],right=[];
     for(const b of indices){
       const db=verts[b+k]-line;
       if(da*db<0){
         const v=crossing(a,b,da/(da-db));
         left.push(v);right.push(v);
       }
       if(db<=0)left.push(b);
       if(db>=0)right.push(b);
       a=b;da=db;
     }
     if(left.length>=3)panel(left,k+1);
     if(right.length>=3)panel(right,k);
     return;
   }
   for(let j=2;j<indices.length;j++)emit(first,indices[j-1],indices[j]);
 }
 for(let i=0;i<n;i+=9){
   const a=i,b=i+3,c=i+6;
   const ab=edge(a,b),bc=edge(b,c),ca=edge(c,a),longest=Math.max(ab,bc,ca);
   if(longest<cut)emit(a,b,c);
   else if(Math.min(ab,bc,ca)<.033){
     if(longest<cut*3)emit(a,b,c);
   }else panel([a,b,c],0);
 }
 const result=new T.BufferGeometry(),ranges=[];
 for(const d of channels){
   const data=new Float32Array(count*d.n);
   let start=0;
   for(const [id,index] of groups){
     if(d.key==='position')ranges.push({cell:cells.get(id),start,end:start+index.length*3});
     for(let i=0;i<index.length;i++){
       const from=index[i]*d.n;
       for(let k=0;k<d.n;k++)data[start++]=d.src[from+k];
     }
   }
   const a=new T.BufferAttribute(data,d.n);
   if(d.key==='position'||d.key==='normal')a.setUsage(T.DynamicDrawUsage);
   result.setAttribute(d.key,a);
 }
 const mesh=new T.Mesh(result,src.material);
 mesh.frustumCulled=false;
 const {position,normal}=result.attributes;
 return {mesh,position,normal,ranges,base:position.array.slice(),normals:normal.array.slice()};
}

const euler=new T.Euler(),matrix=new T.Matrix4(),scale=new T.Vector3(),offset=new T.Vector3();
export class Fracture{
 constructor(parent,b,p,low){
   this.surfaces=[];this.cells=new Map();
   const node=b.obj.isLOD?b.obj.levels[0].object:b.obj;
   const limit=low?5.4:3.65;
   node.updateWorldMatrix(true,true);
   node.traverse(child=>{
     if(!child.isMesh||child.material.transparent||child.geometry.index)return;
     const part=prepare(child,b,this.cells,limit);
     this.surfaces.push(part);parent.add(part.mesh);
   });
   const r=randomStream(199+p.id*37);
   for(const cell of this.cells.values()){
     const x=cell.x-p.from.x,z=cell.z-p.from.z;
     const lateral=z*p.dx-x*p.dz;
     const sign=Math.sign(lateral)||1;
     const force=clamp(1-Math.abs(lateral)/7.5)*clamp((8.6-cell.y)/5.2);
     const energy=p.strong?1.35:1;
     const spread=(.5+4.25*force+r()*1.36)*sign*energy;
     const ahead=(.43+2.06*force+r()*1.43)*energy;
     cell.dx=p.dx*ahead-p.dz*spread;cell.dz=p.dz*ahead+p.dx*spread;
     cell.lift=1+4.3*force*energy+r()*2.17;
     // The sheared lower bays kick out sideways first. Once unsupported,
     // the upper storeys slump into the hole rather than flying straight up.
     const top=clamp((cell.y-2)/Math.max(6,b.h-2));
     cell.pitch=(r()-.5)*3.3+p.dz*top*.9;
     cell.roll=(r()-.5)*3.2-p.dx*top*.9;
     cell.spin=(r()-.5)*2.4;
     cell.delay=.16*top+.095*clamp(Math.hypot(x,z)/15)-force*.07;
     cell.g=61+r()*12;
     cell.floor=.29+r()*.31;
     const impact=Math.sqrt(cell.lift**2+2*cell.g*Math.max(0,cell.y-cell.floor));
     cell.land=(cell.lift+impact)/cell.g;cell.rebound=impact*.16;
     cell.mat=new T.Matrix3();
   }
   this.slabs=backing(this.cells);
   if(this.slabs.length){
     this.shell=new T.InstancedMesh(slabGeometry,slabMaterial,this.slabs.length);
     this.shell.frustumCulled=false;
     this.shell.instanceMatrix.setUsage(T.DynamicDrawUsage);
     for(let i=0;i<this.slabs.length;i++){
       this.shell.setColorAt(i,new T.Color([0x8e7562,0xb49b83,0x977b67,0x676059][i%4]));
     }
     parent.add(this.shell);
   }
 }
 draw(t,car,cam){
   const eye=cam?.position;
   const dx=eye?eye.x-car.x:0,dy=eye?eye.y-car.y-1:0,dz=eye?eye.z-car.z:0;
   const lenSq=dx*dx+dy*dy+dz*dz;
   for(const c of this.cells.values()){
     const sec=Math.max(0,t-c.delay),blast=1-Math.exp(-sec*6.6);
     const landed=Math.max(0,sec-c.land);
     const s=1-.53*ease((sec-c.land+.12)/.3);
     c.scale=s*(1-ease((t-fallTime+.32)/.32));
     c.tx=c.x+c.dx*blast;c.tz=c.z+c.dz*blast;
     c.ty=landed?c.floor+Math.max(0,c.rebound*landed-.5*c.g*landed*landed):
       c.y+c.lift*sec-.5*c.g*sec*sec;
     // When the truck crosses a tall block, the roof is between it and
     // the camera for several frames. Ease those pieces out of the sight
     // line without cutting away the entire building or touching physics.
     if(lenSq){
       const x=c.tx-car.x,y=c.ty-car.y-1,z=c.tz-car.z;
       const u=clamp((dx*x+dy*y+dz*z)/lenSq);
       const gap=Math.hypot(x-u*dx,y-u*dy,z-u*dz);
       c.scale*=ease((gap-2.7-u*3)/3.5);
     }
     const turn=Math.min(sec,c.land)+Math.min(.08,landed*.41);
     euler.set(turn*c.pitch,turn*c.spin,turn*c.roll);
     c.mat.setFromMatrix4(matrix.makeRotationFromEuler(euler));
   }
   if(this.shell){
     for(let i=0;i<this.slabs.length;i++){
       const slab=this.slabs[i],c=slab.cell;
       offset.copy(slab.offset).applyMatrix3(c.mat).multiplyScalar(c.scale);
       scale.copy(slab.size).multiplyScalar(c.scale);
       matrix.setFromMatrix3(c.mat).scale(scale).setPosition(c.tx+offset.x,c.ty+offset.y,c.tz+offset.z);
       this.shell.setMatrixAt(i,matrix);
     }
     this.shell.instanceMatrix.needsUpdate=true;
   }
   for(const {ranges,position,normal,base,normals} of this.surfaces){
     const p=position.array,n=normal.array;
     for(const {cell:c,start,end} of ranges){
       const a=c.mat.elements,s=c.scale;
       for(let i=start;i<end;i+=3){
         const x=base[i]-c.x,y=base[i+1]-c.y,z=base[i+2]-c.z;
         p[i]=c.tx+s*(x*a[0]+y*a[3]+z*a[6]);
         p[i+1]=c.ty+s*(x*a[1]+y*a[4]+z*a[7]);
         p[i+2]=c.tz+s*(x*a[2]+y*a[5]+z*a[8]);
         const u=normals[i],v=normals[i+1],w=normals[i+2];
         n[i]=u*a[0]+v*a[3]+w*a[6];n[i+1]=u*a[1]+v*a[4]+w*a[7];n[i+2]=u*a[2]+v*a[5]+w*a[8];
       }
     }
     position.needsUpdate=normal.needsUpdate=true;
   }
 }
 dispose(){
   if(this.shell){this.shell.removeFromParent();this.shell.dispose()}
   for(const {mesh} of this.surfaces){mesh.removeFromParent();mesh.geometry.dispose()}
 }
}
