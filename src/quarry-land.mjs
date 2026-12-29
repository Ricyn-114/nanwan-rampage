import {T,PI,Model,tex,canvas,sign} from './kit.mjs';
import {randomStream} from './drive.mjs';

const steel='#354148',rust='#ad4c30',paint='#ed8c25',sand='#f6d297',black='#232734',white='#fff2d1';
const stone=['#813e36','#a85537','#bf693c','#d9844c','#a6543a','#e79652'];
const both=[-1,1];

function ground(){
 const g=canvas(3080,2540),rand=randomStream(317);
 g.scale(10,10);g.translate(154,127);
 const rect=(x,z,w,h,c)=>{g.fillStyle=c;g.fillRect(x,z,w,h)};
 rect(-154,-127,308,254,'#b8774e');
 for(let i=0;i<3500;i++){
   const x=rand()*308-154,z=rand()*254-127;
   rect(x,z,rand()*17,rand()*3,rand()>.5?'#763f3016':'#f9ba791c');
 }
 function lane(x,z,len,width,axis,centre){
   g.save();g.translate(x,z);g.rotate(axis);
   rect(-len/2,-width/2,len,width,centre?'#66544a':'#94684e');
   for(const s of both){
     rect(-len/2,s*(width/2-.43),len,.15,centre?'#ffd483':'#d49254');
     for(let x=-len/2+2;x<len/2;x+=8)rect(x,s*.21,4,.17,'#e7b46f');
     for(let j=0;j<65;j++){
       const x=rand()*len-len/2,d=(rand()*.34+.08)*width*s;
       rect(x,d,rand()*22,.18+rand()*.43,rand()>.43?'#331b1526':'#fabe7c23');
     }
   }
   g.restore();
 }
 for(const x of [-138,-96,-54,54,96,138])lane(x,0,238,15,PI/2);
 for(const z of [-108,-54,0,54,108])lane(0,z,291,15,0);
 lane(0,0,254,18,PI/2,true);
 function tracks(w,n,s){
   g.save();g.lineJoin='round';
   for(let i=0;i<34;i++){
     const d=(i%2?2:-2)+rand()*1.46-.73;
     g.strokeStyle=i%3?'#321b130b':'#fed78a0a';
     g.lineWidth=.15+rand()*.41;
     g.beginPath();g.roundRect(-w-d,n-d,2*(w+d),s-n+d*2,10+d);g.stroke();
   }
   g.restore();
 }
 tracks(54,-108,-54);tracks(96,0,108);
 for(const s of both){
   for(const t of both){
     g.save();g.translate(138*s,78*t);
     g.strokeStyle='#efd08a';g.lineWidth=.18;
     g.beginPath();g.arc(0,0,6.9,0,2*PI);g.stroke();g.restore();
     for(const x of [32,75,114]){
       for(let i=-3;i<=3;i++)rect(x*s+i*1.2,101*t-.9,.6,1.8,'#f4c76a');
     }
   }
   for(let z=-94;z<=95;z+=20){
     rect(s*7.1-.5,z-2,1,4,'#3b3631');
     for(let k=0;k<3;k++)rect(s*7.1-.5,z-1.8+k*1.35,1,.63,'#e9a137');
   }
 }
 for(let i=0;i<76000;i++)rect(rand()*308-154,rand()*254-127,.1+rand()*.47,.08+rand()*.14,
   rand()>.5?'#39221c3c':'#ffe19e3d');
 const map=tex(g.canvas);
 const o=new T.Mesh(new T.PlaneGeometry(308,254),new T.MeshLambertMaterial({
   map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.2
 }));
 o.receiveShadow=true;o.rotation.x=-PI/2;return o;
}

