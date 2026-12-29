import {Game} from './game.mjs';
import {clamp,PI,mix,ease,dt} from './drive.mjs';
import {moveRail} from './port-rail.mjs';

// Viewfinder only. The photos are captured from these same three compositions.
// Story photographs animate without a campaign. Wreck yards play an isolated
// drive below, never forwarding events into scoring, input, HUD or the mixer.
export const shots=[null,
 {eye:[-68,9.25,34],aim:[-36,2.15,26.2],fov:32,car:[-40,27,0]},
 {eye:[8,18.5,39],aim:[-3,6.7,-15],fov:42,car:[8,-27,PI]},
 {eye:[33,13,-37],aim:[64,5,-62],fov:39,car:[38,-27,0]},
 {eye:[7,15,57],aim:[0,5,-8],fov:42,car:[0,25,-PI/2]},
 {eye:[-63,13,-96],aim:[-10,6,-125],fov:39,car:[-29,-104,0]},
 {eye:[-121,6.35,109],aim:[-79,4.52,97.7],fov:37,car:[-96,103,0]}
];
export function postcard(p,stage){
 const g=new Game({...p,chapter:stage,demolition:false,visits1:0,visits2:0,visits3:0},43856,stage);
 const {car}=shots[stage];
 Object.assign(g.car,{x:car[0],z:car[1],a:car[2]});
 if(stage===2){
   // Roll the locomotive past the crossing as the photograph comes to life.
   const m=g.mission,shift=20-m.train[0].offset-2.25*Math.abs(m.railSpeed);
   for(const b of m.train)b.offset+=shift;
 }
 g.preview=true;g.t=0;
 return g;
}
const lanes=[null,[-32,12,0],[28,-45,0],[30,-62,0],[0,-30,PI],[-132,-26,0],[-132,-79,0]];
export function demolitionPrint(p,stage){
 const g=new Game({...p,chapter:stage,manhunt:false,demolition:true},43856,stage);
 const [x,z,a]=lanes[stage];
 Object.assign(g.car,{x,z,a,vx:Math.cos(a)*12,vz:Math.sin(a)*12});
 g.spawnAfter=g.tankAfter=Infinity;
 g.traffic=[];
 for(const b of g.cars)if(b!==g.car)b.active=false;
 g.showcase=g.onRoad=true;
 const m=g.mission;
 m.charge=4;m.pick(g);m.recalc(g);
 return g;
}
export function runPrint(g,fx,street){
 const t=g.previewTime;
 // Speed ramp into the first facade and hold on the next chain hit.
 const until=Math.min(.91,.30*clamp(t/.43)+Math.max(0,t-.43)*.239);
 while(!g.done&&g.t+dt<=until){
   g.step({gas:1,boost:g.tick===14});
   for(const e of g.clearEvents()){fx.on(e,g);street.on(e)}
   fx.step(g);
 }
}
export function slamCamera(g,cam){
 const c=g.car,t=g.previewTime;
 const w=innerWidth,h=innerHeight,tall=clamp((1.26-w/h)/.74);
 const pan=ease(t/3.25),a=lanes[g.stage][2],dx=Math.cos(a);
 const side=(6.4-3.5*pan+1.1*Math.sin(.63*t))*(1-.63*tall);
 const back=10.9+2.3*pan+2.6*tall;
 cam.clearViewOffset();cam.aspect=w/h;cam.fov=45+13*tall;
 cam.position.set(c.x-dx*back,6.74+1.63*pan+1.8*tall,c.z+dx*side);
 cam.lookAt(c.x+dx*3.25,1.21,c.z);
 cam.setViewOffset(w,h,0,h*(.191-.027*tall),w,h);
 cam.updateMatrixWorld();
 return Math.atan2(-dx*side,dx*(back+3.25));
}
export function scout(g,time,cam){
 const stage=g.stage,{eye,aim,fov}=shots[stage];
 const width=innerWidth,height=innerHeight;
 // Match the photo's cropped field of view while the live scene dissolves
 // in. Only then dolly back to give a phone more horizontal breathing room.
 const ratio=width/height,pan=ease((time-.31)/1.41),tall=clamp((1.2-ratio)/.7)*pan;
 const crop=Math.min(1,(1280/768)/ratio);
 const startFov=Math.atan(Math.tan(fov*PI/360)*crop)*360/PI;
 const t=Math.max(0,time-.21),u=Math.sin(t*.24),w=Math.sin(t*.16);
 g.t=t+2.25;
 if(stage===2)moveRail(g,g.mission);
 else if(stage===3)Object.assign(g.heli,{active:true,x:57+3*w,y:8.9+.43*Math.sin(1.43*t),z:-52+3.1*u,a:2.72+.4*u});
 else{
   for(const person of g.people)person.a+=.0012*Math.sin(person.i+t);
   g.car.speed=0;
 }
 const x=eye[0]+u*(stage===1?1.6:3.4),z=eye[2]+w*(stage===1?2.5:3.1);
 const tx=aim[0]+(stage===2?4*tall:0),tz=aim[2];
 cam.clearViewOffset();
 cam.aspect=ratio;
 cam.fov=mix(startFov,fov,pan)+10.2*tall;
 const factor=1+tall*(stage===2?.10:.27);
 cam.position.set(mix(tx,x,factor),mix(aim[1],eye[1],factor)+.72*u,mix(tz,z,factor));
 cam.lookAt(tx,aim[1],tz);
 cam.setViewOffset(width,height,0,height*(.067+.02*tall),width,height);
 cam.updateMatrixWorld();
 return Math.atan2(tz-z,tx-x);
}
