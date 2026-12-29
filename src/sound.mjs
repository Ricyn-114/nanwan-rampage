import {clamp,randomStream,mix,norm} from './drive.mjs';
import {Cues} from './cues.mjs';

// Sound effects use noise, friction and short mechanical transients.
// The same synthesizer is used for the interactive preview and the offline film.
const rate=24000, buffers=new Map(),tau=Math.PI*2;
function clip(id,seconds,synth){
  if(buffers.has(id))return buffers.get(id);
  const out=new Float32Array(Math.round(seconds*rate)),rand=randomStream(8317+id.length);
  let total=0;
  for(let i=0;i<out.length;i++){
    const s=i/rate,fade=clamp((out.length-1-i)/147)*clamp(i/26);
    out[i]=Math.tanh(synth(s,rand,i))*fade;
    total+=out[i]*out[i];
  }
  buffers.set(id,out);return out;
}
function motor(){
  let a=0,b=0;
  return clip('motor',2,(t,r,i)=>{
    a=.9*a+.1*(r()-.5);b=.46*b+.54*(r()-.5);
    const phase=t*tau*36;
    const spark=(.5+.5*Math.sin(phase*2+.32*Math.sin(phase)))**3;
    return .43*Math.sin(phase)+.32*Math.sin(phase*2)+.23*Math.sin(phase*3)+.18*Math.sin(phase*6)+
      (.65+spark)*(1.6*a+.36*b)+.076*Math.sin(phase*11);
  })
}
function siren(){
  let phase=0;
  return clip('siren',2,(t,r)=>{
    phase+=tau*(662+374*(.5+.5*Math.sin(t*tau)))/rate;
    return .32*Math.sin(phase)+.16*Math.sin(2*phase)+.056*Math.sin(phase*3)
  });
}
function grit(){
 let last=0,f=0;
 return clip('grit',2,(t,r)=>{
   last=last*.88+(r()*2-1)*.12;f=f*.25+.75*(r()-.5);
   return last*1.42+f*(.6+.19*Math.sin(t*77))+.18*Math.sin(849*t*tau+26*Math.sin(t*15))+.07*Math.sin(t*983*tau)
 });
}
function impact(kind){
  let a=0,b=0,phase=0,echo=0;
  const wall=kind==='wall',crash=kind==='smash',heavy=wall||crash,arm=kind==='latch'||kind==='extra'||kind==='reel';
  const len=kind==='horn'?1.54:heavy?1.61:arm?.68:.494;
  const rand=randomStream(34+kind.length);
  const sparks=Array.from({length:wall?41:crash?24:6},(_,i)=>({t:rand()**1.56*(wall?1.2:crash?.84:.26),f:rand()*(wall?2580:3530)+(wall?722:1080),
    amp:(.073+rand()*.122)*(heavy?1:.68),d:rand()*.08+.051}));
  const debris=Array.from({length:wall?32:crash?10:0},(_,i)=>({t:.095+rand()**1.52*(wall?1.14:.88),
    freq:wall?145+rand()*300:93+rand()*541,amp:.16+rand()*.46,d:.014+.021*rand()}));
  return clip(kind,len,(t,r)=>{
    const white=2*r()-1;
    a=a*.919+white*.081;b=.52*b+.48*white;
    let out=0;
    if(kind==='hook'){
      phase+=tau*(720-t*1742)/rate;out=(b*.85+Math.sin(phase)*.29)*Math.max(0,1-4.17*t);
    }else if(kind==='horn'){
      phase+=tau*(119+3.6*clamp(t*12)-3*clamp((t-.74)*5))/rate;
      out=(.56*Math.sin(phase)+.32*Math.sin(phase*2.011)+.24*Math.sin(phase*3)+a*.28)*clamp(t*16)*clamp((1.49-t)*2.2);
    }else if(kind==='caught'||kind==='end'){
      out=(Math.sin(888*t)+a)*.26*Math.exp(-t*13);
    }else if(kind==='reel'){
      phase+=tau*(204+Math.min(1,t/.29)*368)/rate;
      out=.25*(b*.55+Math.sin(phase)*.52+Math.sin(phase*2.05)*.25)*clamp((.54-t)*6);
      for(const j of [0,.047,.086,.123,.155,.184,.21,.233,.252,.268,.283,.299]){
        const s=t-j;if(s>=0&&s<.08)out+=(b*.98+.42*Math.sin(7982*s)+.29*Math.sin(14601*s))*Math.exp(-119*s);
      }
    }else if(kind==='tear'){
      // Rivets, peeling sheet metal and the shorter ring of falling glass.
      phase+=tau*(216+637*Math.exp(-22*t)+Math.sin(192*t)*51)/rate;
      out=(a*4.9+b*1.71+Math.sin(phase)*.72+Math.sin(phase*2.38)*.38)*Math.exp(-14*t);
      for(const j of [.023,.052,.098,.17,.234]){
        const u=t-j;
        if(u>0)out+=(b*.44+Math.sin((6821+j*36103)*u)*.26+Math.sin((12111+j*17491)*u)*.17)*Math.exp(-23*u);
      }
    }else if(kind==='prop'||kind==='scrape'||kind==='bump'){
      const hit=kind==='bump';
      phase+=tau*((hit?76:145)+175*Math.exp(-t*41))/rate;
      out=(.74*Math.sin(phase)+2.35*a+b*.463)*Math.exp(-t*(hit?14:21));
      if(t>.047)out+=.31*(Math.sin(1939*t)+b+.48*Math.sin(4511*t))*Math.exp(-19*(t-.047));
    }else if(arm){
      const j=kind==='extra'?.104:.052;
      out=(b*.69+Math.sin(t*2450)+Math.sin(t*5723)*.52)*Math.exp(-t*44);
      if(t>j)out+=(.805*Math.sin((t-j)*967)+b*.92+a*3.9+.3*Math.sin((t-j)*9530))*Math.exp(-(t-j)*18);
    }else{
      phase+=tau*((wall?52:71)+(wall?94:159)*Math.exp(-t*29))/rate;
      out+=1.41*Math.sin(phase)*Math.exp(-t*(wall?7.6:12));
      out+=5.26*a*Math.exp(-t*(wall?3.81:6.73))+(wall?.82:1.62)*b*Math.exp(-t*17);
      if(crash){
        out+=.49*Math.sin(1347*t+.93*Math.sin(348*t))*Math.exp(-t*7.34);
        if(t>.096){
          const u=t-.096;
          out+=(.38*Math.sin(3080*u)+.55*Math.sin(951*u)+a*3.9+b*.69)*Math.exp(-u*9.8);
          out+=.114*Math.sin(10177*u+.92*Math.sin(179*u))*Math.exp(-u*3.49);
        }
      }
      for(const d of debris){
        const u=t-d.t;if(u<0||u>.127)continue;
        out+=d.amp*(.84*Math.sin(tau*d.freq*u)+a*2.45+b*.646)*Math.exp(-u/d.d);
      }
      for(const s of sparks){
        let u=t-s.t;
        if(u<0||u>s.d*3)continue;
        out+=s.amp*Math.exp(-u/s.d*1.86)*(Math.sin(s.f*u*tau)+b*1.16);
      }
    }
    echo=.993*echo+.007*out;
    return out-echo;
  });
}