// Separate rock benches leave an actual open cut above each service road.
// Their first riser is low enough for the chase camera to see over it.
function canyon(){
 const m=new Model(),rand=randomStream(431);
 function headframe(x,y,z){
   m.at(x,y,z,0,()=>{
     for(const s of both){
       for(const t of both){
         m.pipe([s*6,-2,t*4.5],[s*2,18,t*3],.48,steel,5);
         for(let i=0;i<3;i++){
           m.pipe([s*(5.6-i*1.2),6*i,t*4],[-s*(4.4-i*1.2),6*i+6,t*3],.2,steel,4);
         }
       }
       m.box(0,17.8,s*3.6,13,.65,.72,rust);
     }
     m.box(0,20.7,0,10.5,4.9,7,sand);
     m.box(0,21,0,10.65,1.6,7.25,steel);
     m.box(0,23.65,0,11.6,1.2,8.3,rust);
     m.cylinder(0,14.8,0,2.9,8,steel,12,[PI/2,0,0]);
     m.cylinder(0,14.8,0,1.9,8.24,paint,12,[PI/2,0,0]);
     for(const s of both)m.wire([0,16,s*3.8],[49,3,s*3.8],2,.12,black);
   });
 }
 function cliff(length,cut){
   for(let i=-length;i<length;i+=9){
     if(cut&&Math.abs(i+4.5)<13)continue;
     m.box(i+4.5,.75,0,8.99,1.5,.58,steel);
     for(let j=0;j<6;j++)m.box(i+.75+1.5*j,1.27,0,1.5,.35,.67,j%2?sand:black);
   }
   for(let j=0;j<5;j++){
     for(let i=-length-60;i<length+60;i+=13){
       if(cut&&Math.abs(i+6.5)<14)continue;
       const ridge=Math.sin(i*.049+j*.14)+.42*Math.cos(i*.092);
       const h=4+j*(5.4+ridge*1.4)+rand()*(1+j*.91),x=i+6.5,z=-10-j*8;
       m.box(x,h/2-.6,z,13.4,h+1,14,stone[j]);
       for(const k of [0,1]){
         const rx=x+k*6.5-3.3,b=h+rand()*2;
         const rock=stone[(j+k)%5];
         const tilt=rand()*.3-.15;
         m.box(rx,b*.5-.4,z+6,6.83,b+1,3.8,rock,tilt);
         m.box(rx,b*.67,z+6,7,.72,4.07,stone[(j+2)%5],tilt);
         if(rand()<.43)m.rock(rx,b*.43,z+7,4.2,b*.68,2.62,rock,tilt,1);
       }
       if(j===4||rand()<.15)m.rock(x,h,z,8,3+rand()*8,7,stone[(j+3)%5],rand(),1);
     }
   }
   for(const s of both){
     // Switchback haul ramp and the guardrail posts following its slope.
     m.at(s*74,9,-9,[0,0,.089*s],()=>{
       m.box(0,0,0,116,2.1,8.4,stone[3]);
       m.box(0,1.08,0,116,.54,8.52,steel);
       for(let i=-9;i<=9;i++){
         m.box(6*i,1.91,4,.33,1.29,.34,paint);
         m.box(6*i,2.19,4,6,.21,.22,sand);
         m.box(6*i,-3.3,0,5.94,6.33,7.45,stone[1+(i+9)%3]);
       }
     });
   }
   headframe(-36,26,-39);
   headframe(102,19,-31);
 }
 for(const s of both){
   m.at(0,0,s*127,s>0?PI:0,()=>cliff(162,s>0));
   m.at(s*154,0,0,-PI*s/2,()=>cliff(135,false));
 }
 m.box(0,-.16,152,26,.3,50,'#64534b');
 m.box(0,5,167,21,11,1,'#252833');
 for(let j=0;j<9;j++)m.box(0,.02,129+4*j,.18,.04,2.3,sand);
 for(const s of both){
   m.box(s*10.8,5,148,4.6,10,42,rust);
   m.glow(s*7.9,1.8,149,.18,.25,42,'#ffaf33');
   m.box(s*8.6,6,128,1.17,12,3.6,steel);
 }
 for(let j=0;j<7;j++){
   m.box(0,10.5,128+6*j,22,1.5,6,steel);
   for(const s of both){
     m.box(s*8.2,5,128+j*6,.74,10,.82,black);
     m.glow(s*7.76,5,128+j*6,.18,7,.27,'#a5ffcd');
   }
 }
 m.box(0,11,127,22,3,2,black);
 m.decal(0,11,125.95,13,2.35,sign('南运口   04',steel,white,'',{ratio:6}),PI);
 // The far rim lies past the street fog distance in the postcard camera.
 // Keep a little contrast in the rock strata even beyond that distance.
 const rim=m.pack(false,true);
 for(const part of rim.children){
   if(!part.material.isMeshLambertMaterial||part.material.map)continue;
   part.material=part.material.clone();
   part.material.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
       T.ShaderChunk.fog_fragment.replace('fogColor, fogFactor','fogColor, fogFactor * 0.67'));
   };
 }
 return rim;
}

