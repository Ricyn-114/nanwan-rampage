import {T} from './kit.mjs';
import {clamp,dt,mix,norm,wrap} from './drive.mjs';
import {Game,coatings,gadgets,fitGadget,purchase,settle,upgrades} from './game.mjs';
import {Saves,slots} from './saves.mjs';
import {jobs} from './economy.mjs';
import {specials,install} from './mods.mjs';
import {drawTitle} from './logo.mjs';
import {WorldView} from './view.mjs';
import {Workshop} from './shop.mjs';
import {Impact} from './effects.mjs';
import {Mixer} from './sound.mjs';
import {cueOptions} from './cues.mjs';
import {action,chapters,stageHint} from './chapters.mjs';
import {Hud} from './hud.mjs';
import {Handbook} from './handbook.mjs';
import {beginEnding,cutStep} from './ending.mjs';
import {trial} from './trial.mjs';
import {canRun,recommended,goals,chapterBits} from './progression.mjs';
import {Selector} from './selector.mjs';
import {postcard,demolitionPrint,runPrint} from './scenery.mjs';
import {openShot,cut,fly,pauseSheet} from './opening.mjs';
import {fleet,powers,installPower,speed} from './fleet.mjs';
import {drawPart} from './parts.mjs';
import {hammerSlot,reward} from './ball.mjs';
const $=id=>document.getElementById(id),view=$('world');
const icons={
 wreck:'M10 3h9l4 4-6 6-4-4-8 12-3-3 8-11-4-1z M15 17l4 3m-3-6 6 1m-10 2 1 5',
 left:'M16 3 7 12l9 9',right:'M8 3l9 9-9 9',place:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13z M9 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 steer:'M2 12a10 10 0 1 1 20 0a10 10 0 1 1-20 0 M2 11q10-5 20 0 M3 11q7 1 8 10 M21 11q-7 1-8 10 M11 12h2',
 speed:'M3 18a10 10 0 1 1 18 0H3z M12 16l5-8 M5 10l2 1 M12 6v2',
 heart:'M12 21 3 12A6 6 0 1 1 12 5.3 6 6 0 1 1 21 12z M6 12h4l1.6-4 2.1 7 1.2-3H18',
 medal:'M10 3h4l2 4 4 2-1 5-3 2 1 5-5-2-5 2 1-5-3-2-1-5 4-2z M9 10l2 2 4-4',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',check:'m4 12 5 5L20 6',
 manual:'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 2zm0 0v14M5 8h4m-4 4h4m6-4h4m-4 4h4',
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 silent:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
 full:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
 camera:'M2 7h5l2-3h6l2 3h5v13H2z M8 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 pause:'M7 4h3v16H7z M15 4h3v16h-3z',
 garage:'M2 9l10-6 10 6 M4 8v13h16V8 M7 21v-9h10v9 M8 15h8 M8 18h8',
 settings:'M3 6h5m4 0h9M3 12h12m4 0h2M3 18h2m4 0h12 M8 4h4v4H8z M15 10h4v4h-4z M5 16h4v4H5z',
 flag:'M4 21V3m0 1h6l3 2h8v10h-8l-3-2H4 M5 5l4 4m-4 0 4 4m5-6 6 6 M14 12l2 2',
 tool:'M21 6a6 6 0 0 1-7.9 7.6L6.3 21a2.6 2.6 0 0 1-3.6-3.6l7.2-7A6 6 0 0 1 17.6 3l-4 4 3 3z',
 home:'M2 11l10-8 10 8 M5 9v12h5v-7h4v7h5V9',

};
function icon(tag,key){
 tag.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'
}
document.querySelectorAll('i[data-icon]').forEach(i=>icon(i,i.dataset.icon));
const pretty=n=>Math.round(n).toLocaleString('en-US');
const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<900;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const saves=new Saves(reduced),profile=saves.profile;
function save(){return saves.save()}
const audio=new Mixer();
const state={mode:'boot',touch,profile,stick:null,mouse:null,drag:null,clean:false,lastMotion:0};
let scene,renderer,hud,shop,fx,g,prevTime,previous='',page='',lastHint='';
const keys=new Set(),effects={stop:0,slow:0,impact:-5},choice=$('choices'),panel=$('content');
let holdBoost=false,flip=false,held=false,tapHook=false,pulse=false,switchTarget=false,cursor=null;
let powerKey=false;
let accumulator=0,nowTime=0,coast=0,pending=false,frameHandle=0,quick=false;
let boostBtn=$('burst'),btns=$('tools');
const clock=()=>performance.now();
if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
function useTouch(value){state.touch=value;document.body.classList.toggle('touch',value)}
useTouch(touch);
function currentMode(mode){
 if(g?.flyIn&&mode!=='play')cut(g);
 document.body.classList.remove('sailing');
 document.body.classList.toggle('trial',mode==='play'&&!!g?.trial);
 if(state.clean){state.clean=false;document.body.classList.remove('clean')}
 document.body.dataset.mode=state.mode=mode;$('screen').hidden=mode!=='modal';
 $('book').hidden=mode!=='guide';
 $('picker').hidden=mode!=='picker';
 powerKey=false;
 if(mode!=='picker')$('shutter').getAnimations().forEach(a=>a.cancel());
 if(mode!=='modal')page='';
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 clear();prevTime=clock();accumulator=0;
}
function clear(){holdBoost=flip=held=tapHook=pulse=switchTarget=false;cursor=null;keys.clear();pending=false;state.mouse=null;state.stick=null;coast=0;state.drag=null;if(shop)shop.hand=false}
function sound(toggle=false){
 if(toggle){profile.muted=!profile.muted;save()}
 if(g){g.profile.cueMode=profile.cueMode;g.profile.quietCrowd=profile.quietCrowd}
 audio.init(!profile.muted&&!profile.effectsOff,profile.muted?0:profile.music);soundButton();
}
function soundButton(){
 icon($('sound').querySelector('i'),profile.muted?'silent':'sound');
 $('sound').title=$('sound').ariaLabel=profile.muted?'打开声音 (M)':'静音 (M)'
}
function reset(next=new Game(profile)){
 // The opening card belongs to the outgoing run. Release it before
 // swapping out the world, even when we leave on its first frame.
 if(g?.flyIn)cut(g);
 audio.halt();
 audio.offset=0;g=next;hud.reset();scene.reset(g);scene.rig.bearing=g.car.a;fx.reset();
 effects.stop=effects.slow=0;effects.impact=-5;state.lastMotion=0;state.clean=false;document.body.classList.remove('clean');
}
let mapShot=null;
function previewMap(stage,demo){
 $('landscapes').classList.remove('live');
 mapShot={stage,demo,time:0,photo:null};
}
function showScene(delta){
 if(!mapShot||profile.steady&&!mapShot.demo)return;
 const shot=mapShot;
 shot.time+=delta;
 // Reduced motion keeps a true demolition still. Redraw it on resize
 // without stepping the world or the camera between frames.
 if(profile.steady)shot.time=2.51;
 if(shot.time<.39||profile.steady&&shot.photo&&delta>0)return;
 if(!shot.photo){
   shot.photo=(shot.demo?demolitionPrint:postcard)(profile,shot.stage);
   fx.reset();scene.reset(shot.photo);
 }
 shot.photo.previewTime=shot.time-.39;
 if(shot.demo)runPrint(shot.photo,fx,scene.street);
 scene.render(shot.photo,profile.steady?{...profile,steady:false}:profile,profile.steady?0:delta,fx);
 if(!$('landscapes').classList.contains('live'))$('landscapes').classList.add('live');
}
const selector=new Selector(profile,{
 save,icon,click:key=>audio.click(key),
 previewMap,
 show:(p,fade)=>{
   if(fade&&!profile.steady){
     // Copy the previous rendered hero before changing models. No image
     // readback or base64 conversion on rapid swipes.
     shop.render(renderer,nowTime,0,shop.sampleCar,true);
     const cut=$('shutter');cut.width=view.width;cut.height=view.height;
     cut.getContext('2d').drawImage(view,0,0);
     cut.getAnimations().forEach(a=>a.cancel());
     cut.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(-3%)'}],{duration:275,easing:'ease-out'});
   }
   shop.sampleCar=p;shop.angle=.12;shop.spin=0;shop.hold=.7;
 },
 start:id=>pick(id,true),
 close:inShop=>{if(inShop){currentMode('shop');paintShop()}else home()},
 test:id=>testDrive(id,'hero')
});
function home(){
 mapShot=null;
 reset();currentMode('home');soundButton();
 selector.updateHome();
 $('record').textContent=!saves.available?'此浏览器无法保存进度':saves.active===1?'':'存档 0'+saves.active;
 $('depart').title='选择关卡后出发';
}
function pick(n,run){
 if(!canRun(profile,n)){picker(false,false,recommended(profile)-1);return}
 profile.chapter=n;save();home();
 if(run)depart();else draw(0);
}
function picker(heroes,fromShop=false,id){
 sound();audio.halt();audio.click('latch');
 if(heroes&&!shop)shop=new Workshop();
 currentMode('picker');hud.clear();selector.open(heroes,fromShop,id);
}
function chapterSelect(){picker(false)}
$('ticket').onclick=chapterSelect;
$('driver').onclick=()=>picker(true);
function shopTravel(){
 if(state.mode!=='shop')return;
 picker(false,true,recommended(profile)-1);
}
$('shopHero').onclick=()=>picker(true,true);
function showPower(){
 const node=$('power'),kit=g.power;
 node.hidden=!kit.def;
 if(!kit.def)return;
 const wait=Math.max(0,kit.ready-g.t),label=wait&&!kit.active?wait.toFixed(1):kit.label;
 const text=node.querySelector('span');
 if(text.textContent!==label)text.textContent=label;
 if(node.title!==kit.def.tip){node.title=kit.def.tip;node.ariaLabel=kit.def.name}
 node.classList.toggle('spent',wait>0&&!kit.active);
 node.classList.toggle('hot',!!kit.active);
}
let readingInGame=false,firstDeparture=false;
const book=new Handbook($('book'),start=>{
 if(readingInGame){currentMode('play');sound();return}
 if(start||firstDeparture){profile.guideSeen=true;save();play(true)}
 else home()
});
function handbook(begin=false){
 firstDeparture=begin===true;
 readingInGame=state.mode==='modal'&&page==='pause';
 currentMode('guide');book.open(state.touch,readingInGame,firstDeparture,profile.special,profile.chapter,profile.demolition,g.mission.offer);
}
function depart(initial=true){
 if(state.mode==='shop'){shopTravel();return false}
 if(!canRun(profile,profile.chapter)){chapterSelect();return false}
 if(!profile.guideSeen){handbook(true);return false}
 play(initial);return true
}
$('manual').onclick=handbook;
function play(initial=false){
 sound();if(state.mode!=='home')reset();
 currentMode('play');state.waitDrive=initial;g.onRoad=true;
 if(initial&&!g.trial){scene.rig.open=1;openShot(g,profile);hud.clear()}
 if(initial&&g.stage===1&&!g.demolition)coast=.46;
}
function startShop(){
 sound();audio.halt();audio.click('latch');
 if(!shop)shop=new Workshop();
 shop.shelf=0;shop.part=0;shop.rotateTo=null;shop.angle=.08;shop.spin=0;shop.hold=1.85;shop.sample=null;shop.previewing=false;
 currentMode('shop');paintShop();
}
function testDrive(slot,type='special'){
 sound();reset(trial(profile,slot,type));
 scene.rig.open=1;scene.rig.bearing=g.car.a;
 currentMode('play');state.waitDrive=true;draw(0);
}
function backToShop(){
 if(!g?.trial)return;
 const {name,slot,type}=g.trial;
 if(type==='hero'){picker(true,selector.fromShop,slot);return}
 audio.halt();audio.click('latch');
 shop.angle=.18;shop.hold=1.86;
 currentMode('shop');
 paintShop(name+'  ·  掀翻 '+g.copsHit+' 辆');
}
$('returnShop').onclick=backToShop;
function newButton(text,className,on){
 const b=document.createElement('button');b.textContent=text;b.className=className;
 b.onclick=on;return b;
}
const shelves=[
 {id:'tuning',items:upgrades.slice(0,4)},
 {id:'equipment',items:gadgets,slot:'gadget',owned:'owned',buy:fitGadget},
 {id:'rigs',items:specials,slot:'special',owned:'chassis',buy:install},
 {id:'boosters',items:powers,slot:'power',owned:'kit',buy:installPower},
 {id:'fine',items:upgrades.slice(4)}
];
function showPart(i){
 shop.previewing=true;
 shop.part=i;shop.sample=null;shop.rotateTo=(shop.shelf===3||!shop.shelf&&(i===0||i===3))?1.79:.18;
 shop.hold=2.3;shop.spin=0;
 if(shop.shelf===0&&i===1)shop.punch=1;
 if(shop.shelf===0&&i===0)shop.flame=1;
 audio.click('pop');paintShop();
}
shelves.forEach((line,index)=>$(line.id).onclick=()=>{
 if(shop.shelf===index)return;
 shop.shelf=index;showPart(Math.max(0,(profile[line.slot]||1)-1));
});
function shopPreview(){
 const p={...profile,paint:shop.sample??profile.paint};
 if(!shop.previewing)return p;
 const shelf=shelves[shop.shelf];
 if(shelf.slot)p[shelf.slot]=shop.part+1;
 else{const {key,cost}=shelf.items[shop.part];p[key]=Math.min(cost.length,p[key]+1)}
 return p;
}
function paintShop(message=''){
 const shelf=shelves[shop.shelf],parts=shelf.items,slot=shelf.slot,id=shop.part;
 shelves.forEach((s,i)=>$(s.id).setAttribute('aria-pressed',String(shop.shelf===i)));
 $('shopHero').querySelector('span').textContent=fleet[profile.hero].name;
 $('balance').textContent='¥ '+pretty(profile.bank);
 const buy=$('buylist');buy.replaceChildren();
 parts.forEach(({key,name,cost},i)=>{
   const active=slot&&profile[slot]===i+1,level=slot?0:profile[key];
   const btn=newButton('','item',()=>showPart(i));
   btn.setAttribute('aria-pressed',String(id===i));
   btn.id='part-'+key;
   btn.ariaLabel=name+(active?'，已装':slot?'':'，'+level+' 级');
   btn.innerHTML=drawPart(key)+'<span>'+name+'</span>';
   if(!slot)btn.innerHTML+='<div class="rank">'+cost.map((v,i)=>'<i class="'+(i<level?'on':'')+'"></i>').join('')+'</div>';
   else if(parts[i].goal&&!(profile[shelf.owned]&(1<<i))){
     const mark=document.createElement('i');icon(mark,'lock');mark.className='corner';btn.append(mark);
     btn.ariaLabel+='，'+parts[i].goal+'解锁';
   }
   else if(active||profile[shelf.owned]&(1<<i)){
     const mark=document.createElement('i');icon(mark,active?'check':'garage');mark.className=active?'corner':'corner stored';btn.append(mark);
   }
   buy.append(btn);
 });
 const part=parts[id],level=profile[part.key],owned=!!(slot&&profile[shelf.owned]&(1<<id)),fitted=slot&&profile[slot]===id+1;
 const price=slot?(owned?0:part.price):part.cost[level];
 const capped=!slot&&!price;
 const locked=part.goal&&!owned;
 const text=slot?(state.touch&&part.touch||part.tip||part.desc):part.next[level]||part.max;
 const btn=$('buyPart'),test=$('previewPart');
 let desc=text;
 if(!slot&&part.key==='tow'&&level===1)desc='射程 35 米，冷却 '+(profile.hero===0?'0.58':'0.8')+' 秒';
 if(!slot&&part.key==='armor')desc='耐久 '+([100,140,190,230][level]+fleet[profile.hero].hp)+(capped?'':' → '+([100,140,190,230][level+1]+fleet[profile.hero].hp))+(level>=2?'，免疫路障伤害':'');
 if(!slot&&part.key==='engine'){
   const before=Math.round(speed(profile)*3.6),next=Math.round(speed({...profile,engine:level+1})*3.6);
   desc='极速 '+before+(capped?'':' → '+next)+' km/h'+(level>=2?'，落地回冲撞':'');
 }
 $('partInfo').querySelector('b').textContent=part.name;
 $('partInfo').querySelector('span').textContent=desc;
 $('shopnote').textContent=message||(!saves.available?'浏览器未启用存档':slot==='power'?(state.touch?'点主动键':'按 X')+'  ·  冷却 '+Number((part.delay*(1-.08*profile.cooler)).toFixed(2))+' 秒':slot==='special'?'只装一件特技，可搭配主动和辅助':slot==='gadget'?'每趟自动生效':'升级全车通用');
 btn.textContent=capped?'已满级':price?(slot?'购买 ':'升级 ')+'¥ '+pretty(price):fitted?'卸下':'安装';
 btn.disabled=capped;btn.classList.toggle('short',price>profile.bank);
 if(locked){
   btn.textContent='去拆城';$('shopnote').textContent=part.goal+'解锁';
 }
 btn.onclick=()=>{
   if(locked){picker(false,true);selector.setMode(true);return}
   if(capped)return;
   if(price>profile.bank){audio.click('beep');$('shopnote').textContent='还差 ¥ '+pretty(price-profile.bank);return}
   if(!(slot?shelf.buy(profile,id+1):purchase(profile,part.key)))return;
   save();audio.click('extra');shop.previewing=false;
   shop.punch=part.key==='ram'?1:0;shop.flame=part.key==='engine'?1:0;shop.hold=2.2;
   paintShop(part.name+(fitted?'已卸下':slot?'已安装':'升到 '+profile[part.key]+' 级'));
 };
 test.hidden=shop.shelf<2||!slot;
 test.onclick=()=>testDrive(id+1,slot);
 const tray=$('paints');tray.replaceChildren();
 coatings.forEach(({color,name,locked,goal},i)=>{
   const preview=locked?.(profile);
   const el=newButton('',preview?'locked':'',()=>{
     audio.click('pop');
     if(preview){
       if(shop.sample===i){shop.sample=null;paintShop('已恢复车漆');return}
       shop.sample=i;paintShop('试色 · '+name+'　'+goal+'解锁');return
     }
     shop.sample=null;profile.paint=i;profile['paint'+profile.hero]=i;save();paintShop('已换上'+name+'车漆');
   });
   if(preview)el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="2" fill="#151d1e"/><path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="#151d1e" stroke-width="3" fill="none"/><path d="M12 14v4" stroke="white" stroke-width="2.5"/></svg>';
   el.style.setProperty('--paint',color);el.title=el.ariaLabel=name+(preview?'，'+goal+'解锁':'');el.setAttribute('aria-pressed',i===(shop.sample??profile.paint));tray.append(el)
 });
}
function modal(section,title,html,options){
 if(state.mode!=='modal')previous=state.mode;
 page=section;currentMode('modal');audio.halt(section==='end');$('title').textContent=title;
 $('screen').dataset.section=section;$('screen').scrollTop=0;
 panel.innerHTML=html;choice.replaceChildren();
 for(let [label,fn,skin='ink'] of options){
   const button=newButton(label,skin,fn);choice.append(button);
 }
}
function resume(){
 audio.halt();
 if(g?.done){finish();return}
 currentMode(previous==='home'?'home':'play');
 if(state.mode==='play')sound()
}
function setting(name,property,labels,change){
 const line=document.createElement('div');line.className='setting';line.textContent=name;
 const btn=newButton(labels[+profile[property]],'',()=>{
    profile[property]=!profile[property];btn.textContent=labels[+profile[property]];save();change?.();
 });
 line.append(btn);panel.append(line);
}
function settings(){
 const here=state.mode==='home'||state.mode==='modal'&&previous==='home';
 modal('settings','驾驶设置','',[['返回',here?resume:pauseMenu,'gold']]);
 if(here&&saves.available){
   const btn=newButton('切换存档','ink',saveMenu);
   btn.id='switchSave';choice.prepend(btn);
 }
 setting('总开关','muted',['有声','静音'],()=>sound());
 setting('镜头','fixed',['跟车','俯视']);
 setting('镜头晃动','steady',['正常','减弱']);
 setting('闪光效果','flash',['减弱','正常']);
 if(quick){profile.low=true;quick=false}
 setting('画质','low',['精细','流畅'],()=>{fpsCount=fpsSum=0;resize()});
 setting('音效','effectsOff',['开','关'],()=>sound());
 const row=document.createElement('div');row.className='setting';row.textContent='插曲与音效';
 const clips=newButton('试听 / 更换','',clipMenu);clips.id='editAudio';row.append(clips);panel.append(row);
 const song=document.createElement('label');song.className='setting';
 const tag=document.createElement('span'),knob=document.createElement('input');
 knob.type='range';knob.min='0';knob.max='100';knob.value=profile.music;knob.ariaLabel='音乐音量';
 const sync=()=>tag.textContent='音乐　'+(profile.music?profile.music+'%':'关');
 knob.oninput=()=>{profile.music=Number(knob.value);sync();save();sound()};
 song.append(tag,knob);panel.append(song);sync();
 const line=document.createElement('label');line.className='setting';line.textContent='震动强度';
 const range=document.createElement('input');range.type='range';range.min='0';range.max='100';range.value=profile.shake;
 range.oninput=()=>{profile.shake=Number(range.value);save()};
 line.append(range);panel.append(line)
}
function saveMenu(){
 modal('saves','切换存档','',[['返回设置',settings,'gold']]);
 const note=document.createElement('p');note.className='small';
 note.textContent='新档从第一关开始，原档的车和余额都会保留。';
 for(const id of slots){
   const current=id===saves.active;
   let data,failed=false;
   try{data=current?profile:saves.read(id)}catch{failed=true}
   const btn=newButton('','saveLine',()=>{
     if(!saves.select(id)){
       note.textContent='没有切换成功，请检查浏览器的本地存储权限。';
       return;
     }
     fpsCount=fpsSum=0;quick=false;
     home();resize();sound();draw(0);
   });
   btn.id='save-'+id;btn.disabled=current||failed;
   btn.setAttribute('aria-current',String(current));
   const img=data?selector.rides[data.hero].cloneNode():document.createElement('i');
   if(data)img.alt='';
   else{
     img.ariaHidden='true';img.textContent=failed?'!':'+';
   }
   const text=document.createElement('span'),desc=document.createElement('small');
   text.textContent='存档 0'+id;
   const count=data?(data.cleared.toString(2).match(/1/g)||[]).length:0;
   desc.textContent=failed?'读取失败':data?'已过 '+count+'/6 关 · ¥ '+pretty(data.bank):'空位';
   text.append(desc);
   const tag=document.createElement('b');
   tag.textContent=current?'使用中':failed?'':data?'切换':'新建';
   btn.append(img,text,tag);panel.append(btn);
 }
 panel.append(note);
}
function clipMenu(){
 modal('clips','插曲与音效','',[['返回设置',settings,'gold']]);
 sound();
 const cues=audio.cues;
 const row=document.createElement('div');row.className='setting';row.textContent='插曲时机';
 const btn=newButton(cueOptions[profile.cueMode],'',()=>{
    profile.cueMode=(profile.cueMode+1)%cueOptions.length;btn.textContent=cueOptions[profile.cueMode];
    cues.fade('sample');save();sound();
 });
 btn.id='cueMode';row.append(btn);panel.append(row);
 setting('路人惊叫','quietCrowd',['开','关'],()=>sound());
 const hint=document.createElement('p');hint.className='small';hint.setAttribute('role','status');
 const resetText='耐久剩 6 格或选 B 时，插曲每 25 秒循环。自选音频只在本页有效。';
 hint.textContent=resetText;
 for(const [key,label] of [['critical','雨爱 · ykn 司凤版'],['failed','失败 · 长号']]){
   const line=document.createElement('div'),name=document.createElement('span');
   const upload=document.createElement('input');upload.type='file';upload.accept='audio/*';upload.hidden=true;
   line.className='setting cue';name.textContent=label;
   const listen=newButton('试听','',async()=>{
     if(profile.muted||(key==='failed'?profile.effectsOff:!profile.music)){
       hint.textContent='请先在驾驶设置中打开'+(profile.muted?'声音。':key==='failed'?'音效。':'音乐。');return
     }
     const stop=cues.sample?.key===key;
     cues.fade('sample');
     panel.querySelectorAll('.listen').forEach(button=>button.textContent='试听');
     if(stop)return;
     sound();await cues.decoding[key];if(!line.isConnected||page!=='clips')return;
     cues.fade('sample');
     const clip=cues.sample=cues.play(key,key==='failed'?.93:Math.min(1,profile.music*.0116));
     if(!clip){hint.textContent='音频还没准备好，请稍后再试。';return}
     listen.textContent='停止';clip.n.onended=()=>{if(cues.sample===clip){cues.sample=null;listen.textContent='试听'}};
   });
   listen.id='listen-'+key;listen.className='listen';
   const replace=newButton('更换','',()=>{
     if(!cues.ctx){hint.textContent='请先打开声音，再更换音频。';return}
     if(cues.custom[key]){cues.replace(key,null);clipMenu();return}
     upload.click();
   });
   if(cues.custom[key]){name.textContent=key==='critical'?'插曲 · 自选':'失败 · 自选';replace.textContent='还原'}
   upload.onchange=async()=>{
     const file=upload.files?.[0];if(!file)return;
     try{
       await cues.replace(key,file);
       if(line.isConnected&&page==='clips')clipMenu();
     }catch{hint.textContent='无法读取。请换一个 24 MB 以内的 MP3 或 WAV 文件。'}
   };
   line.append(name,listen,replace,upload);panel.append(line);
 }
 panel.append(hint);
}
function pauseMenu(){
 if(state.mode==='play'&&g.trial){backToShop();return}
 if(g?.mission.state==='sail')return;
 if(state.mode==='home'){settings();return}
 if(state.mode!=='play'&&state.mode!=='modal')return;
 modal('pause',chapters[g.stage].name,pauseSheet(g,state.touch),
  [['驾驶设置',settings],['新手指引',handbook],['继续开',resume,'gold'],['放弃本趟',abortMenu,'last']]);
}
function abortMenu(){
 modal('quit','放弃本趟？','<p>车上的钱和这次的破坏奖金都会丢失。</p>',[['放弃并返回',()=>{g.finish('quit');home()}],['继续开',resume,'gold']]);
}
function guide(){
 if(state.mode!=='play')return;
 // A route can be changed before touching the accelerator. The mission clock
 // stays frozen until the first driving input.
 if(state.waitDrive&&g.mission.state==='hunt'&&g.mission.brief?.toggle){
   g.mission.toggle(g);
   for(const e of g.clearEvents())handle(e);
   return;
 }
 if(action(g.mission))switchTarget=true;
 else hud.callout(g.mission.brief?.hint||(g.mission.loot?'跟绿色箭头开上接应船':'追上黄色标记的运钞车'));
}
function finish(skip=false){
 if(!g.done)return;
 if(g.trial){backToShop();return}
 const pay=settle(profile,g);
 if(pay)save();
 const m=g.mission,win=g.done==='escaped';
 if(!skip&&!win&&g.done!=='quit'&&!g.ending){
   currentMode('outro');audio.halt();
   beginEnding(g,scene.rig.cam,fx,profile);
   if(audio.enabled)audio.cues.fail(g);
   return;
 }
 if(state.mode==='outro')hud.clear();
 // Show the one amount the player actually keeps. Everything else lives
 // on the optional receipt, including first-jump money and personal records.
 const line=(caption,value)=>'<p><span>'+caption+'</span><b>'+value+'</b></p>';
 const cash=v=>'¥'+pretty(v);
 const [base,extra]=jobs[g.stage];
 const principal=g.demolition?line('拆除 '+m.count+' 栋 ×'+m.multiplier,cash(m.loot)):g.stage===1?line('运钞车',cash(base))+(m.double?line('装甲车',cash(extra)):''):
    g.stage===2?line('运金车厢',cash(base))+(m.bullion?line('加抢金条',cash(extra)):''):
    g.stage===3?line('移动金库',cash(base))+(m.loaded===3?line('第三箱金条',cash(extra)):'')+(m.bonus?line('追加赏金',cash(m.bonus)):''):
    line(g.stage===4?'赤峡金矿':g.stage===5?'装甲车队':'扫街得手',cash(m.loot));
 const details=(win?(g.repeat?line(g.demolition?'重拆实收 40%':'重玩实收 40%',cash(g.principal)):principal)+line('破坏奖金',cash(g.salvage)):
   line('保留零件费',cash(g.payout-g.prize)))+(g.prize?line('首次飞跃',cash(g.prize)):'')+
   line('车行余额',cash(profile.bank))+(win?line(g.demolition?'拆城用时':['','登船用时','装船用时','突围用时','爆破用时','撤离用时','入库用时'][g.stage],m.boardedAt.toFixed(1)+' 秒'):'')+
   line('最高连撞',g.bestCombo+' 次')+line('掀翻追兵',g.copsHit+g.tanks+' 辆')+
   (g.skyDowns?line('拽落直升机',g.skyDowns+' 次'):'');
 const note=!saves.available?'此浏览器无法保存进度':g.demolition?(win?'黄标 '+m.marked+' 栋 · 奖金 ×'+m.multiplier:'拆了 '+m.count+' 栋 · 没能撤离'):!win&&m.loot?'没带走车上的 '+cash(m.loot):
    !win?(m.brief?.hint||(state.touch?'靠近运钞车后点冲撞':'靠近运钞车后按空格冲撞')):
    g.manhunt&&profile.hunted===chapterBits?'通缉模式 · 六关全破':g.unlocked?.includes('金街夜行')?'六关全破 · 解锁「金街夜行」车漆':g.stage===6&&profile.cleared===chapterBits?'六关全破 · 南湾传奇':g.unlocked?.includes('风暴眼')?'解锁风暴眼车漆和通缉模式':g.unlocked?.length?'解锁车漆 · '+g.unlocked.join(' / '):'';
 const replayNote=win&&g.repeat?'重玩任务款实收 40% · 破坏奖照拿':'';
 const rewardText=g.quakeWon?'解锁余震铲 · 撞翻警车，震飞一辆邻车':g.hammerWon?'解锁主动装备 · '+reward:note||g.medalWon&&(m.offer.restored?'首次达成挑战 · 任务款全额到账':'挑战达成 · '+goals[g.stage].task);
 const takeaway=g.hammerWon||g.quakeWon||g.unlocked?.length||!saves.available?rewardText:replayNote||rewardText;
 const body='<div class="earn"><span>本次到账</span><strong>'+cash(g.payout)+'</strong></div>'+
   (takeaway?'<p class="takeaway">'+takeaway+'</p>':'')+
   '<details id="receipt"><summary>收支明细</summary><div>'+details+'</div></details>';
 const replay=['再来一趟',()=>play(true),win?'ink':'gold'];
 const next=g.stage<chapters.length-1?[g.demolition?'下一张图':'下一关',()=>pick(g.stage+1,true),'gold']:['选地图',chapterSelect,'gold'];
 const garage=g.unlocked?.includes('金街夜行')?['试试新车漆',()=>{startShop();shop.sample=9;paintShop('金街夜行 · 点最右侧色块换上')}]:g.hammerWon?['查看'+reward,()=>{startShop();shop.shelf=3;showPart(hammerSlot-1)}]:['改装车行',startShop];
 modal('end',g.label,body,win?[next,garage,replay,['回到首页',home,'last']]:
   [replay,['改装车行',startShop],['回到首页',home,'last']]);
 $('screen').classList.toggle('lost',!win);
 if(win&&pay)audio.click('coin');
}
function switchCam(){
 profile.fixed=!profile.fixed;save();
 if(g)g.profile.fixed=profile.fixed;
 hud.callout(profile.fixed?'俯视镜头':'跟车镜头');
 $('camera').ariaLabel=profile.fixed?'切到跟车镜头':'切到俯视镜头';
}
const phone=touch&&(/iPhone|iPod|Android.+Mobile/i.test(navigator.userAgent)||
 Math.min(screen.width,screen.height)<600);
