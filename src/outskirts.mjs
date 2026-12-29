import {Model,PI,T,sign} from './kit.mjs';
import {randomStream} from './drive.mjs';

// Scenery beyond the driving surface is built once. The two scenes share
// the horizon, not the road mesh or a second copy of the city.
function freighter(seed){
 const m=new Model(),rand=randomStream(seed);
 const red=0xb94326,white=0xe1ddcc,blue=0x1d3240,top=0x506365;
 m.box(0,.7,0,47,4,10.5,blue);
 m.box(0,-.91,0,47,1.7,10.54,red);
 m.box(0,2.74,0,46.8,.22,10.6,top);
 for(const s of [-1,1]){
   m.box(0,2.65,5.29*s,47,.17,.12,white);
   for(let i=0;i<14;i++)m.cylinder(-22+i*3.4,3,5.15*s,.085,.63,0x303337,6);
   m.box(0,3.3,5.15*s,46,.06,.08,0x9c7556);
   for(let i=0;i<2;i++)m.box(22,1.57+i*.31,5.31*s,1.5,.09,.03,white);
   m.decal(-14.1,1.52,s*5.279,7.5,1.5,sign('南 湾 远 洋','#1d3240','#e8d4ab','',{outline:false}),s>0?0:PI);
 }
 for(let i=0;i<3;i++){
   m.box(24+i*1.24,.81+i*.34,0,1.52,3.86-i*.53,9.5-i*2.52,blue);
   m.box(24+i*1.24,2.81+i*.07,0,1.53,.17,9.51-i*2.5,top);
 }
 for(let i=-1;i<=1;i++){
   for(let j=0;j<5;j++){
     const n=Math.round(rand()*1.37)+1;
     for(let l=0;l<n;l++){
       const x=j*6.84-8,z=i*3.1,y=4.19+l*2.68;
       const paint=[0xaf4f35,0x458c8e,0x8c3e26,0xb39243,0xd6cbad,0x334955][Math.floor(rand()*6)];
       m.box(x,y,z,6.56,2.59,2.93,paint,0,.27);
       if(i!==0)for(let p=-3;p<=3;p++)m.box(x+p*.91,y,z+i*1.49,.071,2.38,.1,paint);
     }
   }
 }
 m.box(-17,5.12,0,6.4,4.6,8.76,white);
 m.box(-17,8,0,7.38,1.36,10.7,white);
 m.box(-17,8.3,0,7.6,.76,10.81,0x2a424a);
 m.box(-17,8.82,0,8,.29,11,white);
 m.box(-21.6,6.1,0,2.26,7,4.2,red);
 m.box(-21.6,9.77,0,2.4,.73,4.4,blue);
 m.cylinder(-15,11,0,.14,4.4,white,8);
 m.glow(-15,13.25,0,.3,.32,.3,0xff6133);
 for(const s of [-1,1])m.glow(-17,8.94,s*5.22,.4,.17,.3,0xffd377);
 return m.pack(false,true);
}
function quay(m){
 for(const s of [-1,1]){
   m.box(0,-1.32,s*92.2,214.8,2.61,.64,0x536060);
   for(let i=-17;i<=17;i++){
     const x=i*6;
     m.box(x,.32,s*92,5.93,.65,.58,0x34363c);
     for(let q=-2;q<=2;q+=2)m.box(x+q,.32,s*92,.94,.659,.605,0xe3a237);
     if(!(i%3))m.cylinder(x,.74,s*92,.32,.51,0x44403c,9);
   }
   for(const t of [-1,1]){
     m.box(s*107.23,-1.11,t*48,.65,2.18,89,0x4f5355);
     m.box(s*107,.46,t*48,.36,.93,89,0x645e53);
     for(let i=0;i<15;i++){
       m.box(s*107,.68,t*(5+i*6),.42,.54,2.7,0xf6cc70);
       if(i%3===0)m.glow(s*107,1,t*(5+i*6),.21,.25,.38,0xffb93b);
     }
   }
   m.box(s*142,-.71,0,70,1.32,6.64,0x443d40);
   for(let i=0;i<5;i++)m.box(s*(115+i*13),-2.21,0,2.23,3.18,4.42,0x5a5655);
 }
}
function runway(m){
 for(const s of [-1,1]){
   m.box(142*s,-.93,0,70,1.76,27,0x364456);
   for(let i=0;i<10;i++){
     const x=(111+7*i)*s;
     m.box(x,-.039,0,3.58,.04,.43,0xe0d8b6);
     if(i%3===1)m.box(x,-3.2,0,3.44,5,23,0x273744);
     for(const t of [-1,1]){
       m.box(x,.47,t*13.16,7,1.06,.6,0x556573);
       m.box(x,-.036,t*10.8,7,.054,.24,0xa6b5ba);
       m.glow(x,.08,t*11.79,1,.12,.42,0x50dbff);
       m.glow(x,1.08,t*13.16,.28,.19,.31,0xff6822);
       if(i%3===0){
         m.cylinder(x,4,t*13,.12,8,0x485569,7);
         m.pipe([x,8,13*t],[x,8.8,10.9*t],.14,0x485569);
         m.glow(x,8.7,10.52*t,.61,.12,1.65,0xffe7a0);
       }
     }
   }
 }
}
// A blue-green ridge wraps the runway. Keep a distinct skyline through the
// haze even where the driving fog reaches its far plane.
function hills(port){
 const pos=[],col=[],rand=randomStream(3641);
 for(let layer=0;layer<2;layer++){
   const n=86,range=layer?163:192,points=[];
   const low=new T.Color(port?0xf4ac7c:0x304863);
   const high=new T.Color(port?(layer?0xb87f6c:0xe2a57b):(layer?0x182e45:0x293f5a));
   for(let i=0;i<n;i++){
     const a=2*PI*i/n;
     const h=port?4+3.5*Math.cos(9*a)+rand()*6:13+4.6*Math.cos(7*a)+3*Math.sin(13*a)+rand()*7;
     const r=range+rand()*10;
     points.push([r*Math.cos(a),h+(layer?0:8),r*Math.sin(a)]);
   }
   const push=(p,top)=>{
     pos.push(p[0],top?p[1]:-10,p[2]);
     const color=top?high:low;col.push(color.r,color.g,color.b);
   };
   for(let i=0;i<n;i++){
     const a=points[i],b=points[(i+1)%n];
     push(a,true);push(a,false);push(b,true);
     push(b,true);push(a,false);push(b,false);
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 return new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,vertexColors:true}));
}
export class Outskirts{
 constructor(root,stage){
   const m=new Model(),r=randomStream(602),port=stage===2;
   m.box(0,-2.44,0,510,.24,510,port?0x42797b:0x203446);
   for(let i=0;i<810;i++){
     const x=r()*363-181,z=r()*336-168;
     if(Math.abs(z)<92&&Math.abs(x)<108)continue;
     m.box(x,-2.29,z,1+6*r(),.04,.09+r()*.4,port?(r()<.74?0x74a8a3:0xffc889):0x3a5067);
   }
   root.add(hills(port));
   if(port){
     quay(m);
     this.ships=[freighter(11),freighter(86)];
     this.ships.forEach((boat,i)=>{boat.rotation.y=i?PI:0;root.add(boat)});
     this.draw(0,{});
   }else runway(m);
   root.add(m.pack(false,true));
 }
 draw(t,state){
   this.ships?.forEach((boat,i)=>{
     const s=i?1:-1,a=state.steady?0:t;
     boat.position.set(s*(12*Math.sin(a*.046)+3),-.44+.14*Math.cos(a*.81+i),109*s);
     boat.rotation.x=.012*Math.sin(a*.73+i);
   });
 }
}
