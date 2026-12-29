import {Model,T,v,PI,tau} from './kit.mjs';
import {clamp,mix} from './drive.mjs';
const amber=0xffb421,orange=0xc84b1d,steel=0x414b54,band=0x1d2a33;
const chainCount=18;
function makeBall(){
 const m=new Model();
 m.rock(0,0,0,1.06,1.06,1.06,steel,0,2);
 m.cylinder(0,0,0,1.097,.42,band,16);
 m.cylinder(0,0,0,1.108,.28,orange,16);
 for(const s of [-1,1]){
   m.cylinder(0,s*.21,0,1.08,.08,amber,16);
   m.cylinder(0,s*.977,0,.44,.23,band,9);
   m.cylinder(0,s*1.123,0,.29,.16,amber,7);
   for(let i=0;i<7;i++)m.at(0,0,0,(i+(s+1)*.25)*tau/7,()=>{
     m.pipe([0,s*.49,.68],[0,s*.87,1.06],.224,0xa5a792,6,.18);
     m.pipe([0,s*.5,.7],[0,s*.65,.86],.254,band,6,.83);
   });
 }
 for(let i=0;i<8;i++)m.at(0,0,0,i*PI/4,()=>{
   m.glow(0,0,1.103,.27,.186,.052,amber);
 });
 return m.pack(false,false);
}
const axis=v(1,0,0),dir=v(),start=v(),end=v(),pin=new T.Object3D();
export class WreckingBall{
 constructor(parent){
   const root=this.root=new T.Group();
   this.ball=makeBall();
   this.links=new T.InstancedMesh(new T.TorusGeometry(.121,.049,5,10),
      new T.MeshLambertMaterial({color:0xdcc492}),chainCount);
   this.links.frustumCulled=false;
   this.links.instanceMatrix.setUsage(T.DynamicDrawUsage);
   this.shadow=new T.Mesh(new T.CircleGeometry(1.08,16),
     new T.MeshBasicMaterial({color:0x1d1721,transparent:true,opacity:.59,depthWrite:false}));
   this.shadow.rotation.x=-PI/2;
   root.add(this.ball,this.links,this.shadow);
   root.visible=false;parent.add(root);
 }
 draw(g){
   const c=g.car,b=g.power.ball;
   this.root.visible=!!b&&!g.done&&!g.clinched;
   if(!this.root.visible)return;
   const scale=clamp((b.flying?.79-b.elapsed:b.elapsed)*7.5,.12,1);
   this.ball.position.set(b.x,b.y,b.z);this.ball.scale.setScalar(scale);
   this.ball.rotation.set(b.roll*.64,-b.a,b.roll,'YXZ');
   this.shadow.position.set(b.x,.091,b.z);this.shadow.scale.setScalar(scale);
   this.shadow.material.opacity=clamp(.78-b.y*.13,.15,.61);
   this.links.visible=!b.flying;if(b.flying)return;
   start.set(c.x-.77*Math.cos(c.a),c.y+2.41,c.z-.77*Math.sin(c.a));
   end.set(b.x,b.y,b.z);
   const len=start.distanceTo(end);
   dir.subVectors(end,start).normalize();
   const count=this.links.count=clamp(Math.ceil((len-.85)/.31),0,chainCount);
   for(let i=0;i<count;i++){
     const a=(i+.5)/count;
     pin.position.copy(start).addScaledVector(dir,a*(len-.83));
     const slack=.29*Math.sin(a*PI);
     pin.position.y+=slack;
     pin.quaternion.setFromUnitVectors(axis,dir);
     pin.rotateX((i%2)*PI/2+.47);
     pin.scale.set(mix(1.06,1.84,clamp(len/6.5)),1,1);pin.updateMatrix();
     this.links.setMatrixAt(i,pin.matrix);
   }
   this.links.instanceMatrix.needsUpdate=true;
 }
}
