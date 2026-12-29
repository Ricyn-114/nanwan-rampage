// The four long haul roads and the north and south truck circuits have
// generous shoulders. Keep the centreline of the pit clear for the chase.
const {PI}=Math;
const solids=[],props=[];
const districts=['西岩场','洗金厂','东岩场','西斜井','传送廊','东斜井','油料站','南运口','机修厂']
 .map((name,i)=>({x:(i%3-1)*102,z:(Math.floor(i/3)-1)*84,name}));
function block(kind,x,z,w,d,h,label=''){
 solids.push({kind,x,z,w,d,h,label,district:Math.round(z/84)*3+Math.round(x/102)+4});
}
for(const s of [-1,1]){
 for(const t of [-1,1]){
   const side=s===t;
   block('benchRock',117*s,75*t,21,40,side?14:9);
   block('warehouse',117*s,28*t,20,32,side?9:7,t<0?'破碎车间':'矿机检修');
   block('benchRock',75*s,78*t,21,32,side?9:16);
   block('tank',75*s,37*t,14,14,side?10:7);
   block('stack',75*s,17*t,20,10,5.1);
   block('stack',28*s,87*t,31,13,5.1);
   block('control',26*s,70*t,28,13,side?9:7,t<0?'矿运调度':'南湾矿业');
   block('benchRock',38*s,29*t,12,31,side?8:6);
   block('silo',19*s,30*t,14,14,side?17:14);
   block('tower',19*s,15*t,9,9,12);
 }
}
export const pillarSites=[[0,62],[-138,79],[-138,-79],[138,-79],[138,79]];
export const blastLanes=[-27,19,69];
const jumps=[[0,-44,1],[0,2,1],[-4,52,1],[-138,31,-1],[138,-29,1],
 [-96,-16,1],[96,16,-1],[-54,27,1]].map(([x,z,dir])=>({x,z,a:dir*PI/2}));
const pads=[[-138,21,'西井快修'],[138,-21,'东井快修'],[0,-108,'洗金厂快修']]
 .map(([x,z,label])=>({x,z,label}));
const sites=[
 [-96,54,'rush',0],[96,-54,'rush',0],[-54,-54,'rush',0],[54,54,'rush',0],
 [-138,-54,'shield',0],[138,54,'shield',0],[0,-74,'shield',0],[0,92,'shield',0],
 [-96,-108,'magnet',0],[96,108,'magnet',0],[-54,0,'magnet',0],[54,0,'magnet',0]
];
function put(type,x,z,a=0){
 if(jumps.concat(pads,pillarSites.map(([x,z])=>({x,z}))).some(p=>Math.hypot(x-p.x,z-p.z)<5.6))return;
 if(sites.some(([u,v])=>Math.hypot(x-u,z-v)<3.5))return;
 props.push({type,x,z,a});
}
for(const s of [-1,1]){
 for(const t of [-1,1]){
   for(const x of [12,42,68,83,109,125]){
     put('pole',s*x,98*t,t>0?PI:0);
     put('box',s*(x+2.3),98*t);
     put('cone',s*(x+4.2),98*t);
   }
   for(const z of [13,31,65,91]){
     put('barrier',131*s,z*t,PI/2);
     put('cone',131*s,(z+2.2)*t);
     put('barrel',131*s,(z-2.35)*t);
   }
   for(const x of [19,40,69,82,112,123]){
     put('box',s*x,t*8);
     put('box',s*(x+2),t*8);
     put('barrel',s*(x+4),t*8);
   }
   for(const x of [33,68,110]){
     put('hydrant',s*x,t*48);
     put('bollard',s*(x+2),t*48);
     put('cone',s*(x+4),t*48);
   }
   for(const z of [18,31,63,88]){
     put('pole',s*47,t*z);
     put('box',s*47,t*(z+2));
   }
 }
 for(const z of [-90,-60,-31,-18,13,26,40,71,87]){
   put('cone',s*9,z);put('barrier',s*9,z+2.4,PI/2);
 }
}
export const quarryMap={extent:[154,127],districts,solids,props,jumps,pads,sites};