const portrait=matchMedia('(orientation: portrait)');
const gate=$('rotateGate'),rotateFull=$('rotateFull');
const canLock=phone&&document.fullscreenEnabled&&typeof screen.orientation?.lock==='function';
function syncOrientation(){
 const block=phone&&portrait.matches;
 if(block===!gate.hidden)return;
 if(block){
   if(!$('rotateStreet').src){
     $('rotateStreet').src=document.querySelector('#book img').src;
     drawTitle($('rotateLogo'));
   }
   clear();
   if(state.mode==='play'&&!g.done&&!g.trial&&g.mission.state!=='sail')pauseMenu();
   if(state.mode!=='boot')audio.halt();
   $('rotateHelp').textContent=page==='pause'?'已暂停，横过手机后点「继续开」':'开启自动旋转，横屏开玩';
   rotateFull.hidden=!canLock;
 }
 gate.hidden=!block;
 $('game').inert=block;
 prevTime=clock();
}
async function fullscreen(event){
 const fromGate=event?.currentTarget===rotateFull;
 const entering=!document.fullscreenElement;
 try{
   if(document.fullscreenElement&&!fromGate){await document.exitFullscreen();return}
   if(!document.fullscreenElement)await document.documentElement.requestFullscreen();
   if(canLock)await screen.orientation.lock('landscape');
 }catch{
   if(fromGate&&!gate.hidden){
     if(entering&&document.fullscreenElement)await document.exitFullscreen().catch(()=>{});
     rotateFull.hidden=true;
     $('rotateHelp').textContent='请关闭竖屏锁定，再横过手机';
   }else if(!document.fullscreenElement)$('fullscreen').hidden=true;
 }
}
rotateFull.onclick=fullscreen;
$('fullscreen').onclick=fullscreen;
$('camera').onclick=switchCam;$('shop').onclick=startShop;$('depart').onclick=shopTravel;$('start').onclick=()=>depart();
$('homeBtn').onclick=home;$('pause').onclick=pauseMenu;$('settings').onclick=settings;$('sound').onclick=()=>sound(true);$('target').onclick=guide;

