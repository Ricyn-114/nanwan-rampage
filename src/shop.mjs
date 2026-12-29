import {T,Model,PI,sign,v,tex,words,canvas,shadow} from './kit.mjs';
import {clamp,randomStream,mix} from './drive.mjs';
import {Attachments} from './mods-view.mjs';
import {makeHero} from '../garage/fleet.js';
const cement='#767668',matte='#1e312f',rubber='#202122',rail='#324841',green='#197269',yellow='#edb028',brick='#a43c2b',white='#f2e3c3',silver='#a3aca0';
function garage(scene){
 const m=new Model(),r=randomStream(1969);
 const b=(...a)=>m.box(...a),cy=(...a)=>m.cylinder(...a),p=(...a)=>m.pipe(...a);
 // Two-tone workshop wall, corrugated doors and inspection windows.
 const wall=(left,right)=>{
   const x=(left+right)*.5,w=right-left;
   b(x,4,-7.26,w,9,.48,matte);
   for(let j=0;j<14;j++)for(let i=0;i<Math.round(w/.87);i++){
     const k=r(),o=j%2===0?.41:0;
     const col=j<5?['#275c55','#2d635b','#325d53','#28594f']:['#aaab94','#c1bba4','#c1b89c','#b1ab98'];
     b(left+.42+i*.87+o,j*.398+.19,-6.986,.862,.388,.131,col[Math.floor(4*k)]);
   }
   b(x,2.212,-6.922,w,.21,.13,yellow);
 };
 wall(-16,15);
 b(0,6.56,-7,32,2.95,.2,'#43463f');
 for(let x=-14;x<16;x+=4.84){
   b(x,3.65,-6.743,.22,8,.38,rail);
   b(x,.91,-6.57,.245,1.92,.221,matte);
   for(let j=0;j<4;j++)b(x,j*.42+.26,-6.457,.245,.18,.026,yellow);
 }
 m.decal(-1.96,4.27,-6.585,5.39,1.48,sign('順達車行','#b73d25','#fff1ba','南 灣　 汽 車 修 理　 •　 24H',{ratio:3.91}),0);
 for(let x of [-8,-2.01,4.17]){
   b(x,5.44,-6.2,3.7,.23,.33,matte);
   m.glow(x,5.373,-6.023,3.48,.106,.087,'#fffbe4');
   m.glow(x,5.321,-6.19,3.48,.04,.198,'#f2ffd6');
   p([x-1.27,5.43,-6.18],[x-1.27,5.81,-6.95],.052,rail);
   p([x+1.27,5.43,-6.18],[x+1.27,5.81,-6.95],.052,rail);
 }
 // A pegboard with spanners and an uneven line of oil tins.
 b(-2.27,2.16,-6.52,4.23,2,.118,rail);
 for(let x=-4.17;x<-.27;x+=.17)for(let y=1.82;y<3.16;y+=.21)b(x,y,-6.45,.049,.03,.03,'#131f1e');
 for(let i=0;i<7;i++){
   const x=-3.956+i*.251,l=1.01-i*.077;
   b(x,2.976-l/2,-6.37,.057,l,.032,silver);
   cy(x,2.97,-6.357,.101,.061,silver,6,[PI/2,0,0]);
   cy(x,2.97,-6.31,.063,.069,matte,6,[PI/2,0,0]);
 }
 for(let i=0;i<7;i++)b(-1.927+i*.21,2.406,-6.33,.114,.69-r()*.2,.12,i%2?yellow:brick);
 b(-2.21,1.377,-6.164,4.61,.192,1.12,'#966e47');
 for(let i=0;i<8;i++){
   const x=-2.365+i*.291;
   b(x,1.682,-6.16,.235,.51,.25,[yellow,white,brick][i%3]);b(x,1.705,-6.029,.217,.206,.018,green);
   b(x+.043,1.97,-6.155,.083,.059,.137,matte);
 }
 for(let x of [-3.376,-1.18]){
   b(x,.603,-6.17,1.83,1.45,.91,brick);
   for(let i=0;i<4;i++){
     b(x,.164+i*.276,-5.691,1.72,.248,.072,'#c4492b');b(x,.23+i*.276,-5.646,1.26,.049,.036,'#eed8b9');
   }
 }
 function stack(x,z,n){
   for(let i=0;i<n;i++){
     cy(x,i*.353+.176,z,.633,.335,rubber,20);cy(x,i*.353+.341,z,.57,.033,'#2f302e',20);
     cy(x,i*.353+.365,z,.318,.02,'#111714',14);
   }
 }
 for(let x of [1.53,2.98,4.51])stack(x,-6,2+Math.round(r()*4));
 for(let z of [-4.71,-3.22,-1.7,.3])stack(-7,z,2+Math.round(r()*4));
 for(let x of [-6.74,-5.6]){
   cy(x,.59,-5.966,.485,1.22,green,15);
   for(let y of [.106,.91,1.2])cy(x,y,-5.966,.494,.06,rail,15);
   cy(x,.533,-5.966,.49,.294,white,15);
 }
 m.at(-8.1,0,0,PI/2,()=>{
   b(0,3,0,22,7,.434,'#446363');
   for(let x=-6.7;x<8;x+=.227)b(x,2.94,.208,.104,6,.058,'#355351');
   for(let x of [-3.14,2.18]){
     b(x,3.95,.26,4.81,2.66,.2,matte);
     for(let j=0;j<2;j++)for(let i=0;i<6;i++)m.glow(x-1.95+i*.78,3.35+j*1.26,.382,.716,1.19,.07,i===2?'#dfdfbe':'#e3eee1');
   }
   for(let x of [-5.83,-.61,4.97])b(x,2.98,.47,.31,6,.44,rail);
   m.decal(1.23,1.682,.443,3.1,1.16,sign('補胎換油','#133931','#ffd77b','',{ratio:3}),0);
 });
 // Rotary service platform and painted hazard stripes.
 cy(0,-.24,0,4.34,.46,'#292f2c',56);
 cy(0,-.068,0,4.179,.118,'#37413e',56);
 for(let i=0;i<60;i++)m.at(0,0,0,i*PI/30,()=>{
   b(0,-.018,4.135,.43,.038,.29,i%2?yellow:rubber);
   if(i%3===1)cy(0,.001,3.86,.059,.024,'#8d9688',7);
 });
 for(let i=-10;i<=10;i++){
   const x=i*.36;b(x,-.036,0,.348,.049,Math.sqrt(14.6-x*x)*2,i%2?'#4b5149':'#535650');
 }
 const g=canvas(1024,1024);
 g.fillStyle='#696f64';g.fillRect(0,0,1024,1024);
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
   g.fillStyle=['#656d63','#787c70','#717568','#7c7a6d'][Math.floor(r()*4)];
   g.fillRect(i*128,j*128,126,126)
 }
 g.fillStyle='#ecc453';for(let x of [270,751])g.fillRect(x,0,6,1024);
 for(let i=0;i<18000;i++){
   g.fillStyle=r()>.51?'#31261729':'#ffe4cb1f';g.fillRect(r()*1024,r()*1024,r()*7+.5,r()*6+.5);
 }
 const floor=new T.Mesh(new T.PlaneGeometry(22,22),new T.MeshLambertMaterial({map:tex(g.canvas)}));
 floor.position.y=-.26;floor.rotation.x=-PI/2;floor.receiveShadow=true;
 scene.add(floor,m.pack());
}
import {PowerMount} from './power-view.mjs';
export class Workshop{
 constructor(){
   const scene=this.scene=new T.Scene();scene.background=new T.Color('#192826');
   this.camera=new T.PerspectiveCamera(36,1,.1,70);this.hero=makeHero();this.mods=new Attachments(this.hero);
   this.power=new PowerMount(this.hero);
   const sun=new T.DirectionalLight(0xffebc5,2.68);sun.position.set(-4.6,11,6.87);
   sun.castShadow=true;
   Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:36});
   sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.013;sun.shadow.bias=-.00028;
   const rim=new T.DirectionalLight(0xbde7ff,1.13);rim.position.set(3,4,-6);
   const s=shadow(7.2,4.8,.95);s.position.y=.03;scene.add(s);
   const fill=new T.HemisphereLight(0xfff3cd,0xc2aea2,1.56);
   scene.add(sun,sun.target,rim,fill,this.hero);garage(scene);
   this.angle=.01;this.spin=0;this.hand=false;this.hold=0;this.punch=0;this.flame=0;
 }
 render(renderer,time,dt,profile,picking=false){
    const w=innerWidth,h=innerHeight,ratio=w/h,tall=ratio<=1;
    const x=picking?.5:tall?.5:ratio>2?.263:.277,y=picking?(tall?.422:.395):tall?(ratio>.75?.262:.251):.439;
    const cam=this.camera;
    cam.aspect=ratio;cam.setViewOffset(w,h,w*(.5-x),h*(.5-y),w,h);
    const fov=2*Math.atan((tall?Math.max(13,8.73/ratio,h<640?17.3:0):Math.max(7.67,14.25/ratio))/21.9)*180/PI;
    cam.fov=picking?2*Math.atan(Math.max(8.12,8.25/ratio)/21.9)*180/PI:fov;
    cam.position.set(7.24,picking?4.26:4.94,7.11);cam.lookAt(0,1.18,0);
    cam.updateProjectionMatrix();
    if(!this.hand){this.hold-=dt;this.angle+=this.spin*dt;this.spin*=Math.exp(-dt*4.06);if(!profile.steady&&this.hold<0)this.angle+=dt*.111}
    if(!picking&&this.rotateTo!=null&&!this.hand){
      const gap=this.rotateTo-this.angle,diff=Math.atan2(Math.sin(gap),Math.cos(gap));
      this.angle+=diff*(profile.steady?1:1-Math.exp(-dt*8.6));
      if(Math.abs(diff)<.009)this.rotateTo=null;
    }
    this.hero.rotation.y=this.angle;
    this.punch=Math.max(this.punch-dt*1.52,0);this.flame=Math.max(this.flame-dt*1.36,0);
    this.mods.set(profile,profile.steady?.14:.12+.107*Math.sin(time*2));
    this.power.set(profile,undefined,time);
    this.hero.userData.update({skyhook:profile.special===1,speed:0,steer:0,roll:0,pitch:0,time,damage:0,...profile,tow:true,heavyWinch:!!profile.tow,winchLevel:profile.tow,hauls:0,showroom:true,punch:Math.sin(this.punch*PI),nitro:this.flame});
    renderer.render(this.scene,cam);
 }
}
