import {PI,randomStream} from './drive.mjs';
import {material} from './objects.mjs';

const solids=[],props=[];
const districts=['万利坊','金器街','金行总店','永乐夜市','南湾戏院','东门食街','宝华里','霓虹金街','东升车房']
  .map((name,i)=>({name,x:(i%3-1)*106,z:(Math.floor(i/3)-1)*88}));

// The canopies belong to the individual shop blocks. The narrow alleys
// between them work as shortcuts, but a fast cart needs room to swing.
function shop(kind,x,z,w,d,h,label,skin){
  solids.push({kind,x,z,w,d,h,label,skin,district:4+3*Math.round(z/88)+Math.round(x/106)});
}
shop('shop',-113,-81,17,29,12,'万利金钻',1);
shop('hotel',-94,-81,16,29,24,'华都酒店',2);
shop('tea',-54,-81,23,30,15,'龙凤茶楼',0);
shop('shop',-21,-90,21,12,12,'光明钟表',3);
shop('fruit',-21,-73,21,12,6,'九记糖水',4);
shop('shop',22,-81,23,30,13,'百福药行',5);
shop('fruit',54,-90,22,12,6,'豪记鱼蛋',1);
shop('shop',54,-73,22,12,11,'老陈金器',0);
shop('shop',94,-81,16,30,18,'锦华金饰',2);
shop('shop',113,-81,17,30,15,'永昌金行',1);
shop('shop',148,-81,10,30,15,'永昌金行',1);
shop('fruit',-113,-28,16,34,7,'永乐花市',4);
shop('tea',-94,-28,16,34,14,'天香楼',2);
shop('shop',-53,-28,25,34,16,'福满金铺',1);
shop('shop',-21,-38,20,15,12,'奇迹电器',3);
shop('fruit',-21,-18,20,13,7,'牛杂大王',0);
shop('cinema',23,-28,25,34,17,'明星戏院',5);
shop('shop',53,-39,24,13,13,'新潮唱片',2);
shop('fruit',53,-18,24,13,8,'夜来香',3);
shop('hotel',95,-28,17,34,26,'东方宾馆',0);
shop('shop',114,-28,15,34,11,'飞鹰眼镜',4);
shop('shop',-115,28,14,34,14,'丽都舞厅',2);
shop('shop',-96,39,19,13,12,'宝利来',0);
shop('fruit',-96,18,19,13,8,'阿霞凉茶',3);
shop('fruit',-53,18,24,14,7,'杨记大排档',4);
shop('fruit',-53,39,24,13,8,'一品烧腊',0);
shop('shop',-21,28,21,34,15,'万象百货',2);
shop('cinema',24,28,27,34,19,'南湾戏院',0);
shop('shop',54,28,22,34,15,'彩虹发廊',5);
shop('fruit',94,28,16,34,8,'点心王',4);
shop('tea',114,28,15,34,13,'海鲜酒家',1);
shop('shop',-113,81,17,30,16,'宝华金铺',1);
shop('shop',-94,81,16,30,14,'得闲冰室',3);
shop('cinema',-54,81,23,30,20,'金街影城',2);
shop('fruit',-21,90,21,12,8,'仔记串烧',4);
shop('shop',-21,73,21,12,12,'小南照相馆',5);
shop('hotel',22,81,22,30,26,'港岛酒店',3);
shop('shop',54,90,22,12,13,'卡拉歌厅',0);
shop('fruit',54,73,22,12,7,'山水豆花',4);
shop('fruit',94,81,16,30,7,'阿雄沙煲',3);
shop('shop',113,81,17,30,12,'金城车品',2);
shop('shop',-148,28,10,31,16,'好梦公寓',0);
shop('shop',-148,-81,10,31,13,'南湾金库',1);
shop('fruit',148,28,10,31,8,'东门砂锅',3);

const jumps=[[-76,78,-1],[76,-78,1],[-38,0,0],[38,0,2],
  [0,-31,-1],[0,31,1],[76,85,-1],[-76,-85,1]]
  .map(([x,z,dir])=>({x,z,a:dir*PI/2}));
const pads=[[-132,52,'永乐快修'],[76,-4,'东门快修'],[0,95,'南门快修']]
  .map(([x,z,label])=>({x,z,label}));
const sites=[
  [-84,106,'rush',0],[132,-26,'rush',0],[-76,-55,'rush',0],[54,56,'rush',0],
  [-132,-32,'shield',0],[132,79,'shield',0],[-44,56,'shield',0],[0,-92,'shield',0],
  [-26,106,'magnet',0],[-95,0,'magnet',0],[46,-56,'magnet',0],[76,28,'magnet',0]
];
export const jeweller={x:132,z:-81,width:20};
export const garage={x:148,z:83,width:19};
// Offsets stop a brush against a wall from being a requirement for collection.
export const counters=[
  {x:-112,z:103,a:0,name:'宝华',radius:6.4},
  {x:95,z:-103,a:PI,name:'锦华',radius:5.8},
  {x:-54,z:-52,a:PI,name:'福满',radius:5.1},
  {x:-129,z:-81,a:-PI/2,name:'万利',radius:4.8}
];
const rng=randomStream(87123);
const reserved=[...pads,...jumps,...sites.map(([x,z])=>({x,z})),
  ...counters,jeweller,garage,{x:-132,z:106},{x:0,z:-106},{x:0,z:106}];
function put(type,x,z,a=0){
  const r=material[type][0];
  if(Math.abs(x)>153-r||Math.abs(z)>126-r)return;
  if(solids.some(b=>Math.abs(x-b.x)<b.w*.5+r+.42&&Math.abs(z-b.z)<b.d*.5+r+.42))return;
  if(reserved.some(p=>(x-p.x)**2+(z-p.z)**2<(r+(p.width?11:p.radius||4.72))**2))return;
  if(props.some(p=>(x-p.x)**2+(z-p.z)**2<(r+material[p.type][0]+.34)**2))return;
  props.push({type,x,z,a});
}
const stalls=['stand','melon','cart','ice','pot','bench','board','box','bottle','tree','hydrant'];
for(const b of solids){
  const side=Math.sign(b.z);
  const z=b.z+side*(b.d/2+2.15);
  const angle=side<0?PI:0;
  put('pole',b.x-b.w*.42,z,angle);
  for(let x=b.x-b.w*.26;x<=b.x+b.w*.42;x+=3.42)
    put(stalls[Math.floor(rng()*stalls.length)],x,z+rng()*.68-.34,angle+rng()*.35-.175);
  const s=Math.sign(b.x);
  for(let j=-1;j<=1;j++)
    put(stalls[Math.floor(rng()*stalls.length)],b.x+s*(b.w/2+2.15),b.z+j*4,s*PI/2);
}
for(const z of [-56,0,56])for(const x of [-114,-56,45,107]){
  const k=z===0?-1:1;
  for(let j=-2;j<=2;j++)put(j===0?'barrel':j%2?'box':'cone',x+1.92*j,z+k*5);
}
for(const x of [-132,-76,76,132])for(const z of [-70,-32,24,63]){
  const s=x>0?-1:1;
  put('barrier',x+s*5,z,PI/2);
  put('cone',x+s*4,z-2.21);
  put('box',x+s*4,z+2.28);
}
for(const p of jumps)for(const s of [-1,1])for(const f of [-2.58,0,2.58])
  put('cone',p.x+Math.cos(p.a)*f-s*Math.sin(p.a)*3.29,p.z+Math.sin(p.a)*f+s*Math.cos(p.a)*3.29);

export const neonMap={extent:[154,127],solids,districts,jumps,pads,sites,props};