const driveKeys=['KeyQ','KeyE','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{
 if(!gate.hidden||e.ctrlKey||e.altKey||e.metaKey||state.mode==='boot')return;
 const k=e.code;
 if(state.mode==='outro'){
   e.preventDefault();
   if(!e.repeat&&['Enter','Space','Escape'].includes(k))finish(true);
   return
 }
 if(state.mode==='guide'){book.key(e);return}
 if(state.mode==='picker'){selector.key(e);return}
 if(k==='KeyM'&&!e.repeat){sound(true);return}
 if(k==='KeyF'&&!e.repeat){fullscreen();return}
 if(state.mode==='modal'){
   if(e.repeat)return;
   if(k==='Escape'||k==='KeyP'){e.preventDefault();if(page==='end'||page==='chapters')home();else if(page==='clips'||page==='saves')settings();else resume()}
   if(page==='end'&&k==='KeyR')play(true);
   return;
 }
 if(state.mode==='shop'){
   if(k==='Escape')home();if(k==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();shopTravel()}
   return;
 }
 if(k==='Escape'||k==='KeyP'){if(!e.repeat)pauseMenu();return}
 if(k==='KeyH'&&!e.repeat&&state.mode==='play'){
    state.clean=!state.clean;document.body.classList.toggle('clean',state.clean);return
 }
 if(state.mode==='play'&&g.mission.state==='sail')return;
 if(k==='KeyR'&&state.mode==='play'&&!e.repeat){flip=true;return}
 if(k==='KeyX'&&state.mode==='play'&&!e.repeat&&g.power.def){powerKey=true;return}
 if(k==='KeyC'&&!e.repeat)switchCam();
 if(k==='KeyG'&&!e.repeat){if(state.mode==='play')guide();return}
 if(k==='KeyB'&&!e.repeat&&state.mode==='play'&&action(g.mission)){guide();return}
 if(k==='Enter'&&state.mode==='home'&&e.target.tagName!=='BUTTON'){e.preventDefault();depart();return}
 if(driveKeys.includes(k)){
   if(e.target.tagName==='BUTTON'&&k==='Space'&&e.target.matches(':focus-visible')&&state.mode==='home')return;
   e.preventDefault();if(e.repeat)return;
   if(state.mode==='home'&&!depart(false))return;
   if(k==='Space')pending=true;
   if(k==='KeyQ')tapHook=true;
   if(k==='KeyE')pulse=true;
   useTouch(false);keys.add(k);
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('contextmenu',e=>e.preventDefault());
function burst(){pending=true}
function buttonTouch(el,begin,end){
 el.onpointerdown=e=>{
   e.preventDefault();el.setPointerCapture(e.pointerId);begin();
 };
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=end;
}
buttonTouch(boostBtn,()=>{holdBoost=true;burst()},()=>{holdBoost=false});
buttonTouch($('winch'),()=>{held=tapHook=true},()=>{held=false});
buttonTouch($('pulse'),()=>pulse=true,()=>{});
buttonTouch($('power'),()=>powerKey=true,()=>{});
buttonTouch($('flip'),()=>flip=true,()=>{});

view.addEventListener('pointerdown',e=>{
 if(state.mode==='outro'){e.preventDefault();finish(true);return}
 if(state.mode==='boot'||state.mode==='modal'||state.mode==='guide'||state.mode==='picker')return;
 e.preventDefault();
 const tap=e.pointerType!=='mouse',x=e.clientX,y=e.clientY;
 if(state.mode==='shop'){
   view.setPointerCapture(e.pointerId);shop.hand=true;shop.rotateTo=null;shop.spin=0;
   state.drag={x,id:e.pointerId};return;
 }
 if(state.mode!=='play'||g.mission.state==='sail')return;
 useTouch(tap);sound();
 view.setPointerCapture(e.pointerId);
 if(tap){
    // Capture the whole left half, including the area outside the ring.
    // Further fingers cannot take over steering or trigger a stray boost.
    if(x>innerWidth*.7&&y>innerHeight*.46){burst();return}
    if(state.stick||x>innerWidth*.5)return;
    state.stick={id:e.pointerId,x,y};
 }else if(e.button===2){tapHook=true;cursor={x,y}}
 else if(e.button===0)state.mouse={id:e.pointerId,x,y};
});
view.addEventListener('pointermove',e=>{
 if(state.drag?.id===e.pointerId&&state.mode==='shop'){
   const delta=(e.clientX-state.drag.x)*.012;shop.angle+=delta;shop.spin=clamp(delta*29,-4.6,4.6);
   state.drag.x=e.clientX;return
 }
 if(state.mode!=='play')return;
 if(state.stick?.id===e.pointerId){
   const j=state.stick;j.x=e.clientX;j.y=e.clientY;
 }
 if(e.pointerType==='mouse'){
   if((e.buttons&2)&&!cursor)tapHook=true;
   cursor=e.buttons&2?{x:e.clientX,y:e.clientY}:null;
   if(e.button===0&&e.buttons&1&&!state.mouse)state.mouse={id:e.pointerId};
   if(state.mouse){state.mouse.x=e.clientX;state.mouse.y=e.clientY}
   if(!(e.buttons&1))state.mouse=null;
 }
});
function release(e){
 if(e.pointerType==='mouse')cursor=null;
 if(state.drag?.id===e.pointerId){state.drag=null;shop.hand=false;shop.hold=1.65}
 if(state.mouse?.id===e.pointerId)state.mouse=null;
 if(state.stick?.id===e.pointerId)state.stick=null;
}
for(let name of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(name,release);
function input(){
 const k=code=>keys.has(code);
 let gas=+(k('KeyW')||k('ArrowUp'))-+(k('KeyS')||k('ArrowDown'));
 let turn=+(k('KeyD')||k('ArrowRight'))-+(k('KeyA')||k('ArrowLeft'));
 const stick=state.stick,m=state.mouse;
 if(m&&!turn){
   if(profile.fixed){
     const cam=scene.rig.cam;
     const p=new T.Vector3((m.x/innerWidth)*2-1,1-m.y/innerHeight*2,.28).unproject(cam);
     const ray=p.sub(cam.position).normalize();
     const at=cam.position.clone().addScaledVector(ray,-cam.position.y/ray.y);
     const dx=at.x-g.car.x,dz=at.z-g.car.z;
     turn=clamp(wrap(Math.atan2(dz,dx)-g.car.a)*1.68,-1,1);gas=norm(dx,dz)>1.35?1:0;
   }else{
     const x=m.x/innerWidth-.5;
     turn=Math.sign(x)*clamp((Math.abs(x)-.044)*3.32);
     gas=m.y>innerHeight*.869?-1:1;
   }
 }else if(stick){
   const pad=hud.pad,x=(stick.x-pad.x)/pad.radius,y=(stick.y-pad.y)/pad.radius;
   if(profile.fixed&&x*x+y*y>.16){
      turn=clamp(wrap(Math.atan2(y,x)-g.car.a)*1.7,-1,1);gas=1;
   }else{
      // Let the thumb rest near centre without oscillating between lanes.
      const amount=clamp((Math.abs(x)-.21)/.79);
      turn=Math.sign(x)*amount*(.57+.43*amount);gas=1;
   }
   // A full steering input is possible before drifting. Different enter
   // and release thresholds stop a thumb on the rim toggling drift.
   stick.drifting=profile.fixed?Math.abs(turn)>.95:Math.abs(x)>(stick.drifting?.96:1.17);
 }
 if(!gas&&coast>0)gas=1;
 let aim;
 if(cursor){
   const cam=scene.rig.cam;
   const vec=new T.Vector3(cursor.x/innerWidth*2-1,1-cursor.y/innerHeight*2,.28).unproject(cam).sub(cam.position);
   if(vec.y<-.00001){
     const target=cam.position.clone().addScaledVector(vec,(.8-cam.position.y)/vec.y);
     if(norm(target.x-g.car.x,target.z-g.car.z)>1.5)aim=Math.atan2(target.z-g.car.z,target.x-g.car.x);
   }
 }
 const result={gas,turn,boost:pending,heldBoost:holdBoost||k('Space'),drift:k('ShiftLeft')||k('ShiftRight')||!!stick?.drifting,
   flip,pulse,power:powerKey,switchTarget,hook:k('KeyQ')||held||tapHook||!!cursor,aim};
 flip=pending=tapHook=pulse=powerKey=switchTarget=false;return result;
}
function resize(){
 if(!renderer||!hud)return;
 const w=innerWidth,h=innerHeight,cap=profile.low||quick?1.06e6:2.65e6;
 renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(cap/(w*h)),(profile.low||quick?1450:2210)/Math.max(w,h)));
 renderer.setSize(w,h,false);
 renderer.shadowMap.enabled=!(profile.low||quick);
 hud.resize();
}
function handle(e){
 if(e.kind==='gridbreak'&&e.source==='shield')g.shieldHit=g.t;
 if(e.kind==='board'||e.kind==='payday'&&g.stage===3){
   document.body.classList.add('sailing');
   fx.trails.reset();effects.slow=effects.stop=0;clear();
 }
 if(e.kind==='wreck')scene.wrecks.on(e,g,scene);
 fx.on(e,g);scene.street.on(e);hud.on(e,g);audio.play(e,g,scene.rig.viewAngle);
 const d=(g.car.x-e.x)**2+(g.car.z-e.z)**2;
 let mass=0;
 if(['launch','dent','armour','skyHit','slam'].includes(e.kind))mass=.9;
 else if(e.kind==='blast'||e.kind==='gate'||e.kind==='collapse')mass=.97;
 else if(['pulse','barricade','hurt','gridbreak','gridhit'].includes(e.kind))mass=.67;
 else if(e.kind==='wall'||e.kind==='land')mass=.43;
 else if(e.kind==='bump')mass=.26;
 else if(e.kind==='boost')mass=.33;
 else if(e.kind==='break'&&e.owned&&['cart','stand','melon'].includes(e.type))mass=.15;
 if(mass&&d<330){
    scene.rig.hit(mass*(1-clamp(d/440)));
    if(mass>.8&&d<113&&!profile.steady&&g.t-effects.impact>.45){
      effects.impact=g.t;effects.stop=state.touch?0:.031;effects.slow=state.touch?.032:.064;
    }
 }
}
function step(cmd){
   g.step(cmd);
   for(let e of g.clearEvents())handle(e);
   scene.wrecks.step(g,fx,audio);
   fx.step(g);
   if(Math.abs(g.car.speed)>1.3)state.lastMotion=g.t;
}
function advance(elapsed,autopilot){
  if(state.mode==='outro'){
    if(cutStep(g,fx,elapsed)){draw(0);finish(true)}
    return
  }
  if(state.mode!=='play')return;
  if(g.flyIn){
    const pressed=autopilot||pending||flip||pulse||powerKey||held||cursor||tapHook||state.stick||state.mouse||keys.size||!state.waitDrive||g.t>0;
    if(fly(g,elapsed,pressed)){audio.update(g,scene.rig.viewAngle);return}
  }
  if(state.waitDrive){
    if(autopilot||pending||flip||pulse||powerKey||held||cursor||tapHook||state.stick||state.mouse||keys.size){coast=0;state.waitDrive=false}
    else if(g.trial||g.demolition||g.stage!==1||g.t>=1.62){audio.update(g,scene.rig.viewAngle);return}
  }
  const freeze=Math.min(elapsed,effects.stop);
  effects.stop-=freeze;
  const stretch=Math.min(elapsed-freeze,effects.slow);effects.slow-=stretch;
  accumulator+=elapsed-freeze-stretch*.55;
  coast=Math.max(0,coast-elapsed);
  while(accumulator>=dt&&!g.done){
    step(autopilot?autopilot(g):input());accumulator-=dt;
    if(g.trial&&g.t>=g.trial.duration){backToShop();return}
    if(effects.stop>0){accumulator=0;break}
  }
  audio.update(g,scene.rig.viewAngle);
}
function draw(delta){
   if(state.mode==='picker'){
     if(selector.heroes)shop.render(renderer,nowTime,delta,shop.sampleCar,true);
     else showScene(delta);
   }else if(state.mode==='shop'){
     shop.render(renderer,nowTime,delta,shopPreview());
   }else{
     scene.render(g,quick||state.touch?{...profile,low:quick||profile.low,handheld:state.touch}:profile,delta,fx);
   }
   if(state.mode==='play'){
     const m=g.mission;
     const tag=action(m);
     $('target').hidden=!tag;
     showPower();
     $('flip').classList.toggle('cool',g.t<g.turnReady);
     if(lastHint!==tag){
       lastHint=tag;$('target').querySelector('b').textContent=tag;
       $('target').classList.toggle('offer',m.boat);
     }
   }
   if(!g.flyIn)hud.draw(g,scene.rig,state,delta);
}
let fpsSum=0,fpsCount=0;
function frame(now){
   frameHandle=requestAnimationFrame(frame);
   const elapsed=clamp((now-prevTime)/1000,0,.079);
   prevTime=now;
   if(!gate.hidden||document.hidden||state.mode==='boot')return;
   nowTime+=elapsed;
   if(state.mode==='modal'||state.mode==='guide')return;
   if(state.mode==='play'||state.mode==='outro'){
     advance(elapsed);
     if(g.t>1&&!quick&&!profile.low){
       fpsSum+=elapsed;fpsCount++;
       if(fpsCount>=84){
         if(fpsSum>3.56){quick=true;resize()}
         fpsSum=fpsCount=0;
       }
     }
   }
   draw(elapsed);
   if(state.mode==='play'&&g.done)finish();
}
function away(){
 clear();
 if(state.mode==='play'&&!g.done)pauseMenu();audio.halt();
}
window.addEventListener('resize',()=>{
 syncOrientation();
 resize();
 // setSize clears the drawing buffer. Repaint the paused and selector
 // views immediately, including during phone rotation.
 if(state.mode==='modal'||state.mode==='picker'||state.mode==='guide')draw(0);
});
window.addEventListener('blur',away);
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();prevTime=clock()});
view.addEventListener('webglcontextlost',e=>{
 e.preventDefault();away();$('bootText').textContent='画面暂时中断，等待设备恢复…';$('boot').style.setProperty('display','flex','important')
});
view.addEventListener('webglcontextrestored',()=>{$('boot').style.removeProperty('display');resize();draw(0)});
async function boot(){
 try{
    renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    hud=new Hud($('hud'));drawTitle($('logo'));resize();
    $('bootText').textContent='正在装车…';
    await new Promise(done=>requestAnimationFrame(done));
    scene=new WorldView(renderer);fx=new Impact(scene.scene);
    home();draw(0);
    prevTime=clock();frameHandle=requestAnimationFrame(frame);
    if(typeof __QA__!=='undefined'&&__QA__){
      window.nw={audio,get mapShot(){return mapShot},get g(){return g},get shop(){return shop},state,scene,fx,play,startShop,step,draw,advance,home,profile,renderer,finish,hud,postcard,
        get stats(){return {mode:state.mode,fast:quick,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,d:g.t,x:g.car.x,z:g.car.z,angle:g.car.a,heat:g.stars,hp:g.hp,payout:g.payout,earned:g.earned,done:g.done,boost:g.rush,jumps:g.jumps}},
        freeze(){cancelAnimationFrame(frameHandle)},resume(){prevTime=clock();frameHandle=requestAnimationFrame(frame)}};
    }
 }catch(error){
   console.error(error);currentMode('boot');
   $('bootText').textContent=renderer?'街区加载失败。请刷新页面重试。':'请用支持 WebGL 2 并开启硬件加速的浏览器打开。';
 }
}
portrait.addEventListener('change',syncOrientation);
syncOrientation();
boot();
