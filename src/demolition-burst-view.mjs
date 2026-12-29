import {T,Model,PI,tau} from './kit.mjs';
import {clamp,mix,randomStream} from './drive.mjs';
import {chargeMax,burstTime} from './demolition.mjs';

const cyan=0x65faff,pale=0xe0ffff,amber=0xffc044,red=0xf76926;
const o=new T.Object3D(),ink=new T.Color();
function batch(parent,geometry,capacity,opacity,lit=false){
 const Material=lit?T.MeshLambertMaterial:T.MeshBasicMaterial;
 const m=new T.InstancedMesh(geometry,new Material({
   transparent:true,opacity,depthWrite:false,side:lit?T.FrontSide:T.DoubleSide
 }),capacity);
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;
 m.count=0;parent.add(m);return m;
}
function stamp(mesh,x,y,z,w,h,d,col,rx=0,ry=0,rz=0){
 if(mesh.count>=mesh.instanceMatrix.count)return;
 o.position.set(x,y,z);o.scale.set(w,h,d);
 o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix();
 mesh.setColorAt(mesh.count,ink.set(col));mesh.setMatrixAt(mesh.count++,o.matrix);
}

// The body indicator is still readable in the overhead camera and when
// flashes are disabled. Four physical cells fill along the rear bumper.
function ram(parent){
 const root=new T.Group(),m=new Model();
 parent.add(root);
 m.box(-2.99,.88,0,.38,.21,2.23,'#1b292f');
 for(const side of [-1,1]){
   m.box(-2.76,.77,side*.79,.63,.16,.17,'#40464c');
   m.box(-2.99,.95,side*1.14,.41,.36,.12,'#bf651f');
 }
 const rack=m.pack(false,true);root.add(rack);
 const cells=[];
 for(let i=0;i<chargeMax;i++){
   m.glow(-3.04,.93,(i-1.5)*.52,.38,.24,.4,cyan);
   const bar=m.pack(false,false);rack.add(bar);cells.push(bar);
 }
 for(const side of [-1,1]){
   m.glow(2.94,.49,side*.71,.15,.31,1.51,cyan,-side*.29);
   m.glow(2.94,.69,side*.71,.17,.075,1.51,pale,-side*.29);
   m.glow(2.11,.48,side*1.49,1.41,.13,.14,cyan);
   m.film(2.09,.074,side*1.43,2.72,1.12,cyan,.32,[-PI/2,0,0]);
 }
 const nose=m.pack(false,false);root.add(nose);
 for(const side of [-1,1]){
   for(let i=0;i<3;i++){
     const z=side*(1.27+i*.23),y=.55+i*.14;
     m.glow(2.25-i*.42,y,z,1.56+i*.24,.084,.098,i===0?pale:cyan,side*.23);
     m.film(-.32-i*.61,y,z,6.4,.22,cyan,.38,[0,side*.08,0]);
   }
 }
 const fins=m.pack(false,false);root.add(fins);
 const wings=[];
 for(let i=0;i<2;i++){
   for(const s of [-1,1])m.glow(.58,.12,s*1.07,2.65,.045,.17,i?cyan:pale,-s*.55);
   const w=m.pack(false,false);root.add(w);wings.push(w);
 }
 return (g,state)=>{
   const b=g.car,m=g.mission,active=m.burstLeft>0,ready=m.charge===chargeMax;
   root.visible=!!m.charge||active;
   if(!root.visible)return;
   const v=active?Math.ceil(chargeMax*m.burstLeft/burstTime):m.charge;
   for(let i=0;i<cells.length;i++)cells[i].visible=i<v;
   root.position.set(b.x,b.y,b.z);root.rotation.set(0,-b.a,b.tilt,'YXZ');
   fins.visible=active;nose.visible=ready||active;
   nose.position.x=.51*g.punch;nose.scale.z=active?1.17:1;
   for(let i=0;i<wings.length;i++){
     const w=wings[i],f=state.steady||state.flash===false?.41:(g.t*1.35)%1;
     w.visible=(ready||active)&&b.y<.5;
     w.position.x=2.63+f*.92+i*.86;w.scale.z=(active?.98:.67)+.13*f;
   }
 };
}

// Follow the actual travelled curve, never a rotated straight speed-line.
// The four strips share a dynamic buffer and don't allocate geometry per tick.
function ribbons(parent){
 const capacity=22,geom=new T.BufferGeometry(),indices=[];
 const pos=new T.BufferAttribute(new Float32Array(capacity*8*3),3);
 const colors=new T.BufferAttribute(new Float32Array(capacity*8*4),4);
 pos.setUsage(T.DynamicDrawUsage);
 for(let i=0;i<capacity;i++)for(let line=0;line<4;line++){
   const a=i*8+line*2,k=(1-i/capacity)**2*(line<2?.86:.52);
   colors.setXYZW(a,.05,1,1,k);colors.setXYZW(a+1,.52,.91,1,k*.69);
   if(i)indices.push(a-8,a-7,a,a,a-7,a+1);
 }
 geom.setAttribute('position',pos);geom.setAttribute('color',colors);geom.setIndex(indices);
 const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({
   vertexColors:true,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide
 }));
 mesh.frustumCulled=false;mesh.visible=false;parent.add(mesh);
 const history=Array.from({length:capacity},()=>({}));
 let head=0,size=0,last=-1;
 return g=>{
   if(!g){size=0;head=0;last=-1;mesh.visible=false;return}
   const c=g.car;
   if(g.t>last+.016){
     head=(head+1)%capacity;size=Math.min(capacity,size+1);last=g.t;
   }
   const here=history[head];here.x=c.x;here.y=c.y;here.z=c.z;
   here.dx=Math.cos(c.a);here.dz=Math.sin(c.a);here.t=g.t;
   let i=0;
   for(;i<size;i++){
     const p=history[(head+capacity-i)%capacity],f=1-(g.t-p.t)/.32;
     if(f<=0)break;
     for(let n=0;n<4;n++){
       const s=n%2?-1:1,k=i*8+n*2;
       for(let j=0;j<2;j++){
         const z=s*((n<2?1.16:1.62)+.34*(1-f)+j*f*(n<2?.23:.11)),x=-1.95;
         const y=p.y+(n<2?.54:.24)+.12*f;
         pos.setXYZ(k+j,p.x+p.dx*x-p.dz*z,y,p.z+p.dz*x+p.dx*z);
       }
     }
   }
   mesh.visible=i>=2;geom.setDrawRange(0,Math.max(0,i-1)*24);pos.needsUpdate=true;
 };
}

