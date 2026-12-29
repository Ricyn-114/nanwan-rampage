import {clamp} from './drive.mjs';

// Only the two player-supplied clips use this channel. It stays separate from
// the looping score, so an ending can finish over the receipt without looping.
const voices=[[0,1.13],[1.845,.58],[3.5,.9]];
export const cueOptions=['低血量或选 B','仅低血量','仅选 B','关闭'];
export class Cues{
 constructor(){
   this.stock={};this.custom={};this.decoding={};this.voiceIndex=0;
   this.pendingEnd=null;this.nextVoice=0;
 }
 prepare(ctx,out){
   this.ctx=ctx;this.out=out;
   for(const key of ['critical','failed','crowd']){
     const src=document.getElementById(key+'Audio')?.dataset.src;
     if(!src)continue;
     this.decoding[key]=fetch(src).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
      .then(buffer=>this.stock[key]=buffer).catch(()=>null);
   }
 }
 async replace(key,file){
   if(!file){delete this.custom[key];return}
   if(!this.ctx||file.size>24*1024*1024)throw new Error('clip');
   const buffer=await this.ctx.decodeAudioData(await file.arrayBuffer());
   if(!buffer.duration)throw new Error('clip');
   this.custom[key]=buffer;
 }
 get(key){return this.custom[key]||this.stock[key]}
 play(key,level,offset=0,max=25,delay=0,pan=0,loop=false){
   const a=this.ctx,buf=this.get(key);
   if(!a||!buf||level<=0)return;
   const now=a.currentTime+delay,period=Math.min(buf.duration,25);
   if(loop){
     offset%=period;
     if(period-offset<=.012)offset=0;
   }
   const len=Math.min(max,period-offset);
   if(len<=.012&&!loop)return;
   const n=a.createBufferSource(),gain=a.createGain();
   n.buffer=buf;
   n.connect(gain);
   if(pan&&a.createStereoPanner){
     const p=a.createStereoPanner();p.pan.value=pan;gain.connect(p).connect(this.out);
   }else gain.connect(this.out);
   const ramp=key==='critical'?.105:.009,fade=key==='crowd'?.074:key==='critical'?.36:.042;
   gain.gain.setValueAtTime(0,now);
   gain.gain.linearRampToValueAtTime(level,now+Math.min(ramp,len*.24));
   if(loop){
     n.loop=true;n.loopStart=0;n.loopEnd=period;
     n.start(now,offset);
   }else{
     gain.gain.setValueAtTime(level,now+Math.max(len*.5,len-fade));
     gain.gain.linearRampToValueAtTime(0,now+len);
     n.start(now,offset,len);
   }
   return {n,gain,now,offset,len,key};
 }
 fade(which,len=.08){
   const current=this[which];if(!current)return;
   const now=this.ctx.currentTime,vol=current.gain.gain;
   vol.cancelScheduledValues(now);
   vol.setValueAtTime(vol.value,now);vol.linearRampToValueAtTime(0,now+len);
   current.n.stop(now+len+.004);this[which]=null;
 }
 halt(keepEnding=false){
   if(this.song)this.offset=(this.song.offset+Math.max(0,this.ctx.currentTime-this.song.now))%this.song.n.loopEnd;
   this.fade('song');this.fade('voice');this.fade('sample');
   if(!keepEnding){this.pendingEnd=null;this.fade('ending')}
 }
 fail(g){
   if(!this.ctx||this.pendingEnd===g||g.trial||g.done==='quit'||g.done==='escaped')return;
   this.pendingEnd=g;
   const start=()=>{
     if(this.pendingEnd===g)this.ending=this.play('failed',.93,0,25,.085);
   };
   if(this.get('failed'))start();
   else this.decoding.failed?.then(start);
 }
 crowd(e,g){
   const now=this.ctx.currentTime;
   if(now<this.nextVoice||g.trial||!this.get('crowd'))return;
   const i=this.voiceIndex++%voices.length,[from,len]=voices[i];
   const x=e.x-g.car.x,z=e.z-g.car.z,dist=Math.hypot(x,z);
   const pan=clamp((z*Math.cos(g.car.a)-x*Math.sin(g.car.a))*.14,-.76,.76);
   this.voice=this.play('crowd',(.68-.036*dist)*(i===0?.9:1),from,len,0,pan);
   this.nextVoice=now+1.72+(i===0?.75:0);
 }
 update(g,level,mode){
   if(this.run!==g){
     this.halt();this.run=g;this.offset=0;this.low=false;this.reason='';this.complete=false;
     this.nextVoice=0;
   }
   const m=g.mission;
   const ended=g.done||m.state==='sail'||g.hp<=0||g.trial;
   this.low=!ended&&g.hp*14<=g.maxHp*(this.low?7:6);
   const branch=g.demolition?m.risky:m.state==='escape'&&(g.stage===1?(m.followSecond||m.double):(g.stage===2||g.stage===6)&&(m.risky??m.selected===1));
   const reason=!ended&&mode!==3?(this.low&&mode!==2?'low':branch&&mode!==1?'branch':''):'';
   if(!reason){
     if(this.reason||ended)this.complete=true;
     this.reason='';this.offset=0;
     this.fade('song',ended?.045:.25);return;
   }
   this.reason=reason;this.complete=false;
   if(!level||!this.get('critical'))return;
   if(this.song)return;
   // A single Web Audio loop keeps playing across a low-health/B overlap.
   // The timer is the decoded audio clock. Pausing resumes inside the bar.
   const song=this.song=this.play('critical',Math.min(1,level*1.16),this.offset,25,0,0,true);
   if(!song)return;
   song.n.onended=()=>{if(this.song===song)this.song=null};
 }
}
