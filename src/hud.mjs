import {v} from './kit.mjs';
import {routeColor} from './guide.mjs';
import {PI,tau,clamp,wrap,randomStream,distance} from './drive.mjs';
import {warnings,levels} from './game.mjs';
import {projectedLoot} from './economy.mjs';
import {grabWindow,canPullDown} from './magnet.mjs';
import {trialTip} from './trial.mjs';
import {clear} from './paths.mjs';
const paper='#fff1cf',gold='#ffca32',coal='#121c1b',lime='#7ff1a6',blue='#67daed',coral='#ff8056';
const sans='"Microsoft YaHei","PingFang SC",system-ui,sans-serif',digits='Impact,"Arial Narrow","Microsoft YaHei",sans-serif';
const rng=randomStream(254);
const lines=Array.from({length:60},()=>[rng()*tau,rng(),.095+rng()*.21]);
let ctx,w,h,px,u,palm,small,left,top;
const money=amt=>amt.toLocaleString('en-US');
function begin(x,y,scale=1,a=0){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);if(a)ctx.rotate(a)}
function end(){ctx.restore()}
function txt(str,x,y,size,col=paper,align='left',face=sans,edge=0,thick=900){
  ctx.font=thick+' '+size+'px '+face;ctx.textAlign=align;ctx.textBaseline='middle';
  if(edge){ctx.lineJoin='round';ctx.lineWidth=edge;ctx.strokeStyle='#101816ea';ctx.strokeText(str,x,y)}
  ctx.fillStyle=col;ctx.fillText(str,x,y)
}
function big(num,x,y,size,col,align='left',edge=3){
  begin(x,y);ctx.transform(1,0,-.087,1,0,0);txt(num,0,0,size,col,align,digits,edge,600);end()
}
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function poly(c,...pts){
 ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
 ctx.closePath();ctx.fillStyle=c;ctx.fill()
}
function arc(x,y,r,a,b,c,l=0){
 ctx.beginPath();ctx.arc(x,y,r,a,b);
 if(l){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
}
function circle(x,y,r,c,edge=0){arc(x,y,r,0,tau,c,edge)}
function star(x,y,r,color){
 begin(x,y,r);ctx.beginPath();
 for(let i=0;i<10;i++){let a=PI*i/5-PI/2,R=i%2?.48:1;ctx.lineTo(R*Math.cos(a),R*Math.sin(a))}
 ctx.closePath();ctx.lineJoin='round';ctx.strokeStyle='#131a18e6';ctx.lineWidth=.25;ctx.stroke();ctx.fillStyle=color;ctx.fill();end();
}
function arrow(scale=1){
 begin(0,0,scale);poly(coal,0,-11,8,7,0,4,-8,7);poly(gold,0,-8,5,5,0,2,-5,5);end();
}
function bankMark(x,y,s){
 begin(x,y,s);
 poly('#462b13',-16,0,0,-16,16,0,0,16);
 poly(gold,-13,0,0,-13,13,0,0,13);
 txt('¥',0,.5,16,'#412b17','center','Arial');
 end()
}
const markerInk={blue,green:lime,gold,red:coral};
const ink='#0c1a1c';
const overlaps=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
const rect=(x,y,rx,ry)=>({l:x-rx,t:y-ry,r:x+rx,b:y+ry});
const freeSlot=(area,taken)=>area.l>4&&area.t>4&&area.r<w-4&&area.b<h-4&&!taken.some(b=>overlaps(area,b));
function objective(g,mark){
 const m=g.mission,p=m.target;
 if(m.brief?.action)return m.brief.action;
 if(g.demolition)return m.boat?'冲进撤离区':'撞穿这栋楼';
 if(!m.brief)return m.boat?'冲上渡轮':m.followSecond?'撞开装甲车':'撞开运钞车';
 if(g.stage===2&&m.real){
   if(m.phase==='hunt')return m.known?'撞金封车拿证':'靠近'+p.name;
   if(m.phase==='crane')return '开进'+p.name;
   if(m.phase==='train')return '拦截金车厢';
   if(m.phase==='gates')return '撞开闸门';
 }
 if(g.stage===3){
   if(m.phase==='boss')return mark?.name.endsWith('侧锁')?'撞'+mark.name:p.armor<=6?'打断金库车':'撞碎外甲';
   if(m.phase==='defense')return '撞掉'+(mark?.name||'雷达');
   if(m.phase==='loot')return '压过金箱';
   if(m.phase==='gate')return '撞开闸门';
   if(m.phase==='runway')return '冲出基地';
 }
 return m.brief.target||mark?.name||'前往目标';
}
// Position the point of the arrow on the roof or the highlighted wall.
// A route to a wall ends in the street, 3 m short of the actual facade.
function projectTarget(cam,p,height){
 const ndc=v(p.x,(p.y||0)+height,p.z).project(cam);
 return {x:w*(.5+.5*ndc.x),y:h*(.5-.5*ndc.y),front:Math.abs(ndc.z)<=1};
}
function pointer(x,y,dx,dy,k,tone){
 begin(x,y,k,Math.atan2(dy,dx)-PI/2);
 ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle=ink;
 poly(tone,-10,-40,10,-40,10,-25,22,-25,0,0,-22,-25,-10,-25);ctx.stroke();ctx.fill();
 poly('#ffffff8a',-10,-40,10,-40,10,-36,-10,-36);
 poly('#0a18222e',0,-2,19,-24,0,-19,-19,-24);
 end();
}
// Return the sign centre and the tip. Try the space above a visible target
// first, then its flanks. For an off-screen bearing slide along the edge,
// keeping the arrow angle independent of where the label fits.
function placePin(at,heading,rx,ry,k,taken){
 const size=46*k,pad=5*k;
 function slot(x,y,dx,dy){
   const d=Math.min(rx/Math.abs(dx),ry/Math.abs(dy))+size;
   const tx=x+dx*d,ty=y+dy*d;
   const area=rect(x,y,rx+pad,ry+pad);
   const shaft=rect(tx-dx*size/2,ty-dy*size/2,26*k,26*k);
   return {x,y,tx,ty,dx,dy,area,shaft};
 }
 const fits=s=>freeSlot(s.area,taken)&&freeSlot(s.shaft,taken);
 if(at){
   for(const [dx,dy] of [[0,1],[1,0],[-1,0],[.8,.6],[-.8,.6],[.8,-.6],[-.8,-.6],[0,-1]]){
     const d=Math.min(rx/Math.abs(dx),ry/Math.abs(dy))+size;
     const s=slot(at.x-dx*(d+at.rx),at.y-dy*(d+at.ry),dx,dy);
     if(fits(s))return s;
   }
 }
 const dx=Math.sin(heading),dy=-Math.cos(heading);
 const base=slot(0,0,dx,dy);
 const l=10-Math.min(base.area.l,base.shaft.l,base.tx-pad),r=w-10-Math.max(base.area.r,base.shaft.r,base.tx+pad);
 const t=10-Math.min(base.area.t,base.shaft.t,base.ty-pad),b=h-10-Math.max(base.area.b,base.shaft.b,base.ty+pad);
 const x0=w*.5,y0=h*.44;
 const reach=Math.min((dx>0?r-x0:x0-l)/Math.abs(dx),(dy>0?b-y0:y0-t)/Math.abs(dy));
 const x=clamp(x0+reach*dx,l,r),y=clamp(y0+reach*dy,t,b);
 // The nearest unobstructed position touches an edge of a reserved
 // region. Search those boundaries instead of walking the screen in pixels.
 const ideal=slot(x,y,dx,dy);
 if(fits(ideal))return ideal;
 const xs=[x,l,r],ys=[y,t,b];
 for(const obstacle of taken){
   xs.push(obstacle.l-(w-r),obstacle.r+l);
   ys.push(obstacle.t-(h-b),obstacle.b+t);
 }
 let best=ideal,score=Infinity;
 for(const nx of xs)for(const ny of ys){
   if(nx<l||nx>r||ny<t||ny>b)continue;
   const cost=(nx-x)**2+(ny-y)**2+Math.max(0,(x0-nx)*dx)*w;
   if(cost>=score)continue;
   const s=slot(nx,ny,dx,dy);
   if(fits(s)){best=s;score=cost}
 }
 // On short portrait screens the banner and steering pads can leave
 // no full slot. Keep the objective clear of the health bar and map.
 if(palm&&score===Infinity){
   const floor=Math.max(...taken.filter(a=>a.t===0).map(a=>a.b),0);
   return slot(x,Math.min(b,floor+t),dx,dy);
 }
 return best;
}
function missionMarkers(g,rig,nav,taken){
 const m=g.mission,p=m.target;
 if(!p||p===g.car)return;
 const markers=m.brief?.markers||[],primary=markers.find(o=>o.body===p);
 const lock=g.stage===3&&m.phase==='boss'&&markers.find(o=>o.name?.endsWith('侧锁'));
 const mark=lock||primary,body=mark?.body||p;
 const wall=g.demolition&&!m.boat;
 const aim=wall?{...body,[body.axis]:body[body.axis]-body.s*2.44}:body;
 const high=lock?1.4:wall?2.5:p.width?4:p===m.boss?4.8:p.job?2.9:m.boat?.9:2.4;
 const cam=rig.cam,at=projectTarget(cam,aim,high*.55),roof=projectTarget(cam,aim,high);
 at.ry=Math.max(8,at.y-roof.y+6);
 at.rx=Math.max(13,at.ry*1.2);
 const visible=clear(g.car,p,.03);
 const anchor=visible&&at.front&&at.x>6&&at.x<w-6&&at.y>6&&at.y<h-6?at:null;
 const heading=visible?wrap(Math.atan2(aim.z-g.car.z,aim.x-g.car.x)-rig.viewAngle):nav.heading;
 const tone=routeColor(m);
 const title=objective(g,mark);
 const hp=primary?.hp??p.armor,max=primary?.max??p.full;
 const armor=max>0&&hp!=null;
 // Reserve enough space for a 3-digit distance so crossing 100 m never
 // makes a marker hop sideways.
 const k=(palm||small)?.75:Math.max(.82,u);
 const size=Math.min(22,146/title.length);
 ctx.font='900 '+size+'px '+sans;
 const width=ctx.measureText(title).width+26;
 const dWidth=palm&&anchor?0:72,rx=(width+dWidth)/2,ry=armor?25:20;
 const pin=placePin(anchor,heading,rx*k,ry*k,k,taken);
 taken.push(pin.area,pin.shaft);
 const bob=g.profile.steady?0:1.8*Math.sin(g.t*4.8);
 pointer(pin.tx+pin.dx*bob*k,pin.ty+pin.dy*bob*k,pin.dx,pin.dy,k,tone);
 begin(pin.x,pin.y,k);
 const right=rx-dWidth-(dWidth?0:4),bottom=armor?ry-11:ry-3;
 poly(ink,-rx+4,-ry,rx+4,-ry,rx-4,ry,-rx-4,ry);
 poly(tone,-rx+7,-ry+3,right+4,-ry+3,right-2,bottom,-rx+1,bottom);
 txt(title,-dWidth*.5+2,(bottom-ry+3)*.5,size,ink,'center');
 const meters=Math.round(visible?distance(g.car,aim):nav.total);
 if(dWidth)txt(meters+'m',rx-dWidth/2,0,17,paper,'center','Arial',0,700);
 if(armor){
   const segment=(width-4)/max;
   for(let i=0;i<max;i++)box(-rx+1+i*segment,ry-8,segment-3,5,i<hp?p.immune>0?paper:tone:'#485659');
 }
 end();
 // Secondary labels never push the active objective out of its slot.
 for(const other of markers){
   const b=other.body;
   if(other===primary||other===mark||b.active===false||b.alive===false||distance(g.car,b)>64||!clear(g.car,b,.05))continue;
   const pt=projectTarget(cam,b,b.width?5.4:3.5);
   if(!pt.front)continue;
   const s=Math.max(.82,k),half=(other.name.length*8+11);
   const bounds=rect(pt.x,pt.y-16*s,half*s+6,20*s);
   if(!freeSlot(bounds,taken))continue;
   taken.push(bounds);
   begin(pt.x,pt.y,s);
   const co=markerInk[other.tone]||paper;
   poly('#0b191bee',-half+3,-32,half+3,-32,half-2,-5,5,-5,0,0,-5,-5,-half-2,-5);
   txt(other.name,0,-19,16,co,'center');
   if(other.max)box(-half,-7,2*half*other.hp/other.max,3,co);
   end();
 }
}
function home(){
 const tint=palm?ctx.createLinearGradient(0,0,0,h):ctx.createLinearGradient(0,0,w,0);
 if(palm){
   tint.addColorStop(0,'#14202086');tint.addColorStop(.38,'#18232100');tint.addColorStop(.57,'#09171700');tint.addColorStop(1,'#081817d4');
 }else{
   tint.addColorStop(0,'#0e191ac9');tint.addColorStop(.21,'#151c1c77');tint.addColorStop(.49,'#131d1a00');tint.addColorStop(1,'#14130d00')
 }
 box(0,0,w,h,tint);
 const bottom=ctx.createLinearGradient(0,h*.81,0,h);bottom.addColorStop(0,'#141a1600');bottom.addColorStop(1,'#0b1515ad');box(0,h*.81,w,h*.19,bottom);
}
const supplyStyle={shield:['护盾','#66c6ff',8],rush:['连冲','#ff9b49',7],magnet:['磁钩','#63dfb8',10]};
function crateIcon(type,x,y,k){
 begin(x,y,k);
 const tone=supplyStyle[type][1];
 box(-8,-8,16,16,'#0c1b1d');box(-6.8,-6.8,13.6,13.6,tone);
 if(type==='shield'){
    poly(coal,0,-5,4,-3,3,2,0,5,-3,2,-4,-3)
 }else if(type==='rush'){
    for(const i of [-4,1])poly(coal,i,-4,i+2,-4,i+5,0,i+2,4,i,4,i+3,0);
 }else{
    ctx.beginPath();ctx.moveTo(-3,-4);ctx.lineTo(-3,0);ctx.arc(0,0,3,PI,0,true);ctx.lineTo(3,-4);
    ctx.lineWidth=2.5;ctx.strokeStyle=coal;ctx.stroke();
 }
 end()
}
function minimap(g,a,hand,taken){
 const upper=palm||hand;
 const s=palm?clamp(w*.244,78,119):hand?clamp(h*.219,72,152):clamp(166*u,78,258);
 const x=upper?w-s/2-left:left+s/2,y=upper?top+(palm?49:Math.max(42,51*u))+s/2:h-s/2-Math.max(24*u,13);
 taken.push(upper?{l:x-s*.5-6,t:0,r:w,b:y+s*.5+6}:{l:0,t:y-s*.5-31*u,r:x+s*.5+6,b:h});
 begin(x,y,s/160);
 const cut=11;
 ctx.beginPath();ctx.moveTo(-80,-80+cut);ctx.lineTo(-80+cut,-80);ctx.lineTo(80,-80);ctx.lineTo(80,80-cut);ctx.lineTo(80-cut,80);ctx.lineTo(-80,80);ctx.closePath();
 ctx.lineWidth=8;ctx.strokeStyle='#0b1514db';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#faf3d1b0';ctx.stroke();ctx.clip();
 box(-80,-80,160,160,'#185557de');
 const [X,Z]=g.map.extent||[107,92];
 const c=g.car,k=1.06/Math.max(X/107,Z/92);
 begin(0,0,k,-PI/2-a);ctx.translate(-c.x,-c.z);
 box(-X,-Z,2*X,2*Z,'#a29b89');box(2-X,2-Z,2*X-4,2*Z-4,'#596660');
 if(g.stage===2&&g.mission.train){
   box(-106,-3.1,212,6.2,'#2d383b');
   for(const b of g.mission.train)if(Math.abs(b.x)<108)box(b.x-b.w/2,-2.5,b.w,5,b.gold?gold:b.express?'#58bcfe':'#b45c45');
   for(const b of g.mission.gates||[])if(!b.broken)box(b.x-b.w/2,b.z-b.d/2,b.w,b.d,'#ff6e3d');
 }else if(g.stage===3){
   box(-107,-12,214,24,'#394957');box(-9,-92,18,184,'#394957');
   for(let i=-102;i<106;i+=11)box(i,-.7,5.2,1.4,'#9caaa5');
 }
 for(let b of g.solids){
    box(b.x-b.w/2-1,b.z-b.d/2-1,b.w+2,b.d+2,'#a49f8d');
    box(b.x-b.w/2,b.z-b.d/2,b.w,b.d,'#1b3231')
 }
 for(let p of g.ramps){
   if(p.foldedAt!==null)continue;
   begin(p.x,p.z,1,p.a);
   poly('#ffcd46',-3,-3,4,0,-3,3);end()
 }
 const m=g.mission,t=m.target;
 ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(c.x,c.z);for(let p of m.route.slice(1))ctx.lineTo(p.x,p.z);
 ctx.strokeStyle=coal;ctx.lineWidth=5.4;ctx.stroke();
 ctx.strokeStyle=routeColor(m);ctx.lineWidth=3.5;ctx.stroke();
 for(const p of g.supplies.items)if(!p.spent){
    begin(p.x,p.z,1,a+PI/2);crateIcon(p.type,0,0,palm?.8:.74);end();
 }
 for(let p of m.stations){
   if(p.spent)continue;
   begin(p.x,p.z,1,a+PI/2);
   circle(0,0,6,'#11332e');box(-4.3,-1.4,8.6,2.8,blue);box(-1.4,-4.3,2.8,8.6,blue);end()
 }
 if(g.heli.active&&g.heli.mark&&!g.skyhook.split){
   const h=g.heli;
   begin(h.x,h.z,1,a+PI/2);
   circle(0,0,7,coal);box(-4.5,-1,9,2,coral);box(-1,-4.5,2,9,coral);
   circle(0,0,2.6,g.heli.mark.claw?gold:blue);end();
 }
 if(m.loot&&g.stage===1&&!g.demolition){
   begin(-105,-27,1,a+PI/2);
   circle(0,0,8,lime);txt('船',0,.6,11,coal,'center');end();
 }
 if(m.brief)for(const {body:b,tone} of m.brief.markers||[]){
   const active=b===t,co=active?routeColor(m):markerInk[tone]||gold;
   if(active)circle(b.x,b.z,8.7,paper,1.8);
   begin(b.x,b.z,1,a+PI/2);poly(co,0,-7,7,0,0,7,-7,0);
   if(b.width)txt('¥',0,0,10,coal,'center');end()
 }
 for(let b of g.cars){
   if(!b.active||!b.alive||b===c)continue;
   if(b.job&&m.brief)continue;
   if(b.job){begin(b.x,b.z,1,a+PI/2);bankMark(0,0,.71);end();continue}
   if(b.kind==='car'){box(b.x-1,b.z-1,2,2,'#dad3ba');continue}
   circle(b.x,b.z,b.kind==='tank'?6.7:4.18,'#112521');
   if(b.kind==='tank'){
     box(b.x-4.2,b.z-4.2,8.4,8.4,'#ff5d32');circle(b.x,b.z,1.9,'#fff3d0')
   }else circle(b.x,b.z,3.11,Math.sin(g.t*10+b.id)>0?'#ff5344':'#67b9ff')
 }
 end();
 circle(0,0,11.72,'#fef3bd4d');
 begin(0,0,1,c.a-a);arrow(upper?1.38:1.12);end();
 const d=distance(c,t),delta=wrap(Math.atan2(t.z-c.z,t.x-c.x)-a);
 if(d*k>70){
   const dy=-Math.cos(delta),dx=Math.sin(delta),v=68/Math.max(Math.abs(dx),Math.abs(dy));
   begin(dx*v,dy*v,1,delta);poly(routeColor(m),0,-9,-6,1,6,1);end()
 }
 end();
 if(!upper){
   begin(x,y-s*.5-16*u,Math.max(u,.76));
   txt(g.current.name,0,0,16,paper,'center',sans,4);end()
 }
}
function guidance(m,c,view){
 const pts=m.route.slice(1);
 const ix=pts.findIndex(o=>distance(c,o)>4.6);
 const next=ix<0?m.target:pts[ix],beyond=ix<0?null:pts[ix+1];
 const a=Math.atan2(next.z-c.z,next.x-c.x),gap=wrap(a-c.a);
 let total=0,prev=c;
 for(let p of pts){total+=distance(p,prev);prev=p}
 const bend=beyond?wrap(Math.atan2(beyond.z-next.z,beyond.x-next.x)-a):0;
 const near=distance(c,next);
 const upcoming=near<21&&Math.abs(bend)>.66&&Math.abs(gap)<.42;
 return {gap,total,heading:wrap(a-view),bend,upcoming,near};
}
// Only show a closing off-screen vehicle with an unobstructed approach.
// A wind-up gets the stronger chevrons instead. Ignore wrecks, passing
// traffic, distant sirens and cars the player has already pulled away from.
function blindSide(g,rig){
 const c=g.car;
 let target=null,soonest=1.95;
 for(const b of g.cops){
   if(!b.active||!b.alive||b.retiring||b===g.tow||b.split||b.stun>0||b.y>.79)continue;
   const dx=b.x-c.x,dz=b.z-c.z,range=Math.hypot(dx,dz);
   if(range<4||range>22)continue;
   const ax=c.vx-b.vx,az=c.vz-b.vz,closing=(dx*ax+dz*az)/range;
   if(closing<2.1)continue;
   const time=(range-3.6)/closing;
   if(time>soonest||Math.abs(dx*az-dz*ax)*time/range>6.2)continue;
   const p=projectTarget(rig.cam,b,1);
   if(p.front&&p.x>9&&p.x<w-9&&p.y>12&&p.y<h-16||!clear(c,b,.46))continue;
   target=b;soonest=time;
 }
 if(!target)return;
 return {angle:Math.atan2(target.z-c.z,target.x-c.x)-rig.viewAngle,soonest};
}
// Relative bearing is in camera space so a telegraph from behind the
// driver also works when looking north in the overhead camera.
function incoming(g,rig,point,scale,touch){
 if(!point.front||!g.stars)return;
 let best=Infinity,ram;
 for(const b of g.cops){
   if(!b.active||!b.alive||b.retiring||b.ramUntil<=g.t||!(b.ramWindup||b.ramBoost))continue;
   const d=distance(b,g.car);
   if(d>30||d>=best||!clear(g.car,b,.34))continue;
   best=d;ram=b;
 }
 const claw=g.heli.mark?.claw?g.heli.mark:null;
 const approaching=!ram&&!claw&&blindSide(g,rig);
 if(!ram&&!claw&&!approaching)return;
 const k=clamp(scale,.64,1.82);
 const radius=clamp(h*(g.profile.fixed?.078:.127),palm?56:47,128);
 if(approaching){
   const {angle:a,soonest:t}=approaching,r=radius+3;
   begin(point.x+Math.sin(a)*r,point.y-Math.cos(a)*r*.836,Math.max(.89,k),a);
   ctx.globalAlpha=clamp((1.95-t)*3,.25,1);
   poly(coal,-18,-6,18,-6,18,4,6,4,0,11,-6,4,-18,4);
   box(-15,-3,14,5,'#56bcff');box(1,-3,14,5,'#ff5949');
   poly(t<.7?coral:paper,-4,3,4,3,0,8);
   end();
 }
 if(ram){
   const a=Math.atan2(ram.z-g.car.z,ram.x-g.car.x)-rig.viewAngle;
   const x=point.x+Math.sin(a)*radius,y=point.y-Math.cos(a)*radius*.84;
   const tone=ram.ramWindup>0?'#ffac52':'#ff593c';
   begin(x,y,k,a);
   ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle=coal;
   for(const v of [0,10]){
     poly(tone,-15,v-2,0,v+5,15,v-2,15,v+5,0,v+13,-15,v+5);
     ctx.stroke();ctx.fill();
   }
   end();
 }
 if(claw){
   const lit=grabWindow(g),t=lit?1-(claw.age-claw.warn)/(claw.counter-claw.warn):
     claw.age<claw.warn?claw.age/claw.warn:1-(claw.age-claw.counter)/(claw.release-claw.counter);
   const tone=lit?gold:coral;
   const x=point.x,y=point.y-radius*.7;
   begin(x,y,k);
   const radius2=20;
   circle(0,0,radius2+1,coal);circle(0,0,radius2,'#4d4737',4.5);
   arc(0,0,radius2,-PI/2,-PI/2+clamp(t)*tau,tone,4.5);
   txt(lit?touch?'拽':'Q':'!',0,.25,22,tone,'center',touch?sans:digits);
   end();
 }
}
function dashboard(g,taken,tools){
 const m=g.mission,brief=m.brief,timed=brief?brief.timer:!!m.loot;
 const u0=palm?clamp((tools.l-left-3)/225,.51,.86):Math.max(.73,u);
 const x=left+3,y=top;
 const critical=g.hp<=g.maxHp*6/14;
 const color=critical?'#ff654b':lime;
 begin(x,y,u0);
 poly('#0c1a1cf5',3,0,225,0,219,70,-4,70);
 poly(m.boat?lime:gold,3,0,9,0,5,41,-1,41);
 const label=brief?.target?.match(/\d+\/\d+|×/)?brief.target:m.loot?'车上':'目标';
 const value='¥ '+money(projectedLoot(g));
 const split=Math.max(65,Math.min(104,18+label.length*14.5));
 txt(label,13,22,Math.min(18,(split-18)/label.length),m.boat?lime:gold);
 ctx.font='600 32px '+digits;
 big(value,208,21,32*Math.min(1,(208-split)/ctx.measureText(value).width),paper,'right',0);
 box(7,41,201,1,'#395154');
 begin(5,44);ctx.transform(1,0,-.10,1,0,0);
 box(10,3,5,15,critical?color:paper);box(5,8,15,5,critical?color:paper);
 for(let i=0;i<14;i++){
    const part=clamp(14*g.hp/g.maxHp-i);
    box(27+i*13,5,10.5,12,'#405153');
    if(part>0)box(27+i*13,5,10.5*part,12,color)
 }
 end();
 end();
 let bottom=y+70*u0;
 const compact=small||palm;
 const clockWidth=165;
 if(timed){
    const cx=compact?x:x+237*u0,cy=compact?bottom+4:y;
    begin(cx,cy,u0);
    poly('#0c1a1cf5',2,0,clockWidth,0,clockWidth-4,41,-3,41);
    const warn=m.left<11,heading=brief?.timerLabel||'开船';
    txt(heading,11,21,Math.min(17,45/heading.length),warn?coral:gold);
    big(Math.max(0,m.left).toFixed(1),130,20,29,warn?coral:paper,'right',0);
    txt('秒',136,21,16,paper);
    end();
    if(compact)bottom+=4+41*u0;
    else taken.push({l:cx-7,t:0,r:cx+clockWidth*u0+4,b:cy+41*u0+5});
 }
 if(g.stars){
    const cx=compact?x:x+237*u0,cy=compact?bottom+5:y+(timed?47*u0:0);
    begin(cx,cy,u0);
    const escaping=g.hidden>.35,level=g.stars,critical=level>=5;
    const heat=level===6?1:clamp((g.heat-levels[level-1])/(levels[level]-levels[level-1]));
    const tone=escaping?lime:level===6?'#ff6b4c':level>=4?'#ff9959':gold;
    const tall=!compact||palm&&h>=570||escaping;
    poly('#0d191cf2',1,0,166,0,162,tall?53:35,-3,tall?53:35);
    for(let i=0;i<6;i++){
      const x=i*26.1+16;
      star(x,14,12.1,i<level?tone:'#515859');
      if(i===level&&!escaping&&heat>.025){
        ctx.save();ctx.beginPath();ctx.rect(x-13,0,26*heat,28);ctx.clip();
        star(x,14,12.1,tone);ctx.restore()
      }
    }
    const fill=escaping?g.escape:heat;
    box(5,28,151,3,'#495255');box(5,28,151*fill,3,tone);
    if(tall){
      const h=g.heli,heli=h.active&&!h.leaving&&!g.skyhook.split,armoured=g.tank.active&&g.tank.alive&&!g.tank.retiring;
      const ram=g.cops.some(b=>b.active&&b.alive&&!b.retiring&&b.ramUntil>g.t&&(b.ramWindup||b.ramBoost));
      const status=escaping?(g.t-g.activity>=1.66?'给油脱身':'正在脱身'):h.mark?.claw?'磁爪来袭':h.mark?.phase==='live'?'电网放电':h.mark?'电网锁定':
        armoured&&g.tank.activeShot?'坦克开炮':ram?'警车冲撞':g.skyhook.phase==='clear'?'空中安全':
        level===3&&!heli?'空中增援':level===4&&!armoured?'装甲增援':level===3?'直升机追击':warnings[level];
      txt(status,7,42,15,escaping?lime:critical?coral:paper,'left',sans,0,800);
      const threats=g.enemies.filter(b=>b.active&&b.alive&&!b.retiring&&b!==g.tow&&distance(g.car,b)<33).length;
      const counter=escaping?(6.5-g.hidden).toFixed(1)+' 秒':g.skyhook.phase==='clear'?Math.ceil(g.skyhook.wait)+' 秒':threats?'近处 '+threats:'';
      if(counter)txt(counter,153,42,14,escaping?lime:paper,'right',sans,0,700);
    }
    end();
    if(compact)bottom+=5+(tall?53:35)*u0;
    else taken.push({l:cx-5,t:cy-5,r:cx+170*u0,b:cy+58*u0});
 }
 const active=Object.keys(supplyStyle).filter(k=>g.supplies[k]>0);
 const combo=!g.demolition&&g.timer>0&&g.streak>1&&(!compact||!active.length);
 const job=g.bounty;
 bottom+=7;
 if(g.demolition){
   const isOn=m.burstLeft>0,ready=m.charge===4,hot=isOn||ready;
   begin(x,bottom,u0);
   poly('#0c1a1cf0',1,0,203,0,199,34,-2,34);
   const tone=isOn?'#ff854d':ready?gold:'#6fe8dc';
   txt(isOn?'冲锋':ready?'冲撞发动':'蓄力',9,17,16,hot?tone:paper);
   const offset=ready?86:53;
   const wide=isOn?94:(188-offset);
   if(isOn){
     box(offset,10,wide,13,coal);box(offset,10,wide*clamp(m.burstLeft/4.5),13,tone);
     big(m.burstLeft.toFixed(1),188,16,21,paper,'right',0);
   }else for(let i=0;i<4;i++){
     const len=(wide-12)/4;
     box(offset+(len+4)*i,10,len,14,i<m.charge?tone:'#445454');
   }
   if(!isOn&&m.chain>0&&g.t<m.lastBreach+4)box(0,33,199*(1-(g.t-m.lastBreach)/4),3,gold);
   end();bottom+=39*u0;
 }
 if(combo){
   begin(x,bottom,u0);
   big(g.streak,0,16,34,g.multiplier>=2?gold:paper,'left',4);
   txt(g.multiplier>1?'连撞  ×'+g.multiplier.toFixed(1):'连撞',String(g.streak).length*20+6,17,17,paper,'left',sans,4);
   if(!compact)txt('奖金 +'+money(g.salvage),0,57,16,gold,'left',sans,4);
   box(0,36,126,6,coal);box(0,36,126*clamp(g.timer/3.4),5,gold);
   end();bottom+=(compact?42:72)*u0;
 }
 if(active.length){
   begin(x,bottom,u0);
   active.forEach((type,i)=>{
     const seconds=g.supplies[type],[name,tone,total]=supplyStyle[type];
     const dx=compact?i*60:0,dy=compact?14:14+i*34;
     box(dx,dy-14,compact?58:125,29,'#12201ffa');
     crateIcon(type,dx+14,dy,1.22);
     if(!compact)txt(name,30,dy,16,paper);
     txt(compact?Math.ceil(seconds)+'s':seconds.toFixed(1)+'s',dx+(compact?55:116),dy,16,tone,'right');
     box(dx,dy+13,(compact?58:125)*clamp(seconds/(total+(type==='shield'?g.profile.screen:0))),2,tone);
   });end();bottom+=(compact?30:34*active.length)*u0;
 }else if(job&&!job.paid&&!combo){
    const progress=Math.min(job.goal,g[job.stat]);
    begin(x,bottom,u0);
    poly('#10211fec',1,0,217,0,214,32,-2,32);
    txt(job.title+' '+progress+'/'+job.goal+job.unit,10,16,16,paper);
    txt('送'+job.name,205,16,16,blue,'right');
    box(-2,30,216*progress/job.goal,2,blue);
    end();bottom+=32*u0;
 }
 taken.push({l:0,t:0,r:x+226*u0+4,b:bottom+3});
}
function speed(g,burst,hand){
 const [x,y,rad]=burst;
 if(!hand&&!small){
   begin(x,y-106*u,u);
   big(Math.abs(Math.round(g.car.speed*3.6)),0,0,48,g.shock?blue:paper,'center',4);
   txt('km/h',0,28,15,paper,'center','Arial',3);end();
 }
 begin(x,y,rad/55);
 const ready=g.wait<=0,j=clamp(1-g.wait/g.boostDelay);
 if(ready)circle(0,0,55,'#ffdb4888',3);
 circle(0,0,52,'#101817f0');circle(0,0,46,ready?gold:'#5c635c',6);
 if(!ready)arc(0,0,46,-PI/2,-PI/2+tau*j,gold,6);
 circle(0,0,39.5,g.rush>0?'#1d898b':ready?'#dd5723':'#26332f');
 if(ready||g.rush>0){
   for(let i of [-9,8])poly('#fff4d4',i-14,3,i+1,-16,i+16,3,i+6,3,i+1,-3,i-5,3);
   txt(g.supplies.rush?'连冲':'冲撞',0,19,17,paper,'center',sans);
 }else{
   big(g.wait.toFixed(1),0,-5,31,paper,'center',1);
   txt('蓄力',0,19,14,paper,'center')
 }
 if(!hand&&!small)txt('空格',0,70,17,paper,'center',sans,4);
 end()
}
function tag(text,x,y,sz,color=paper,lim=w*.9){
 ctx.font='900 '+sz+'px '+sans;
 const width=ctx.measureText(text).width+sz*1.9;
 begin(x,y,Math.min(1,lim/width));
 const l=width*.5,d=sz*1.04;
 poly('#121b19e6',-l+6,-d,l+6,-d,l-5,d,-l-5,d);
 poly(color===paper?gold:color,-l+6,-d,-l+12,-d,-l+1,d,-l-5,d);
 txt(text,0,0,sz,color,'center');end();
}
function rim(g,profile,touch){
 const hurt=profile.flash&&!g.shock?clamp(1-(g.t-g.lastDamage)*2.12)*.72:0;
 if(g.shock>0&&profile.flash){
    const wash=ctx.createRadialGradient(w/2,h/2,.2*h,w/2,h/2,.59*Math.max(w,h));
    wash.addColorStop(0,'#00cfff00');wash.addColorStop(.6,'#42c6ff10');
    wash.addColorStop(1,'rgba(89,191,255,'+clamp(g.shock*3)*.51+')');box(0,0,w,h,wash);
 }
 if(hurt>0){
    let v=ctx.createRadialGradient(w/2,h/2,.21*h,w/2,h/2,.59*Math.max(w,h));
    v.addColorStop(0,'#be251300');v.addColorStop(.71,'rgba(215,50,21,'+hurt*.49+')');v.addColorStop(1,'rgba(198,38,20,'+hurt+')');box(0,0,w,h,v);
 }
 if(g.rush>.03&&!profile.steady){
    const power=clamp(g.rush*2.2)*(touch?.46:1);
    ctx.save();ctx.translate(w*.5,h*.49);ctx.scale(w,h);
    ctx.strokeStyle='rgba(242,255,234,'+.47*power+')';ctx.lineWidth=.00165;
    ctx.beginPath();
    for(const [ang,phase,len] of lines){
      const x=Math.cos(ang),y=Math.sin(ang),i=.382+((phase+g.t*1.16)%.33);
      ctx.moveTo(x*i,y*i);ctx.lineTo(x*(i+len),y*(i+len));
    }
    ctx.stroke();ctx.restore()
 }
}
export class Hud{
 constructor(surface){
   this.canvas=surface;ctx=surface.getContext('2d');this.resize();this.reset()
 }
 reset(){
   this.floats=[];this.toast=null;this.payday=null;this.lastScore=-10;this.eye=0;this.burstAt=-3
 }
 resize(){
   this.toolKey=null;
   w=innerWidth;h=innerHeight;palm=w<=h;small=h<530||w<730;
   px=Math.min(2100/w,2,devicePixelRatio||1);
   this.canvas.width=Math.round(w*px);this.canvas.height=Math.round(h*px);
   u=clamp(Math.min(w/1280,h/720),.675,2.05);
   left=palm?14:Math.max(17,w*.0225);top=Math.max(10,h*.028);
   // The renderer and pointer handler share one fixed centre. Keep the
   // stick above the U-turn button even on a phone with a home indicator.
   const flip=getComputedStyle(document.getElementById('flip'));
   const radius=clamp(h*.146,48,66);
   const edge=(parseFloat(flip.bottom)||0)+(parseFloat(flip.height)||46);
   this.pad={x:Math.max(clamp(w*.14,89,155),(parseFloat(flip.left)||0)+44),
     y:h-Math.max(edge+radius+12,clamp(h*.355,120,180)),radius};
   const r=palm?Math.min(46,w*.112):small?36:Math.max(40,51*u);
   this.burst=[w-left-r-4,h-r-(small||palm?Math.max(21,h*.039):54*u),r];
   this.hook=document.getElementById('winch');this.pulse=document.getElementById('pulse');
   const [x,y]=this.burst;
   const b=r*.71;
   for(const [index,button] of [this.hook,this.pulse,document.getElementById('power')].entries()){
     const xx=index===2?x-(palm?2.44:1.9)*r:index?(palm?x-b:x-r*3.56):x-r*1.96;
     const yy=index===2?y-(palm?1.98:2.03)*r:index?(palm?y-r*2.07:y-r*.69):y+(palm?0:r*.06);
     Object.assign(button.style,{left:xx-b+'px',top:yy-b+'px',width:b*2+'px',height:b*2+'px'});
     button.style.setProperty('--sz',Math.max(11,b*.394)+'px');
   }
   const el=document.getElementById('burst');
   Object.assign(el.style,{left:this.burst[0]-r+'px',top:this.burst[1]-r+'px',width:r*2+'px',height:r*2+'px'});
 }
 on(e,g){
   if(e.kind==='score'){
     if(g.trial||!e.amount)return;
     if(!e.title&&e.amount<95)return;
     if(e.t-this.lastScore<.17&&this.floats.length){
       const f=this.floats.at(-1);f.amount+=e.amount;
       if(e.title)f.title=e.title;
     }else{
       this.floats.push({...e,life:0,side:(this.floats.length%2?-1:1)});
       this.lastScore=e.t;
     }
   }else if(e.kind==='escape')this.callout('甩开追兵了');
   else if(e.kind==='skyHit')this.callout('击落直升机 · 10 秒空中安全');
   else if(e.kind==='clawEnd'){
     const info={jump:'跃过磁爪',rush:'磁索挣断！冲撞恢复',shield:'护盾弹开磁爪',jammer:'干扰机弹开磁爪',hit:'磁爪拖车 · 耐久受损',cover:'躲开磁爪'};
     this.callout(info[e.reason]);
   }
   else if(e.kind==='vanAlert'&&g.stage===1&&(e.job===1||g.mission.followSecond))this.callout(e.job===2?'装甲车在加速':'运钞车在加速');
   else if(e.kind==='notice')this.toast={words:e.title,life:0,color:gold,priority:true};
   else if(e.kind==='lowHealth')this.callout('耐久告急！找蓝色十字快修');
   else if(e.kind==='slam'&&!e.reason)this.callout('落地重击！');
   else if(e.kind==='refill'&&!e.reason)this.callout('飞跃落地，冲撞已恢复');
   else if(e.kind==='extend')this.callout('连撞续冲 +0.5 秒');
   else if(e.kind==='payday'){this.payday={value:e.value,life:0};this.toast=null}
   else if(e.kind==='stunt')this.toast={words:e.title,life:0,color:gold};
   else if(e.kind==='dent')this.toast={words:'坦克破甲，再撞一下！',life:0,color:gold};
   else if(e.kind==='hookMiss')this.callout('靠近车辆，出现蓝框再挂钩');
   else if(e.kind==='pulse')this.callout('脉冲释放，蓝色十字可补充');
   else if(e.kind==='repair')this.callout(e.gain?'耐久 +'+e.gain+' · 脉冲补满':'快修完成，脉冲已充能');
   else if(e.kind==='supply')this.callout(e.type==='shield'?'护盾生效，8 秒免伤':e.type==='rush'?'按住冲撞，连冲 7 秒':'磁钩生效，冷却 0.4 秒');
   else if(e.kind==='gridbreak')this.callout(e.source==='jammer'?'干扰机挡下了一次电击':e.source==='shield'?'护盾挡住了电网':'冲破电网，冲撞已恢复！');
   else if(e.kind==='gridhit')this.toast=null;
   else if(e.kind==='discharge')this.callout('摆脱电网！');
   else if(e.kind==='gridcop')this.callout('电网掀翻了警车！');
   else if(e.kind==='guide')this.callout(e.boat?'改道西平码头':'追装甲车，别错过船');
   else if(e.kind==='armour')this.toast={words:'破甲！还剩 '+e.left+' 格',life:0,color:gold};
   else if(e.kind==='slow')this.callout('冲撞或脉冲能破路障');
   else if(e.kind==='boost')this.burstAt=e.t;
 }
 callout(words,life=0){this.toast={words,life,color:paper}}

 clear(){ctx.setTransform(px,0,0,px,0,0);ctx.clearRect(0,0,w,h)}
 ending(g,profile,touch){
    const o=g.ending,t=o.age;
    const enter=clamp(t*5),bar=h*(palm?.114:.074)*enter;
    box(0,0,w,bar,'#0b1314');box(0,h-bar,w,bar,'#0b1314');
    if(g.done==='caught'&&!o.steady&&profile.flash){
       for(const side of [0,1]){
         const glow=ctx.createLinearGradient(side*w,0,(side?.64:.36)*w,0);
         const color=side?'42,124,238':'231,49,26';
         glow.addColorStop(0,'rgba('+color+','+enter*(.24+.14*Math.cos(t*10+side*PI))+')');
         glow.addColorStop(1,'rgba('+color+',0)');
         box(0,bar,w,h-2*bar,glow)
       }
    }
    if(t<.19)return;
    const v=clamp((t-.19)*5.7);
    const size=palm?31:clamp(46*u,26,74);
    const title=o.miss?'船开了':g.label;
    begin(w*.5,h-bar-1.34*size+(o.steady?0:(1-v)*18));ctx.globalAlpha=v;
    txt(title,0,0,size,paper,'center',sans,6);
    box(-1.41*size,.76*size,2.82*size,4,o.miss?gold:coral);
    end();
    txt(touch?'轻触跳过':'空格跳过',w*.5,h-bar/2,clamp(14*u,11,21),'#d1d0c0','center',sans,0,600);
 }

 draw(g,rig,state,delta){
    const {profile,touch,stick,mode}=state;
    this.clear();
    if(mode==='outro'){this.ending(g,profile,touch);return}
    if(state.clean||mode==='shop')return;
    if(mode==='home'){home();return}
    if(mode!=='play')return;
    const c=g.car,cam=rig.cam;
    const m=g.mission;
    if(m.state==='sail'||g.done)return;
    const counter=grabWindow(g),skyReady=canPullDown(g);
    const specialLift=g.accessory==='piston',liftWait=Math.max(0,g.rig.ready-g.t);
    this.hook.classList.toggle('locked',skyReady||!!g.winch.target);
    this.hook.classList.toggle('sky',skyReady);
    this.hook.classList.toggle('counter',counter);
    this.hook.ariaLabel=counter?'反拽直升机':skyReady?'捕空索，拽下直升机':'按住拖钩，松手甩车';
    this.hook.title=skyReady?'按 Q 拽下直升机':'按住 Q 拖拽，松手甩车';
    this.hook.classList.toggle('hauling',!!g.tow);
    this.hook.classList.toggle('spent',!skyReady&&g.winch.wait>0);
    this.pulse.classList.toggle('spent',!m.emp&&(!specialLift||liftWait>0));
    this.pulse.ariaLabel=specialLift?'液压弹跳和电磁脉冲':'电磁脉冲';
    this.pulse.title=specialLift?'按 E 起跳，冷却时可再按放脉冲':'按 E 释放脉冲';
    const textOn=(el,text)=>{const s=el.querySelector('span');if(s.textContent!==text)s.textContent=text};
    textOn(this.hook,counter?'反拽':skyReady?'捕空':g.tow?'松手':g.winch.wait>0?g.winch.wait.toFixed(1):'拖钩');
    textOn(this.pulse,specialLift&&liftWait===0?'弹跳':specialLift&&!m.emp?liftWait.toFixed(1):m.emp>1?'脉冲×2':m.emp?'脉冲':'耗尽');
    rim(g,profile,touch);
    if(g.trial){
      const k=palm?.8:Math.max(.72,u);
      begin(left+2,top+5,k);
      txt('试车  ·  '+g.trial.name,0,11,20,gold,'left',sans,4);
      txt('掀翻 '+g.copsHit+' 辆    '+Math.ceil(g.trial.duration-g.t)+' 秒',0,41,18,paper,'left',sans,4);
      end();
      const hint=state.waitDrive||g.t<1.5&&!g.copsHit&&!g.rig.launched&&g.skyhook.phase==='idle'&&!g.flick?
        trialTip(g,touch):g.skyhook.phase==='pull'?'抓住了！':g.skyDowns&&g.t<2.6?'直升机迫降！':g.rig.launched?'落地会震开附近的车':g.copsHit>=2&&g.t<3?'一口气掀翻 '+g.copsHit+' 辆！':'';
      if(hint)tag(hint,w/2,palm?h*.255:h*.22,palm?15:Math.max(14,19*u),gold,palm?w*.98:w*.66);
    }else{
    const taken=[];
    minimap(g,rig.viewAngle,touch,taken);
    const target=document.getElementById('target');
    const toolKey=target.textContent+target.hidden+touch;
    if(toolKey!==this.toolKey){
      this.toolKey=toolKey;
      const bar=document.getElementById('tools').getBoundingClientRect();
      this.tools={l:bar.left-8,t:0,r:w,b:bar.bottom+7};
    }
    taken.push(this.tools);
    dashboard(g,taken,this.tools);
    const nav=guidance(m,c,rig.viewAngle),{gap}=nav;
    const co=routeColor(m);
    if(this.toast){this.toast.life+=delta;if(this.toast.life>1.77)this.toast=null}
    if(this.payday){this.payday.life+=delta;if(this.payday.life>1.93)this.payday=null}
    const danger=g.tank.active&&g.tank.activeShot;
    const hel=g.heli.active&&g.heli.mark;
    const claw=hel?.claw&&hel;
    const net=hel&&!claw&&!hel.hit&&(hel.phase!=='live'||distance(hel,c)<17);
    const skyHint=touch?'点捕空，把直升机拽下来！':'按 Q，把直升机拽下来！';
    const warning=danger&&distance(danger,c)<10?'炮弹落点，马上冲出去！':!net?'':skyReady?skyHint:g.supplies.shield?'护盾可穿过电网':
       g.spareJammer?'干扰机会挡下电击':hel.phase==='track'?'直升机正在瞄准':m.emp?
       (touch?'电网！点脉冲或冲撞':'电网！按 E 或空格突围'):
       (touch?'绕开电网，或点冲撞':'躲开电网，或按空格冲过');
    const tool=touch?'点冲撞':'按空格',stuck=Math.abs(c.speed)<1&&g.t-state.lastMotion>1.22;
    const turnAround=touch?'点「掉头」':'按 R 掉头';
    const ahead=m.boat?'渡轮':m.followSecond?'装甲车':'运钞车';
    const aimed=g.winch.target?.job&&!m.boat;
    const atPier=g.stage===1&&m.state==='escape'&&c.x<-62&&Math.abs(c.z+27)<9&&Math.cos(c.a)<-.54;
    let msg='',color=paper;
    if(state.waitDrive){
      const start=touch?'按住摇杆开车':'按住 W 加速';
      msg=g.demolition?tool+'，黄标双倍':g.stage===1?start+'，靠近后'+tool:g.stage===2&&m.real?start+'，撞金封车拿证':start+'，跟着路标走';color=gold
    }
    else if(g.shock>0){
      const tip=g.wait<=.15?tool+'挣脱':m.emp?(touch?'点脉冲解电':'按 E 解电'):'保持方向';
      msg='电击减速 '+g.shock.toFixed(1)+' 秒 · '+tip;color=blue
    }
    else if(claw){
      if(counter){msg=touch?'点「反拽」击落飞机！':'按 Q · 反拽直升机！';color=gold}
      else if(skyReady){msg=skyHint;color=blue}
      else if(claw.phase==='drag'){
        msg=g.wait<.22?tool+'挣脱磁爪':m.emp?(touch?'点脉冲断索':'按 E 断开磁索'):'拐进街角甩掉磁索';color=coral
      }else{msg=g.tow?'松开拖钩，准备反拽':touch?'磁爪靠近 · 亮黄点反拽':'磁爪靠近 · 亮黄按 Q';color=coral}
    }
    else if(g.captured>.13){msg='被围！'+(m.emp?(touch?'放脉冲':'按 E'):tool)+'突围  '+(4.5*(1-g.captured)).toFixed(1);color=coral}
    else if(m.brief?.titleHint){msg=m.brief.titleHint;color=m.shot||m.intercept?coral:gold}
    else if(warning){msg=net&&specialLift&&liftWait===0?(touch?'点弹跳，越过电网':'按 E，跳过电网'):warning;color=warning===skyHint?blue:coral}
    else if(this.toast?.priority){msg=this.toast.words;color=this.toast.color}
    else if(g.flick)msg='';
    else if(this.payday&&this.payday.life<1.36){msg=m.brief?m.brief.hint:m.double?'两车到手，赶去码头':'钱到手了，40 秒内登船';color=gold}
    else if(g.skyhook.phase==='cast'||g.skyhook.phase==='pull'){msg='抓住了！';color=blue}
    else if(m.brief){
      if(g.demolition&&nav.total<10&&!m.boat&&g.wait<.28)msg=tool+'，撞穿它！';
      else if(stuck&&g.t>2)msg=touch?'点「掉头」脱困':'按 R 掉头，或按 S 倒车';
      else if(!g.profile.fixed&&Math.abs(gap)>2.34&&g.t>=g.turnReady&&nav.total>8){msg=turnAround+'，跟箭头走';color=co}
      else if(g.tow&&!m.loot){msg=g.wait<.28?tool+'撞它！':'松开拖钩，拉它一把';color=blue}
      else if(this.toast&&this.toast.color!==gold){msg=this.toast.words;color=this.toast.color}
      else if(!touch&&!g.profile.fixed&&nav.upcoming&&nav.near>5){msg=Math.round(nav.near)+' 米后'+(nav.bend>0?'右转':'左转');color=co}
      else{msg=(touch&&m.brief.touchHint)||m.brief.hint;color=co}
    }
    else if(g.tow){msg=g.tow.job?(g.profile.tow>=3&&g.winch.charge===1?'松开拖钩，撕掉两格甲！':g.wait<.28?tool+'撞它！':'松开拖钩，拽掉一格护甲'):'松手甩车，砸向黄框';color=blue}
    else if(atPier){
      const gate=m.blocks.filter(o=>!o.broken&&o.x<c.x&&Math.abs(c.z-o.z)<5);
      const pulse=m.emp&&gate.some(b=>distance(c,b)<15);
      msg=pulse?(touch?'点脉冲，震开路障':'按 E，震开路障'):gate.length&&g.wait<.28&&g.rush===0?
        tool+'冲破路障':'沿绿色跳板开上船';
      color=lime
    }
    else if(skyReady&&m.boat&&g.heli.timer<.74){msg=skyHint;color=blue}
    else if(stuck&&g.t>2)msg=touch?'点「掉头」脱困':'按 R 掉头，或按 S 倒车';
    else if(!m.boat&&nav.total<13&&Math.abs(gap)<.76&&g.wait<.28&&!g.rush){msg=tool+'，撞'+ahead+'！';color=gold}
    else if(aimed&&skyReady){msg=skyHint;color=blue}
    else if(aimed){msg=touch?'按住拖钩拉近它':'按住 Q，拉近'+ahead;color=blue}
    else if(!g.profile.fixed&&Math.abs(gap)>2.34&&g.t>=g.turnReady){msg=turnAround+'，'+(m.boat?'去码头':'追'+ahead);color=co}
    else if(specialLift&&liftWait>2.6&&m.emp&&g.rig.launched)msg=touch?'再点脉冲，可震开追兵':'再按 E，可放脉冲';
    else if(this.toast&&this.toast.color!==gold){msg=!touch&&this.toast.words==='按住冲撞，连冲 7 秒'?'按住空格，连冲 7 秒':this.toast.words;color=this.toast.color}
    else if(m.followSecond&&m.left<16){msg=touch?'快点「去码头」！':'按 G 切回码头！';color=coral}
    else if(!touch&&!g.profile.fixed&&Math.abs(gap)>.84&&nav.total>7){
       msg=(gap>0?'按 D 右转':'按 A 左转')+(m.boat?'，跟绿箭头走':'，追'+ahead);color=co
    }
    else if(!m.loot&&g.t<2.6){msg=touch?'':'直冲跳台，追上运钞车';color=gold}
    else if(!touch&&!g.profile.fixed&&nav.upcoming){
       msg=Math.round(nav.near)+' 米后'+(nav.bend>0?'右转':'左转');color=co
    }
    else if(m.boat&&g.t-m.firstAt<4.8){msg='跟绿箭头，开上渡轮';color=lime}
    else if(this.toast){msg=this.toast.words;color=this.toast.color}
    else if(!m.loot&&g.t<(touch?5:9)){msg=touch?'靠近运钞车再点冲撞':'靠近运钞车再按空格';color=gold}
    else if(!touch&&m.emp&&g.t>16&&g.t%17<2.5&&g.stars>2)msg=touch?'脉冲可以震开追兵':'按 E 放脉冲，震开追兵';
    const [bx,by,r]=this.burst;
    taken.push({l:bx-(palm?3.25:4.36)*r,t:by-(g.profile.power?2.9:palm?2.87:1.5)*r,r:w,b:h});
    if(touch){
      taken.push({l:0,t:h-66,r:Math.min(194,w*.48),b:h});
      const {x,y,radius}=this.pad;
      taken.push(rect(x,y,radius+6,radius+6));
    }
    if(msg){
      const size=palm?16:Math.max(14,19*u);
      const y=palm?(h<736?h*.43:Math.min(h*.73,h-201)):h-(small?30:53*u);
      const limit=palm?w*.935:Math.max(w*.32,Math.min(w*.49,w-430+Math.max(0,720-h)*.13));
      tag(msg,w*.5,y,size,color,limit);
      taken.push(rect(w*.5,y,limit/2+5,size*1.12));
    }
    const carPoint=projectTarget(cam,c,1);
    taken.push(rect(carPoint.x,carPoint.y,h*.086,h*.124));
    missionMarkers(g,rig,nav,taken);
    incoming(g,rig,carPoint,u,touch);
    for(const f of this.floats){
      f.life+=delta;
      if(f.life>=1)continue;
      if(f.x0===undefined){
        const point=projectTarget(cam,f,1.8);
        f.x0=clamp(point.x,w*.18,w*.82);
        f.y0=clamp(point.y,h*.375,h*.725);
        if(Math.abs(f.x0-w*.5)>w*.09)f.side=f.x0>w*.5?1:-1;
        if(Math.abs(f.x0-w*.5)<w*.07)f.x0=w*.5+f.side*Math.max(w*.058,u*66);
      }
      const s=Math.max(.73,u)*(1+.22*clamp(1-f.life*5));
      const x=clamp(f.x0+f.side*(18+f.life*47)*u,62*s,w-62*s);
      const y=f.y0-88*u*f.life,showTitle=f.title&&f.title!==this.toast?.words;
      const bounds=rect(x,y+(showTitle?9*s:0),Math.max(42,(showTitle?f.title.length:0)*8)*s,(showTitle?26:17)*s);
      if(!freeSlot(bounds,taken))continue;
      taken.push(bounds);
      begin(x,y,s);
      ctx.globalAlpha=clamp((1-f.life)*4.4);
      big('+'+f.amount,0,0,26,gold,'center',3.5);
      if(showTitle)txt(f.title,0,23,16,paper,'center',sans,4);
      end()
    }
    this.floats=this.floats.filter(f=>f.life<1);
    }
    speed(g,this.burst,touch);
    if(touch){
      const {x,y,radius:r}=this.pad;
      begin(x,y,r/49);
      circle(0,0,49,stick?'#122022ac':'#0b171b77');
      circle(0,0,48,'#101b20a8',4);
      circle(0,0,48,stick?gold:'#fff4d8cc',1.8);
      poly('#fff1d4df',-44,0,-36,-5,-36,5);poly('#fff1d4df',44,0,36,-5,36,5);
      const dx=stick?(stick.x-x):0,dy=stick?(stick.y-y):0,s=30/Math.max(r,Math.hypot(dx,dy));
      circle(dx*s,dy*s,20,stick?gold:'#fff1dad1');circle(dx*s,dy*s,21,coal,2);
      end()
    }
 }
}