const rand=randomStream(27141);
const plume=Array.from({length:28},(_,i)=>{
 const a=i*tau/28;
 return {x:Math.cos(a),z:Math.sin(a),size:.77+rand()*.84,speed:.68+rand()*.34,lift:.5+rand()*.82};
});
export class BurstView{
 constructor(parent){
   const root=this.root=new T.Group();parent.add(root);
   this.ram=ram(root);this.trail=ribbons(root);
   this.rings=batch(root,new T.RingGeometry(.965,1,48),18,.77);
   this.dust=batch(root,new T.IcosahedronGeometry(1,0),164,.25,true);
   this.fuses=batch(root,new T.BoxGeometry(),96,.89);
   this.batches=[this.rings,this.dust,this.fuses];
   this.restore();
 }
 restore(){
   this.root.visible=false;
   this.trail(null);
   for(const mesh of this.batches)mesh.count=0;
 }
 shock(g,state,w){
   const age=g.t-w.start,t=clamp(age/w.duration),size=w.radius*t;
   const scale=clamp((w.duration+.28-age)*4),color=w.strong?cyan:amber;
   if(size>.1&&age<w.duration){
     stamp(this.rings,w.x,.16,w.z,size,size,1,color,-PI/2);
     if(!state.steady&&!state.low){
       const r=size*.82;
       stamp(this.rings,w.x,.17,w.z,r,r,1,w.strong?pale:red,-PI/2);
     }
   }
   if(state.steady)return;
   // Dust follows behind the impulse. Leave a hole around the car so it
   // remains visible even during overlapping shock fronts.
   for(let i=0;i<plume.length;i+=state.low?4:1){
     const p=plume[i],d=size*.84*p.speed;
     const x=w.x+d*p.x,z=w.z+d*p.z;
     if((x-g.car.x)**2+(z-g.car.z)**2<19)continue;
     const k=scale*p.size*(.66+t*.82)*(w.small?.72:1);
     stamp(this.dust,x,.37+age*.7*p.lift,z,k*1.42,k*.72,k*1.39,
       i%3?0xe5bc8c:0xb9ada0,0,i*.71);
   }
 }
 settle(g,state,plot){
   const t=g.t-plot.at;
   if(t<.28||t>1.4||plot.hp)return;
   const b=plot.body;
   for(let i=0;i<plume.length;i+=state.low?4:1){
     const p=plume[i],u=(t-.28-p.lift*.13);
     if(u<=0||u>=.94)continue;
     const sweep=.89/Math.max(Math.abs(p.x),Math.abs(p.z));
     const push=u*p.speed*6;
     const x=b.x+(sweep*b.w*.5+push)*p.x,z=b.z+(sweep*b.d*.5+push)*p.z;
     if((x-g.car.x)**2+(z-g.car.z)**2<23)continue;
     const k=p.size*Math.sin(u/.94*PI)*1.75;
     stamp(this.dust,x,.25+u*1.46*p.lift,z,k*1.43,k*.77,k*1.32,
       i%3?0xddc8ac:0xaf9982,0,i*.41);
   }
 }
 fuse(g,state,l){
   const p=g.mission.plots[l.id];
   if(!p.hp)return;
   const {from,to,dx,dz}=l,angle=-Math.atan2(dz,dx);
   const progress=clamp((g.t-l.start)/(l.end-l.start)),tone=l.strong?cyan:amber;
   const pieces=clamp(Math.ceil(l.gap/1.6),3,14);
   for(let i=0;i<pieces;i++){
     const v=i/pieces,hot=v<=progress;
     const x=mix(from.x,to.x,v),z=mix(from.z,to.z,v);
     stamp(this.fuses,x,.17,z,l.gap/pieces*.74,.13,hot?.3:.16,hot?tone:red,0,angle);
   }
   const x=mix(from.x,to.x,progress),z=mix(from.z,to.z,progress);
   if(!state.steady)stamp(this.fuses,x,.42,z,.95,.56,.69,pale,0,angle);
   for(const s of [-1,1]){
     stamp(this.fuses,to.x-.62*dx-dz*s*.72,1.08,to.z-.62*dz+dx*s*.72,
       .23,1.91,.21,tone,0,angle,s*.43);
   }
 }
 draw(g,state){
   if(g.mission.state==='sail'||g.done||g.preview){this.restore();return}
   const m=g.mission;
   this.root.visible=true;
   this.ram(g,state);this.trail(m.burstLeft&&!state.steady?g:null);
   for(const mesh of this.batches)mesh.count=0;
   for(const w of m.waves)this.shock(g,state,w);
   if(!state.steady)for(const p of m.plots)this.settle(g,state,p);
   for(const l of m.links)this.fuse(g,state,l);
   for(const mesh of this.batches){
     mesh.visible=mesh.count>0;
     if(mesh.visible)mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
   }
 }
}
