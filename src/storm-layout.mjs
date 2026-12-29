const solids=[],props=[];
const districts=['西堤灯塔','五号大坝','东闸泵站','风电场','潮汐电站','东堤油库','海防仓','南港栈桥','应急码头']
  .map((name,i)=>({name,x:(i%3-1)*107,z:(Math.floor(i/3)-1)*88}));
function add(kind,x,z,w,d,h,label=''){
  solids.push({kind,x,z,w,d,h,label,district:Math.round(z/88)*3+Math.round(x/107)+4});
}
// 22m two-way avenues between the plants. Three cross-quay shortcuts
// through each row, so drivers can cut inside the convoy at a hairpin.
for(const s of [-1,1]){
  add('control',s*110,-78,15,27,15,s<0?'西堤调度':'东闸泵站');
  add('tower',s*87,-78,12,12,23);
  add('warehouse',s*34,-86,40,11,8,'五号大坝');
  add('tank',s*19,-69,12,12,7);
  add('tank',s*49,-69,12,12,7);
  add('tank',s*109,-26,22,22,11);
  add('stack',s*85,-26,10,26,4.4);
  add('bunker',s*42,-26,25,28,9,'潮汐发电');
  add('stack',s*18,-26,12,22,5.8);
  add('tower',s*113,26,12,12,20);
  add('warehouse',s*90,26,20,29,7,s<0?'风机检修':'海堤应急');
  add('tank',s*44,26,20,20,9);
  add('tank',s*19,26,12,12,6);
  add('warehouse',s*109,78,20,28,10,s<0?'海防物资':'水上救援');
  add('stack',s*85,78,10,26,5.8);
  add('stack',s*49,78,12,24,4.4);
  add('control',s*21,78,18,26,12,s<0?'南湾港务':'海上消防');
}
const jumps=[[-93,52,0],[93,-52,2],[-68,28,-1],[68,-28,1],
             [-32,0,0],[32,0,2],[-141,-22,1],[141,22,-1]]
  .map(([x,z,q])=>({x,z,a:q*Math.PI/2}));
const pads=[[-68,0,'西堤快修'],[68,52,'东港快修'],[0,-104,'北闸快修']]
  .map(([x,z,label])=>({x,z,label}));
const sites=[[-75,104,'rush',0],[68,0,'rush',0],[-88,-104,'rush',0],[0,73,'rush',0],
  [-132,-54,'shield',0],[36,-52,'shield',0],[132,82,'shield',0],[-32,52,'shield',0],
  [83,104,'magnet',0],[0,27,'magnet',0],[-68,-52,'magnet',0],[132,-80,'magnet',0]];
const put=(type,x,z,a=0)=>props.push({type,x,z,a});
for(const z of [-104,-52,0,52,104])for(const x of [-100,-34,34,100]){
  for(const s of [-1,1]){
    put('pole',x-9*s,z+s*9.55,s>0?Math.PI:0);
    put('bollard',x-7*s,z+s*9.5);
    put('box',x+8*s,z+s*9.45);
    put('box',x+6*s,z+s*9.45,.1*s);
    put(z&&s*z>0?'barrel':'hydrant',x+4*s,z+s*9.22);
  }
}
for(const x of [-132,-68,0,68,132])for(const z of [-78,-26,26,78]){
  for(const s of [-1,1]){
    put('pole',x+9.3*s,z+7*s,s*Math.PI/2);
    put('cone',x+9*s,z+5*s);
    put('cone',x+9*s,z+3*s);
    put('barrier',x+9*s,z-6*s,Math.PI/2);
  }
}
for(const p of jumps)for(const s of [-1,1])for(const f of [-2.5,0,2.5])
  put('cone',p.x+Math.cos(p.a)*f-s*Math.sin(p.a)*3.3,p.z+Math.sin(p.a)*f+s*Math.cos(p.a)*3.3);
export const stormMap={extent:[154,127],solids,districts,jumps,pads,sites,props};