function outcrop(m,w,d,h,r){
 for(let j=0;j<4;j++){
   const part=h*.25;
   m.box(0,(j+.48)*part,0,w-j*1.26,part*1.05,d-j*1.3,stone[j+1]);
   m.box(0,(j+.73)*part,0,w-j*1.26+.11,.26,d-j*1.3+.12,stone[j]);
 }
 for(const s of both)for(let j=0;j<6;j++){
   const a=1+r()*1.2;
   m.rock((w*.5-1.8)*s,1.4,(j-2.5)*d*.157,a,1+r()*3,2.5,stone[j],r(),1);
   m.rock((r()-.5)*(w-5),h-.5,(r()-.5)*(d-6),2,2.3,2.9,stone[j],r());
 }
}
function house(m,b){
 const {kind,w,d,h,label}=b,shade=kind==='control'?sand:'#547678';
 m.box(0,h/2,0,w,h,d,shade,0,.21);
 m.box(0,h,0,w+.4,.41,d+.46,steel);
 m.box(0,1,0,w+.06,2,d+.06,rust);
 for(const s of both){
   for(let i=-4;i<=4;i++){
     m.box(i*w*.118,h*.37,s*d*.5,.19,h*.74,.36,steel);
     m.box(s*w*.5,h*.5,i*d*.117,.35,h,.22,steel);
     m.box(s*(w*.5+.06),h*.74,(i+.43)*d*.104,.1,1.4,d*.09,black);
   }
   m.box(0,2,s*(d*.5+.18),8.2,4,.31,black);
   for(let j=0;j<7;j++)m.box(0,.36+j*.53,s*(d*.5+.35),7.81,.44,.16,steel);
   m.glow(0,4.28,s*(d*.5+.28),3,.16,.23,'#ffdd88');
   m.decal(0,h-1.38,s*(d*.5+.11),10.4,2,sign(label,steel,white),s>0?0:PI);
   m.box(s*w*.21,h+.63,0,5,1.1,4,steel);
   m.cylinder(s*w*.21,h+1.31,0,1.67,.46,sand);
 }
}
function plant(m,b,r){
 const {w,d,h,kind}=b;
 if(kind==='benchRock')return outcrop(m,w,d,h,r);
 if(kind==='warehouse'||kind==='control')return house(m,b);
 if(kind==='tower'){
   for(const s of both)for(const t of both){
     m.box(3.7*s,6,3.7*t,.58,12,.58,steel);
     m.glow(3.72*s,1.25,3.72*t,.59,.87,.59,paint);
     for(let j=0;j<2;j++){
       m.pipe([3.7*s,j*6,3.7*t],[-3.7*s,(j+1)*6,3.7*t],.19,paint,5);
       m.pipe([3.7*s,j*6,3.7*t],[3.7*s,(j+1)*6,-3.7*t],.19,rust,5);
     }
   }
   m.cylinder(0,8,0,1.7,6,steel,8,2.4);
   m.box(0,11.6,0,9,.8,9,black);
 }else if(kind==='stack'){
   for(const s of both)for(const t of both){
     const z=t*d*.24,y=s*1.25+2.55;
     m.box(0,y,z,w,2.49,4.63,s===t?rust:'#27626a');
     for(let j=-8;j<=8;j++)m.box(j*1.16,y,z,.12,2.46,4.82,steel);
     m.box(0,y-1.16,z,w,.17,4.83,black);
   }
 }else{
   const ore=kind==='silo';
   m.cylinder(0,h*.46,0,6.65,h*.92,ore?rust:'#698b87',16);
   m.cylinder(0,h*.96,0,6.77,h*.08,steel,16,ore?.34:.95);
   for(const u of [.12,.53,.84])m.cylinder(0,h*u,0,6.78,.53,u===.53?sand:steel,16);
   for(const s of both){
     m.pipe([6.87,0,s*.61],[6.87,h,s*.61],.091,steel);
     m.decal(0,h*.68,s*6.72,5.2,1.7,sign(ore?'原矿  04':'重油  02',black,sand,'',{ratio:3.2}),s<0?PI:0);
   }
   for(let i=0;i<h;i+=.47)m.box(6.87,i,0,.13,.09,1.3,sand);
   for(let i=0;i<12;i++)m.at(0,0,0,i*PI/6,()=>{
     m.box(0,h+.42,5.85,.15,1.52,.15,paint);
     m.box(0,h+1,5.85,3.14,.13,.14,paint);
   });
 }
}

function belt(){
 const m=new Model();
 m.box(0,12.37,0,38,.69,4.8,steel);
 m.box(0,12.79,0,38,.22,3.5,black);
 for(const s of both){
   m.box(0,13.87,s*2.24,38,.21,.24,paint);
   for(let j=-9;j<=9;j++){
     m.box(j*2,13.07,s*2.24,.17,1.72,.17,paint,[0,0,j%2?.74:-.74]);
     m.box(j*2,12.19,s*2.43,1.18,.41,.14,j%2?black:sand);
   }
 }
 m.decal(0,12.84,2.57,11,2.25,sign('赤 峡 金 矿',rust,white));
 return m.pack();
}
export function landscape(root,map){
 const r=randomStream(212);
 root.add(ground(),canyon());
 const blocks=map.solids.map(b=>{
   const m=new Model();plant(m,b,r);
   const obj=m.pack();obj.position.set(b.x,0,b.z);root.add(obj);
   return {...b,obj};
 });
 const bridges=both.map(s=>{
   const obj=belt();root.add(obj);obj.position.z=s*15;
   obj.rotation.y=s<0?PI:0;
   const ore=[];
   for(let i=0;i<9;i++){
     const m=new Model();
     for(let j=0;j<4;j++)m.rock((r()-.5)*2,13.06,(r()-.5)*1.4,.9,.7+r()*.7,.85,j===0?paint:steel,r(),1);
     const rock=m.pack();ore.push(rock);obj.add(rock);
   }
   const supports=blocks.map((b,i)=>b.kind==='tower'&&b.z===s*15?i:-1).filter(i=>i>=0);
   return {obj,supports,ore};
 });
 return {blocks,bridges};
}
