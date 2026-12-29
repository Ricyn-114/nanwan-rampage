import {Model,T,PI,tint,shadow} from './kit.mjs';
import {clamp} from './drive.mjs';
import {supplyCount} from './supplies.mjs';
import {clear,X,Z} from './paths.mjs';

const paint={shield:0x2a80bc,rush:0xd85c20,magnet:0x16836c};
const iron=0x344146,rubber=0x252b2a,tin=0xa6aba1,ivory=0xfff4d2,amber=0xf8b32a;

// Stencils are part of the enamel panels. No texture uploads or billboards.
function stencil(m,type){
 const fill=(...points)=>m.face(points.map(([x,y])=>[x,y,0]),ivory,true);
 if(type==='shield'){
   fill([0,.5],[.45,.36],[.4,-.12],[.28,-.31],[0,-.51],[-.28,-.31],[-.4,-.12],[-.45,.36]);
   m.face([[0,.34,.006],[.29,.24,.006],[.25,-.12,.006],[0,-.34,.006]],paint[type],true);
 }else if(type==='rush'){
   for(const x of [-.52,-.04])for(const s of [-1,1]){
     fill([x,s*.412],[x+.29,s*.412],[x+.584,0],[x+.296,0]);
   }
 }else{
   for(const s of [-1,1]){
     fill([s*.45,.184],[s*.194,.184],[s*.194,-.04],[s*.45,-.04]);
     fill([s*.45,.26],[s*.194,.26],[s*.194,.49],[s*.45,.49]);
   }
   const arc=(i,r)=>[Math.cos(PI*i/8)*r,-.04-Math.sin(PI*i/8)*r];
   for(let i=0;i<8;i++)fill(arc(i,.45),arc(i,.194),arc(i+1,.194),arc(i+1,.45));
 }
}

function crate(type,lid){
 const m=new Model(),color=paint[type];
 if(lid){
   m.box(0,0,0,1.845,.154,1.845,iron);
   m.box(0,.087,0,1.747,.066,1.747,color);
   m.at(0,.125,0,[-PI/2,0,0],()=>stencil(m,type));
   for(const s of [-1,1]){
     m.box(s*.739,.137,0,.088,.042,1.674,tint(color,.63));
     for(const t of [-1,1])m.box(.732*s,.123,.751*t,.184,.097,.185,tin);
   }
 }else{
   // The frame is centred on its centre of mass so the crate can tumble.
   m.box(0,-.562,0,1.865,.115,1.865,iron);
   for(const x of [-.73,0,.73])m.box(x,-.677,0,.26,.126,1.795,rubber);
   m.box(0,.064,0,1.668,1.147,1.668,color);
   m.box(0,.644,0,1.497,.012,1.497,rubber);
   for(let i=-1;i<=1;i++)m.box(i*.457,.657,0,.393,.021,1.32,iron);
   const grime=tint(color,.45);
   for(let j=0;j<4;j++){
     m.at(0,0,0,j*PI/2,()=>{
       m.box(.797,.038,.797,.167,1.224,.167,iron);
       m.box(.797,.042,.89,.124,.879,.037,tin);
       m.box(0,-.43,.85,1.443,.145,.049,rubber);
       for(let i=0;i<6;i++){
         const x=-.713+i*.232;
         m.face([[x,-.5,.878],[x+.119,-.5,.878],[x+.207,-.36,.878],[x+.088,-.36,.878]],amber);
       }
       // Drips below the latch and chips at the fork slots.
       m.face([[-.57,.5,.839],[-.634,.055,.839],[-.65,.52,.839]],grime,true);
       m.face([[.346,-.343,.84],[.66,-.237,.84],[.543,-.342,.84]],grime,true);
       m.box(-.597,.525,.85,.153,.198,.09,iron);
       m.box(-.597,.505,.906,.104,.055,.034,tin);
       m.at(0,.135,.844,0,()=>stencil(m,type));
     });
   }
 }
 return m.pack().children[0];
}

const pose=new T.Object3D();
function place(mesh,x,y,z,yaw,roll,scale){
 pose.position.set(x,y,z);
 pose.rotation.set(roll,yaw,0,'YXZ');
 pose.scale.setScalar(scale);
 pose.updateMatrix();
 mesh.setMatrixAt(mesh.count++,pose.matrix);
}

// Loose lids in narrow alleys slide up against the storefronts.
function debris(p,dx,dz){
 const q={x:clamp(p.x+dx,1-X,X-1),z:clamp(p.z+dz,1-Z,Z-1)};
 if(!clear(p,q,1)){
   let low=0,high=1;
   for(let i=0;i<6;i++){
     const t=(low+high)/2;
     if(clear(p,{x:p.x+dx*t,z:p.z+dz*t},1))low=t;
     else high=t;
   }
   q.x=p.x+dx*low;q.z=p.z+dz*low;
 }
 return q;
}

export class SupplyView{
 constructor(scene){
   const foot=shadow(1,1,.79);
   this.shadows=new T.InstancedMesh(foot.geometry,foot.material,supplyCount);
   this.shadows.renderOrder=1;
   this.shadows.frustumCulled=false;
   this.shadows.count=0;
   scene.add(this.shadows);
   this.batches={};
   for(const type in paint){
     this.batches[type]=[false,true].map(lid=>{
       const source=crate(type,lid);
       const mesh=new T.InstancedMesh(source.geometry,source.material,supplyCount);
       mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
       mesh.castShadow=mesh.receiveShadow=true;
       mesh.frustumCulled=false;
       mesh.count=0;
       scene.add(mesh);return mesh;
     });
   }
   this.meshes=[this.shadows,...Object.values(this.batches).flat()];
 }
 draw(g,state){
   for(const mesh of this.meshes)mesh.count=0;
   const range=state.low?39:62;
   for(const p of g.supplies.items){
     if((g.car.x-p.x)**2+(g.car.z-p.z)**2>range*range)continue;
     const [body,lid]=this.batches[p.type];
     if(!p.spent){
       place(body,p.x,.742,p.z,p.a,0,1);
       place(lid,p.x,1.45,p.z,p.a,0,1);
       place(this.shadows,p.x,.036,p.z,p.a,-PI/2,3.9);
       continue;
     }
     const t=g.t-p.at;
     if(t>=1.25)continue;
     // Knock the casing outwards, with a separate, higher arc for the lid.
     const speed=Math.hypot(p.vx,p.vz)||1;
     const scale=clamp((1.25-t)*3.6),travel=(1-Math.exp(-t*2.8))*.21;
     const side=p.side*travel*13/speed;
     const {x,z}=debris(p,p.vx*travel-p.vz*side,p.vz*travel+p.vx*side);
     const fly=debris(p,p.vx*travel-p.vz*side*1.5,p.vz*travel+p.vx*side*1.5);
     const hop=Math.max(0,4.7*t-9.05*t*t,1.5*(t-.52)-9.05*(t-.52)**2);
     const roll=p.side*PI*.5*clamp(t/.52);
     place(body,x,(.742+.138*Math.abs(Math.sin(roll)))*scale+hop,z,p.a+t*1.67,roll,scale);
     place(this.shadows,x,.036,z,p.a,-PI/2,3.9*scale);
     const h=Math.max(.14*scale,1.45+6.55*t-9.05*t*t);
     place(lid,fly.x,h,fly.z,p.a-t*4,PI*2*clamp(t/.88),scale);
   }
   for(const mesh of this.meshes){
     mesh.visible=mesh.count>0;
     if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
   }
 }
}
