import {firstOpen,canRun,recommended,goals,stamped,huntReady,mapTitle,wreckWins} from './progression.mjs';
import {chapters} from './chapters.mjs';
import {fleet,switchHero,speed,durability} from './fleet.mjs';

const $=id=>document.getElementById(id);
const money=n=>'¥ '+n.toLocaleString('en-US');
const titles=chapters.slice(1);

// The print strip and the full-screen stage share the same six local pictures.
// Focus is a preview. Nothing is bought until the gold button is pressed.
export class Selector{
 constructor(p,callbacks){
   this.p=p;this.api=callbacks;
   this.photos=[...$('landscapes').children];this.rides=[...$('rideImages').children];
   this.prints=[];
   $('cancelPick').onclick=()=>this.close();
   $('beforePick').onclick=()=>this.move(-1);
   $('afterPick').onclick=()=>this.move(1);
   $('yesPick').onclick=()=>this.confirm();
   $('tryPick').onclick=()=>this.api.test(this.id);
   $('storyRun').onclick=()=>this.setMode(false);
   $('wreckRun').onclick=()=>this.setMode(true);
   $('huntRun').onclick=()=>this.setMode(false,true);
   const root=$('picker'),strip=$('prints');
   const spring=()=>{
     strip.style.transition=this.p.steady?'none':'transform .29s cubic-bezier(.21,.71,.34,1.2)';
     strip.style.transform='';
   };
   root.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return;
     const button=e.target.closest('button');
     this.tap=e.pointerType==='touch'&&button?{button,x:e.clientX,y:e.clientY}:null;
     if(button&&!button.matches('.print'))return;
     this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};
   };
   root.onpointermove=e=>{
     const drag=this.drag;
     if(!drag||drag.id!==e.pointerId)return;
     const dx=e.clientX-drag.x;
     if(!drag.active&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(e.clientY-drag.y)){
       drag.active=true;this.tap=null;root.setPointerCapture(e.pointerId);
     }
     if(drag.active&&!this.p.steady){
       strip.style.transition='none';
       strip.style.transform='translateX('+(Math.tanh(dx/180)*58)+'px)';
     }
   };
   root.onpointerup=e=>{
     if(!this.drag||this.drag.id!==e.pointerId)return;
     const {x,y}=this.drag;this.drag=null;spring();
     const dx=e.clientX-x,dy=e.clientY-y;
     if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.3)this.move(dx<0?1:-1);
   };
   root.onpointercancel=()=>{this.drag=this.tap=null;spring()};
   // A fast tap straight after a swipe may not produce a synthetic click
   // on mobile. Accept the actual lift once, leaving mouse/keyboard native.
   root.addEventListener('touchend',e=>{
     if(e.touches.length||!e.cancelable)return;
     e.preventDefault();
     const finger=e.changedTouches[0],tap=this.tap;
     this.tap=null;
     if(tap&&finger&&Math.hypot(tap.x-finger.clientX,tap.y-finger.clientY)<14)tap.button.click();
   },{passive:false});
 }
 updateHome(){
   const p=this.p;
   $('ticket').classList.toggle('wreck',p.demolition);
   for(const [key,img,text,label] of [
    ['ticket',this.photos[p.chapter-1],(p.manhunt?'通缉 · ':'')+chapters[p.chapter].name,'选地图'],
    ['driver',this.rides[p.hero],fleet[p.hero].name,'选座驾']]){
     const b=$(key);
     b.querySelector('img').src=img.src;
     b.querySelector('b').textContent=text;
     b.ariaLabel=label+' · '+text+(key==='ticket'&&p.demolition?' · 拆城':'');
   }
 }
 open(heroes,shop=false,id=heroes?this.p.hero:this.p.chapter-1){
   this.drag=this.tap=null;$('prints').style.transform='';
   this.heroes=heroes;this.fromShop=shop;
   this.demo=this.p.demolition;this.hunt=this.p.manhunt;
   $('huntRun').hidden=!huntReady(this.p);
   $('suggestion').hidden=heroes;$('yesPick').disabled=false;
   $('prints').style.removeProperty('--offset');
   $('picker').classList.toggle('vehicles',heroes);
   $('pickTitle').textContent=heroes?'选座驾':'选地图';
   $('pickBank').textContent=money(this.p.bank);
   $('spec').hidden=$('tryPick').hidden=$('pickBank').hidden=!heroes;
   this.prints=(heroes?fleet:titles).map((item,i)=>{
     const b=document.createElement('button'),im=(heroes?this.rides:this.photos)[i].cloneNode();
     im.draggable=false;
     b.id=(heroes?'hero-':'chapter-')+(heroes?i:i+1);
     b.className='print';
     if(!heroes)b.dataset.number='0'+(i+1);
     const caption=document.createElement('span');
     caption.textContent=item.name;
     b.append(im,caption);
     const owned=heroes&&(this.p.fleet&(1<<i));
     if(heroes&&!owned){
       const mark=document.createElement('i');
       this.api.icon(mark,'lock');mark.className='corner';
       b.append(mark);
     }
     b.ariaLabel=item.name+(heroes&&!owned?'，可试驾':'');
     b.onclick=()=>this.choose(i);
     return b;
   });
   $('prints').replaceChildren(...this.prints);
   $('eventType').hidden=heroes;
   this.id=-1;
   if(!heroes)this.setMode(this.demo,this.hunt);
   this.choose(id);
 }
 cleared(i){return this.demo?this.p['smashed'+(i+1)]>0:!!((this.hunt?this.p.hunted:this.p.cleared)&(1<<i))}
 setMode(value,hunt=false){
   if(this.demo!==value||hunt!==this.hunt)this.api.click('latch');
   if(this.id>=0&&this.demo!==value)this.api.previewMap(this.id+1,value);
   this.demo=value;this.hunt=hunt;
   $('huntRun').setAttribute('aria-pressed',String(hunt));
   $('storyRun').setAttribute('aria-pressed',String(!value&&!hunt));
   $('wreckRun').setAttribute('aria-pressed',String(value));
   $('picker').classList.toggle('wreck',value);
   this.prints.forEach((b,i)=>{
     b.querySelector('.corner')?.remove();
     const lock=!canRun(this.p,i+1,this.demo,hunt),done=this.cleared(i),elite=done&&!value&&stamped(this.p,i+1);
     b.classList.toggle('sealed',lock);b.classList.toggle('stamped',elite&&!lock);
     if(lock||done){
       const mark=document.createElement('i');this.api.icon(mark,lock?'lock':elite?'medal':'check');
       mark.className='corner';b.append(mark);
     }
     b.ariaLabel=mapTitle(i+1)+'，'+titles[i].name+(lock?'，尚未解锁':done?'，已通关':'');
   });
   this.describe();
 }
 describe(){
   if(this.heroes||this.id<0)return;
   const p=this.p,stage=this.id+1,demo=this.demo;
   const n=demo?p['rubble'+stage]:p['best'+stage],locked=!canRun(p,stage,demo,this.hunt);
   const next=firstOpen(p,demo),primary=recommended(p,demo,this.hunt),name=mapTitle(stage);
   const [number,detail,extra]=$('suggestion').children;
   const count=wreckWins(p),goal=goals[stage];
   number.textContent=(stage===primary&&!this.cleared(this.id)?'推荐 · ':'')+name;
   detail.textContent=locked?'先过'+mapTitle(next)+'「'+chapters[next].name+'」':demo?
      '拆够 '+[0,6,8,10,12,14,16][stage]+' 栋撤离':this.hunt?'四星起步 · 48 秒后全城围捕':'推荐装备　'+goal.setup;
   extra.textContent=locked?'':demo?(count<3?'余震铲 '+count+'/3 张图':'已解锁余震铲'):
     (stamped(p,stage)?'已达成　':'挑战　')+goal.task;
   $('suggestion').classList.toggle('done',!demo&&stamped(p,stage));
   $('yesPick').disabled=locked;
   $('yesPick').textContent=locked?'未解锁':'出发';
   $('pickTip').textContent=!locked&&this.cleared(this.id)?
    (demo?'拆过 '+p['smashed'+stage]+' 栋':n?'最高 '+money(n):'已通关')+
    (demo?' · 加码升档拿全款':!stamped(p,stage)?' · 首次达成挑战拿全款':' · 重玩任务款 40%'):'';
   $('prints').style.setProperty('--offset',Math.max(0,Math.min(this.prints.length-3,this.id-1)));
 }
 move(by){this.choose((this.id+by+this.prints.length)%this.prints.length)}
 choose(id){
   if(this.id===id)return;
   const prev=this.id,p=this.p,hero=fleet[id];
   if(prev!==-1)this.api.click('pop');
   this.id=id;
   this.prints.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===id))});
   this.photos.forEach((pic,i)=>pic.classList.toggle('chosen',!this.heroes&&id===i));
   $('pickTip').textContent='';
   if(this.heroes){
     const preview={...p};
     switchHero(preview,id,true);
     const own=p.fleet&(1<<id);
     $('spec').querySelector('b').textContent=hero.talent;
     $('hpStat').querySelector('em').textContent=durability(preview);
     $('speedStat').querySelector('em').textContent=Math.round(3.6*speed(preview))+' km/h';
     $('yesPick').textContent=own?'开这辆':'购买  '+money(hero.price);
     $('yesPick').classList.toggle('short',!own&&hero.price>p.bank);
     this.api.show(preview,prev!==-1);
   }else{
     $('yesPick').classList.remove('short');
     $('yesPick').textContent='出发';
     this.api.previewMap(id+1,this.demo);
     this.describe();
   }
 }
 confirm(){
   if(this.heroes){
     const hero=fleet[this.id],balance=this.p.bank;
     if(!switchHero(this.p,this.id)){
       this.api.click('beep');$('pickTip').textContent='还差 '+money(hero.price-balance)+'，可以先试驾';
       return;
     }
     this.api.click(balance!==this.p.bank?'extra':'latch');this.api.save();
     this.close();
   }else {
     if(!canRun(this.p,this.id+1,this.demo,this.hunt)){this.api.click('beep');this.describe();return}
     this.p.demolition=this.demo;this.p.manhunt=this.hunt;this.api.start(this.id+1)
   }
 }
 close(){this.api.close(this.fromShop)}
 key(e){
   if(e.target.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return;
   const map={ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1};
   if(map[e.code]){e.preventDefault();if(!e.repeat)this.move(map[e.code])}
   if(e.code==='Escape')this.close();
   if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)this.confirm()}
 }
}
