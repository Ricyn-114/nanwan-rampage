import {ease,mix,clamp} from './drive.mjs';
import {chapters} from './chapters.mjs';
import {T} from './kit.mjs';

const titles=[null,'撞开运钞车，抢钱上船','撞车拿证，破闸劫列车','摧毁雷达，劫走移动金库','撞五根支柱，炸开金矿','劫装甲车，冲过三道水闸','抢钥匙，拖金柜扫三家金铺'];
const plans=[null,'撞开运钞车后，40 秒内开上渡轮。','追上运金车厢，撞断车钩，去岸桥装船。','拆掉两座雷达，击破金库车，夺金冲出跑道。'];
const el=globalThis.document?.getElementById('opening');
export function openShot(g,profile){
 const data=chapters[g.stage];
 g.flyIn={age:0,length:profile.steady?2.1:3.55};
 const prefix=g.demolition?'拆城':(g.manhunt?'四星通缉 · ':'')+'第 '+['','一','二','三','四','五','六'][g.stage]+' 关';
 el.querySelector('small').textContent=prefix+'　/　'+(g.repeat?'重玩实收 40% · 奖金照拿':data.place+'　'+data.time);
 el.querySelector('strong').textContent=data.name;
 el.querySelector('span').textContent=g.demolition?'撞穿 '+g.mission.quota+' 栋楼，去绿圈收钱':data.title||titles[g.stage];
 const aim=el.querySelector('i');aim.style.opacity=0;
 aim.dataset.label=g.demolition?'冲撞黄框':['','运钞车','金封车','防御雷达','爆破支柱','护卫车','押运车'][g.stage];
 el.style.opacity=0;el.hidden=false;
 document.body.classList.add('opening');
}
export function cut(g){
 if(g)g.flyIn=null;
 el.hidden=true;document.body.classList.remove('opening');
}
export function fly(g,delta,driving){
 const s=g.flyIn;
 if(!s)return false;
 s.age+=delta;
 if(driving||s.age>=s.length){cut(g);return false}
 const t=s.age/s.length;
 el.style.opacity=clamp(t/.08)*clamp((1-t)/.14);
 el.style.setProperty('--lift',(1-ease(t/.23))*12+'px');
 return true;
}
const pin=new T.Vector3();
const destination=new T.Vector3(),orient=new T.Quaternion();
export function openingCamera(g,cam,blocks){
 const s=g.flyIn;
 if(!s||g.profile.steady)return;
 const p=s.age/s.length,u=ease((p-.19)/.81),v=ease((p-.49)/.51);
 const c=g.car,t=g.mission.target;
 const ax=Math.cos(c.a),az=Math.sin(c.a),vertical=cam.aspect<1;
 const distance=Math.hypot(t.x-c.x,t.z-c.z);
 const focus=1-u;
 const x=mix(c.x,t.x,focus),z=mix(c.z,t.z,focus);
 const high=vertical?44:37;
 const height=mix(high,13,u)+Math.max(0,distance-74)*Math.sin(u*Math.PI)*.29,dist=mix(24,14,u),side=9*(1-u)**2;
 destination.copy(cam.position);orient.copy(cam.quaternion);
 cam.position.set(x-ax*dist-az*side,height,z-az*dist+ax*side);
 cam.lookAt(x+ax*1.8,1,z+az*1.8);
 cam.position.lerp(destination,v);cam.quaternion.slerp(orient,v);
 cam.fov=mix(vertical?57:43,cam.fov,v);
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 const mark=el.querySelector('i');
 pin.set(t.x,(t.y||0)+(g.stage===3?3.8:1.1),t.z).project(cam);
 mark.style.left=(1+pin.x)*50+'%';mark.style.top=(1-pin.y)*50+'%';
 mark.style.opacity=pin.z<1&&Math.abs(pin.x)<.88&&Math.abs(pin.y)<.75?clamp((.47-p)/.105):0;
 if(p<.55)for(const b of blocks)b.obj.visible=true;
}
export function pauseSheet(g,touch){
 const m=g.mission;
 const title=m.brief?.action||m.brief?.target||(m.boat?'开上渡轮':m.loot?'撞开装甲车':'撞开运钞车');
 const goal=g.demolition?(m.boat?'开进绿圈撤离，或加码再拆。':'撞塌 '+m.quota+' 栋楼后撤离，黄标双倍。'):
   g.stage===1?(m.boat?'冲破码头封锁，或走右侧跳台。':m.loot?'赶不上船就切回码头。':plans[1]):m.brief?.hint||plans[g.stage]||chapters[g.stage].goal;
 const lift=g.accessory==='piston';
 const keys=touch?[['左侧滑动','转向'],['冲撞','破障'],['拖钩','松手甩车'],[lift?'弹跳':'脉冲',lift?'跳起砸车':'解围']]:
   [['WASD','驾驶'],['空格','冲撞'],['按住 Q','松手甩车'],['E',lift?'跳起砸车':'脉冲'],['R',g.accessory==='sweep'?'掉头横扫':'掉头'],['Shift','漂移']];
 if(g.accessory==='skyhook')keys.push([touch?'捕空':'点按 Q','拽下飞机']);
 else keys.push([touch?'反拽':'点按 Q','黄圈反拽']);
 const air=g.heli.mark;
 const help=g.shock>0?'电击减速，冲撞或脉冲能挣脱。':
    air?.claw?(touch?'磁爪落下时点反拽。被吸住就冲撞。':'黄圈亮时按 Q 反拽。被吸住按空格挣脱。'):
    air?'绕开电网，冲撞穿网会恢复冲撞。':
    g.tank.activeShot?'坦克已锁定，赶快驶出红圈。':
    g.hp<=g.maxHp*6/14?'蓝色十字能修 25 点耐久，补满脉冲。':
    g.repeat?'重玩收四成，破坏奖照拿。'+(g.demolition?'加码突破纪录可拿全款。':'首次完成挑战可拿全款。'):'';
 const info=help?'<p class="assist">'+help+'</p>':'';
 if(g.power.def)keys.push([touch?g.power.label:'X',g.power.def.name]);
 if(m.brief?.toggle||!m.brief&&m.state==='escape'&&!m.double)keys.push([touch?'右上角':'B','换目标']);
 return '<div class="goal"><b>'+title+'</b><p>'+goal+'</p>'+info+'</div><div class="controls">'+keys.map(([key,name])=>'<span><kbd>'+key+'</kbd>'+name+'</span>').join('')+'</div>';
}
