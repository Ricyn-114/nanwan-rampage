import {clamp,distance} from '../src/drive.mjs';
import {eventSound,stems,effect,volume,rate,scoreLevel,panFrom,pursuitAudio} from '../src/sound.mjs';
import {pilot as route} from './drive.mjs';
import {stage,action,pace,carFor,shots} from './reel.mjs';
window.pilot=route;
const w=window.nw,canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{alpha:false});
const a=document.getElementById('world'),b=document.getElementById('hud');
const score=[],space=[];
let fps=30,t=0,meta=[],events=[],levels=[],frame=0,log=[],driver,reel=false;
const demos=[['sweep','KeyR'],['piston','KeyE'],['skyhook','KeyQ'],['train','Space']];
const last={};
function start({framerate=30,parts=false,plan=1,showcase=false}={}){
 w.freeze();fps=framerate;reel=showcase;
 driver=route(plan);
 w.profile.muted=true;
 if(parts)Object.assign(w.profile,{engine:2,ram:2,tow:1,armor:1,paint:1});
 w.home();
 canvas.width=innerWidth;canvas.height=innerHeight;
 if(!reel){w.play();listen()}
}
function capture(e,g){
 const sound=eventSound(e,g);
 if(!sound)return;
 const [key,vol,speed]=sound;
 if(last[key]>t-.072)return;
 const point=['clawAim','clawCast','gridlock'].includes(e.kind)?g.heli:e;
 last[key]=t;events.push([t,key,vol,speed,panFrom(g,point,w.scene.rig.viewAngle)]);
}
function listen(){
 const g=w.g, clear=g.clearEvents;
 g.clearEvents=function(){
   const ee=clear.call(g);
   for(let e of ee){
     if(!['break','score','boing','bump','land'].includes(e.kind)){
       log.push([frame, +t.toFixed(2), +e.t.toFixed(2),e.kind,e.title??e.type??e.stars??e.who??'',~~e.x,~~e.z]);
     }
     capture(e,g)
   }
   return ee;
 }
}
function stats(){
 const g=w.g,s=w.stats,c=g.car,h=g.heli,k=g.tank,cam=w.scene.rig.cam;
 function device(p,y){
   if(!p.active)return null;
   const n=cam.position.clone().set(p.x,p.y+y,p.z).project(cam);
   return [Math.round(n.x*100),Math.round(n.y*100),Math.round(distance(p,c)),Math.round(p.y),n.z>1?'back':'front'];
 }
 return {frame,time:+t.toFixed(2),x:~~s.x,z:~~s.z,ang:+s.angle.toFixed(2),km:Math.round(c.speed*3.6),height:+c.y.toFixed(2),earned:s.earned,hp:~~s.hp,combo:g.streak,stars:s.heat,first:g.prize,visible:w.scene.blocks.filter(w=>!w.obj.visible).length,th:w.scene.rig.rise.toFixed(2),calls:s.calls,tris:s.triangles,h:device(h,0),k:device(k,1.2),done:s.done};
}
function next(render=true,save=true){
 const d=1/fps;
 if(reel){
   const offset=frame%(3*fps),i=Math.floor(frame/(3*fps));
   const [key,code]=demos[i];
   if(offset===0){
     if(i!==0)document.getElementById('returnShop').click();
     else {document.getElementById('shop').click();document.getElementById('rigs').click()}
     document.getElementById('trial-'+key).click();listen()
   }
   if(offset===Math.floor(fps*.55)){
     window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
     window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));
   }
   w.advance(d);
   if(offset===3*fps-1)log.push([frame,t,w.g.t,'trial',key,w.g.copsHit]);
 }else w.advance(d,driver);
 score.push(scoreLevel(w.g,w.profile.music/100));
 levels.push(w.g.done?[.7,0,0,0,0]:volume(w.g));
 if(render)w.draw(d);
 else{
    w.scene.rig.pose(w.g,d,w.profile,w.scene.blocks);
    w.hud.draw(w.g,w.scene.rig,w.state,d);
 }
 if(w.g.done&&w.state.mode==='play'){w.finish();events.push([t,w.g.done==='escaped'?'coin':'prop',.42,1])}
 frame++;t=frame/fps;
 if(frame%Math.max(1,Math.round(fps/6))===0)meta.push(stats());
 if(!save)return;
 ctx.drawImage(a,0,0,innerWidth,innerHeight);
 ctx.drawImage(b,0,0,innerWidth,innerHeight);
 return canvas.toDataURL("image/jpeg",.949).split(",")[1];
}
function pcm(channel=0){
 const N=Math.round(levels.length/fps*rate),out=new Float32Array(N),samples=stems(),phase=[0,0,0,0],tune=[.81,0,0,0,0];
 const speeds=[0,1,1,1],gains=[1,1,1,1];
 // The same one-pole gain and pan ramps as live playback, sampled against
 // simulation time so a slow screenshot cannot stretch a skid or impact.
 let lastFrame=-1,sirenMix=1,rotorMix=1,sirenRate=1,rotorRate=1;
 for(let i=0;i<N;i++){
   const step=Math.floor(i*fps/rate),target=levels[step];
   if(channel){
     if(step!==lastFrame){
       const s=space[step];lastFrame=step;
       sirenMix=Math.sqrt((1+channel*s.siren)*.5);
       rotorMix=Math.sqrt((1+channel*s.rotor)*.5);
       sirenRate=s.speed;rotorRate=s.blades;
     }
     gains[1]+=(sirenMix-gains[1])*.00054;gains[3]+=(rotorMix-gains[3])*.00041;
     speeds[1]+=(sirenRate-speeds[1])*.00053;speeds[3]+=(rotorRate-speeds[3])*.00036;
   }
   for(let j=0;j<5;j++)tune[j]+=(target[j]-tune[j])*.00064;
   for(let j=0;j<4;j++){
     const a=samples[j],p=Math.floor(phase[j]),r=phase[j]-p;
     out[i]+=(a[p]*(1-r)+a[(p+1)%a.length]*r)*tune[j+1]*gains[j];
     phase[j]=(phase[j]+(j===0?tune[0]:speeds[j]))%a.length;
   }
 }
 for(let [start,key,vol,speed,pan=0] of events){
   if(channel&&Math.abs(pan)>.08)vol*=Math.sqrt((1+channel*pan)*.5);
   const clip=effect(key),offset=Math.floor(start*rate);
   for(let i=offset;i<N;i++){
     const pt=(i-offset)*speed;
     if(pt>=clip.length-1)break;
     const p=Math.floor(pt),r=pt-p;
     out[i]+=(clip[p]*(1-r)+clip[p+1]*r)*vol;
   }
 }
 const track=new Int16Array(N);
 for(let i=0;i<N;i++)track[i]=Math.round(Math.tanh(out[i]*.68)*29000*clamp(i/240)*clamp((N-i)/3200));
 const bytes=new Uint8Array(track.buffer);
 let s='';
 for(let i=0;i<bytes.length;i+=11000)s+=String.fromCharCode(...bytes.subarray(i,i+11000));
 return btoa(s);
}
function take(name){
 w.freeze();Object.assign(w.profile,carFor(name));w.home();
 // The wreck solver reports loose wheel and panel contacts directly.
 w.audio.play=(e,g)=>{if(e.kind==='clatter')capture(e,g)};
 if(name!=='home'){
   w.play();stage(w.g,name);listen();
   Object.assign(w.scene.rig,{open:1,bearing:w.g.car.a,viewAngle:w.g.car.a,trainBack:w.g.mission.cart?1:0});
 }
 for(const a of document.getAnimations())if(a.effect.getTiming().iterations<100)a.finish();
 w.draw(.01);
}
function record(name){
 const play=name!=='home',d=1/fps;
 if(play)w.advance(d*pace(w.g,name),g=>action(g,name));
 const p=pursuitAudio(w.g,w.scene.rig.viewAngle);
 space.push(p);levels.push(play?volume(w.g,p):[.81,.061,0,0,0]);
 w.draw(d);frame++;t=frame/fps;
}
window.film={start,stats,next,log,meta,pcm,score,take,record,shots};