function rotor(){
 let f=0;
 return clip('rotor',2,(t,r)=>{
  f=.946*f+.054*(r()-.5);
  return (f*3.6+.18*Math.sin(t*62*tau))*(.16+.84*(.5+.5*Math.sin(t*17*tau))**4);
 })
}
function shortCircuit(){
 let h=0;
 return clip('short-circuit',.75,(t,r)=>{
   const x=r()*2-1,spit=x-h;h=x;
   const contact=.16+.84*(.5+.5*Math.sin(tau*24*t+2.7*Math.sin(tau*12*t)))**5;
   return contact*(.52*spit+.6*Math.sin(tau*132*t+3.4*Math.sin(tau*60*t)));
 });
}
function rain(){
 let rumble=0,drip=0;
 return clip('rain',3.5,(t,r)=>{
   const x=r()*2-1;rumble=rumble*.945+x*.055;
   drip=r()<.0014?1:drip*.975;
   return x*(.23+drip*.65)+rumble*2.43;
 });
}
function effect(key){
 if(!['boost','spring','pop','zap','lift','beep','boom','coin'].includes(key))return impact(key);
 let lo=0,phase=0;
 return clip(key,key==='boom'?1.64:key==='boost'?.92:.51,(t,r)=>{
   const white=r()*2-1;
   lo=lo*.93+white*.07;
   switch(key){
   case 'spring':
     phase+=tau*(230+144*Math.sin(t*52)*Math.exp(-t*5))/rate;
     return Math.exp(-t*6.36)*(Math.sin(phase)*.58+Math.sin(phase*2.4)*.11+lo*.24);
   case 'boost':
     phase+=tau*(53+224*t)/rate;
     return (Math.sin(phase)*.38+5*lo+.28*white)*Math.exp(-t*3.34)+.28*Math.sin(phase*5.24)*Math.exp(-t*4);
   case 'pop':
     phase+=tau*(84+390*Math.exp(-t*22))/rate;
     return (.85*Math.sin(phase)+lo*3.2+white*.08)*Math.exp(-t*15);
   case 'boom':
     phase+=tau*(35+112*Math.exp(-t*15))/rate;
     return (.84*Math.sin(phase)+lo*7+white*.26)*Math.exp(-t*3.66)+(lo*5.13+white*.084)*Math.exp(-Math.abs(t-.25)*7.41);
   case 'zap':return (.55*Math.sin(1238*t+11*Math.sin(273*t))+.23*white+lo*2)*Math.exp(-t*6.8);
   case 'beep':return Math.sin(7036*t)*Math.exp(-t*14)*.51;
   case 'coin':return (.34*Math.sin(14140*t)+.69*Math.sin(10051*t)+lo*.37)*Math.exp(-t*10);
   case 'lift':return (lo*4+white*.24+.31*Math.sin(t*(1411-1801*t)))*Math.sin(t*6.16)**2;
   }
 });
}
// The rig's bearing includes camera lag and the north-up view. Keep pan
// relative to the image so a flashing warning and its sound agree in a skid.
export function panFrom(g,b,bearing){
 if(!b||!Number.isFinite(b.x)||!Number.isFinite(b.z))return 0;
 if(!Number.isFinite(bearing))bearing=g.profile.fixed?-Math.PI/2:g.car.a;
 const dx=b.x-g.car.x,dz=b.z-g.car.z;
 return .78*(dz*Math.cos(bearing)-dx*Math.sin(bearing))/Math.max(4,norm(dx,dz));
}
export function pursuitAudio(g,bearing){
 const c=g.car,h=g.heli;
 let best=Infinity,near=Infinity,source;
 for(const b of g.cops){
   if(!b.active||!b.alive||b.retiring||b===g.tow||b.split)continue;
   const d=norm(b.x-c.x,b.z-c.z);
   near=Math.min(near,d);
   // Give a charging motor priority over a closer patrolling car.
   const priority=d-(b.ramUntil>g.t?34:0);
   if(priority<best){source=b;best=priority}
 }
 let closing=0;
 if(source){
   const dx=source.x-c.x,dz=source.z-c.z;
   closing=((c.vx-source.vx)*dx+(c.vz-source.vz)*dz)/Math.max(4,norm(dx,dz));
 }
 const urgent=!!source&&source.ramUntil>g.t;
 return {near,urgent,siren:panFrom(g,source,bearing),rotor:h.active?panFrom(g,h,bearing):0,
   speed:1+clamp(closing*.003,-.082,.10)+(urgent?.068:0),
   blades:h.mark?.claw?(h.mark.phase==='drag'?.91:1.13):1};
}
export function volume(g,spatial=pursuitAudio(g)){
 if(g.mission.state==='sail'){
   const k=clamp(1-g.mission.sail/1.25);
   return [.65+.42*k,.063+.11*k,.043*k,0,0];
 }
 const speed=Math.abs(g.car.speed),s=clamp(speed/26);
 const {near,urgent}=spatial;
 return [.82+s*1.82-(speed>12?.23:0)+(g.rush>0?.29:0),.2+.064*s,clamp((36-near)/29)*.119+(urgent?.058:0),
   g.slip?.152:g.car.y>.2?0:.009+s*.028,g.heli.active&&!g.skyhook?.split?(g.heli.mark?.34:.208):0];
}
const events={clawAim:['beep',.47],clawCast:['reel',.65],clawGrip:['latch',.72],clawEnd:['hook',.51],discharge:['spring',.54],skyCast:['reel',.71],skyHit:['boom',.93],sweep:['hook',.53],piston:['lift',.62],slam:['boom',.7],vanAlert:['beep',.45],vanBurst:['boost',.71],copCharge:['boost',.43],extend:['spring',.48],
 supply:['extra',.49],gridlock:['beep',.54],gridhit:['zap',.78],gridcop:['pop',.34],gridbreak:['spring',.63],payday:['coin',.57],gate:['wall',.78],jump:['lift',.41],boost:['boost',.48],cannon:['boom',.69],launch:['smash',.672],hurt:['bump',.45],boing:['spring',.25],land:['bump',.375],
 wall:['wall',.41],arc:['zap',.45],spotlight:['beep',.206],lock:['beep',.26],escape:['coin',.21],blast:['boom',.74],bump:['bump',.24],
 wanted:['latch',.36],dent:['smash',.71],cable:['reel',.55],release:['hook',.55]};
export function eventSound(e,g){
 let pair=events[e.kind]||({rocket:['boost',.94],plant:['latch',.73],coil:['zap',.82],fling:['spring',.86],pulse:['zap',.7],repair:['coin',.35],armour:['smash',.65],board:['reel',.6],barricade:['wall',.7],tick:['beep',.27],hookMiss:['hook',.18],guide:['latch',.23]})[e.kind];
 if(e.kind==='wreck')pair=['tear',e.who==='heli'?.57:.446];
 if(e.kind==='clatter')pair=e.tyre?['bump',.183]:e.heavy?['prop',.36]:['latch',.243];
 if(e.kind==='fold')pair=e.crushed?['wall',.37]:['latch',.17];
 if(e.kind==='collapse')pair=['boom',.9];
 if(e.kind==='hammerHit')pair=['wall',.64];
 if(e.kind==='break'){
   pair=({box:['wall',.33],cart:['smash',.413],pole:['smash',.343],melon:['pop',.6],bottle:['smash',.323],barrel:['prop',.16],
    tree:['wall',.32],stand:['wall',.39],cone:['pop',.155],board:['latch',.261]})[e.type]||['prop',.256];
 }
 if(!pair)return;
 const d=norm(g.car.x-e.x,g.car.z-e.z);
 if(['spotlight','gridlock','gridhit','gridbreak','clawAim','clawCast'].includes(e.kind))return [pair[0],pair[1],e.kind==='gridlock'?1.43:1];
 if(!Number.isFinite(d)||d>42)return;
 const rateShift=(Math.sin(e.t*19)*.085+1);
 return [pair[0],pair[1]*clamp((43-d)/34),rateShift];
}
export const stems=()=>[motor(),siren(),grit(),rotor()];
export {effect,rate};
export function scoreLevel(g,volume){
 if(g.done)return 0;
 const rate=g.mission.state==='sail' ? .18 : (g.heli.mark||g.tank.activeShot) ? .43 : g.mission.loot ? .87 : .74;
 return volume*rate;
}
export class Mixer{
 constructor(){this.playing=new Set;this.enabled=false;this.buffers=new Map();this.last=new Map();this.cues=new Cues()}
 init(enabled,music=0){
   try{
    this.musicLevel=clamp(music/100);
    if((enabled||music)&&!this.ctx){
      const ctx=this.ctx=new AudioContext();
      this.bus=ctx.createGain();this.bus.gain.value=0;
      this.menu=ctx.createGain();this.menu.gain.value=.42;
      this.score=ctx.createGain();this.score.gain.value=0;
      const comp=ctx.createDynamicsCompressor();
      comp.threshold.value=-10;comp.ratio.value=4;
      this.menu.connect(comp);this.bus.connect(comp);this.score.connect(comp);comp.connect(ctx.destination);
      this.cues.prepare(ctx,comp);
      this.stems=stems().map((data,i)=>this.make(data,0,true,false,1,i===1||i===3?0:null));
      this.currentFX=this.make(shortCircuit(),0,true);this.rain=this.make(rain(),0,true);
    }
    this.enabled=!!(enabled&&this.stems);
    if(!this.enabled)this.halt();
    if(!this.ctx||!enabled&&!music)return;
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
    if(music&&!this.pendingScore){
      const src=document.getElementById('soundtrack').dataset.src;
      this.pendingScore=fetch(src).then(r=>r.arrayBuffer()).then(data=>this.ctx.decodeAudioData(data))
       .then(buffer=>{this.track=buffer}).catch(()=>{this.pendingScore=null});
    }
   }catch{this.enabled=false}
 }
 mixScore(g){
   if(!this.ctx||!this.track||!this.musicLevel||g.done)return;
   const now=this.ctx.currentTime;
   if(!this.song){
     const node=this.song=this.ctx.createBufferSource();
     node.buffer=this.track;node.loop=true;
     node.loopEnd=Math.min(64,this.track.duration);
     const start=(this.offset||0)%node.loopEnd;
     this.origin=now-start;node.connect(this.score);node.start(now,start);
   }
   const target=this.cues.song?0:scoreLevel(g,this.musicLevel);
   if(this.mix!==target){
     this.score.gain.setTargetAtTime(target,now,g.mission.state==='sail'?.55:target<this.mix?.045:.18);this.mix=target;
   }
 }
 make(data,vol,loop=false,menu=false,speed=1,pan=null){
   const a=this.ctx;
   if(!this.buffers.has(data)){
     const buf=a.createBuffer(1,data.length,rate);buf.copyToChannel(data,0);this.buffers.set(data,buf)
   }
   const n=a.createBufferSource(),gain=a.createGain();
   n.buffer=this.buffers.get(data);n.loop=loop;n.playbackRate.value=speed;
   const output=menu?this.menu:this.bus;
   gain.gain.value=vol;n.connect(gain);
   const spatial=pan!==null&&a.createStereoPanner?a.createStereoPanner():null;
   if(spatial){
     spatial.pan.value=pan;gain.connect(spatial).connect(output);
   }else gain.connect(output);
   n.start();
   if(!loop){this.playing.add(n);n.onended=()=>this.playing.delete(n)}
   return {n,gain,spatial};
 }
 halt(keepEnding=false){
   if(!this.ctx)return;
   this.cues.halt(keepEnding);
   if(this.song){
      const now=this.ctx.currentTime;
      this.score.gain.setTargetAtTime(0,now,.012);this.mix=0;
      this.offset=now-this.origin;this.song.stop(now+.06);this.song=null;
   }
   this.bus.gain.setTargetAtTime(0,this.ctx.currentTime,.012);
   for(const n of this.playing)n.stop();this.playing.clear();
 }
 click(key='latch'){if(this.enabled)this.make(effect(key),.56,false,true)}
 play(e,g,bearing=this.bearing){
   if(!this.enabled)return;
   if((e.kind==='fright'||e.kind==='boing')&&!g.profile.quietCrowd)this.cues.crowd(e,g);
   const sound=eventSound(e,g);
   if(!sound)return;
   const [key,gain,speed]=sound,now=this.ctx.currentTime;
   if((this.last.get(key)??-1)>now-.072||this.playing.size>24)return;
   const source=e.kind==='clawAim'||e.kind==='clawCast'||e.kind==='gridlock'?g.heli:e;
   const pan=panFrom(g,source,bearing);
   this.last.set(key,now);this.make(effect(key),gain,false,false,speed,Math.abs(pan)>.08?pan:null);
 }
 update(g,bearing){
   if(this.ctx)this.cues.update(g,this.musicLevel,g.profile.cueMode);
   this.mixScore(g);
   if(!this.enabled)return;
   this.bearing=bearing;
   const now=this.ctx.currentTime,spatial=pursuitAudio(g,bearing),levels=volume(g,spatial);
   const [,siren,,rotor]=this.stems;
   siren.spatial?.pan.setTargetAtTime(spatial.siren,now,spatial.urgent?.046:.15);
   rotor.spatial?.pan.setTargetAtTime(spatial.rotor,now,.103);
   siren.n.playbackRate.setTargetAtTime(spatial.speed,now,.079);
   rotor.n.playbackRate.setTargetAtTime(spatial.blades,now,.12);
   const live=g.shock>0&&g.mission.state!=='sail'&&!g.done;
   this.currentFX.gain.gain.setTargetAtTime(live?.32:0,now,.02);
   this.rain.gain.gain.setTargetAtTime(g.stage===3?.071:0,now,.09);
   if(live){levels[0]=.66;levels[1]=.093}
   this.bus.gain.setTargetAtTime(.82,now,.04);
   this.stems[0].n.playbackRate.setTargetAtTime(levels[0],now,.067);
   this.stems.forEach(({gain},i)=>gain.gain.setTargetAtTime(levels[i+1],now,.064));
 }
}
