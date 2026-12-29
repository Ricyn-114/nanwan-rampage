// The runway and the north/south taxiway cross in the middle of the base.
// Service vehicles use the apron edges. Towers, shelters and parked aircraft
// have the same footprint here and in the renderer.
const solids=[];
function site(kind,x,z,w,d,h,a=0){
  solids.push({kind,x,z,w,d,h,a});
}
site('hangar',-65,-46,36,20,9);
site('bunker',-46,-65,10,11,4);
site('tower',-78,-67,7,7,14);
site('radar',-18,-47,10,12,15);
site('tank',-18,-66,9,9,6);
site('shelter',19,-53,9,32,5);
site('jet',51,-62,17,14,4,Math.PI);
site('jet',77,-62,17,14,4,Math.PI);
site('bunker',66,-41,29,9,4);
site('bunker',-69,42,33,10,4);
site('tank',-47,61,12,12,7);
site('tank',-79,64,10,10,6);
site('shelter',-17,54,11,34,5);
site('control',18,51,12,20,17);
site('tower',19,68,7,7,14);
site('hangar',63,61,43,21,10,Math.PI);
site('radar',78,40,10,10,15);
for(const s of [-1,1]){
  site('revetment',s*67,-17,39,3.4,2.55);
  site('revetment',s*66,17,32,3.4,2.55);
  site('tower',s*19,-17,6,6,13);
  site('bunker',s*19,17,10,6,3.7);
}
const districts=['一号机库','北雷达站','战备停机坪','跑道西端','九号跑道','跑道东端','燃料库','管制塔','二号机库']
  .map((name,i)=>({x:(i%3-1)*64,z:(Math.floor(i/3)-1)*54,name}));
const jumps=[
  [-54,-7,0],[54,7,Math.PI],[-32,-48,-Math.PI/2],[32,49,Math.PI/2],
  [9,-81,Math.PI],[-9,81,0],[96,-19,-Math.PI/2],[-96,19,Math.PI/2]
].map(([x,z,a])=>({x,z,a}));
const pads=[[-64,61,'油料补给'],[65,-50,'机场快修'],[0,38,'塔台快修'],[-3,-52,'北区补给']]
  .map(([x,z,label])=>({x,z,label}));
const sites=[
  [-86,-27,'shield',0],[-32,27,'rush',0],[33,-27,'magnet',0],[83,27,'shield',0],
  [-48,81,'magnet',0],[48,-81,'rush',0],[0,69,'shield',0],[0,-70,'magnet',0],
  [-95,-64,'rush',0],[95,63,'rush',0],[18,5,'rush',0],[-18,-5,'shield',0]
];
const props=[];
function put(type,x,z,a=0){props.push({type,x,z,a})}
for(const s of [-1,1]){
  for(let i=-4;i<=4;i++){
    put('cone',i*21,s*12.8);
    put('box',s*(89+i*.15),i*7+s*52);
  }
  for(const z of [-86,-21,21,86]){
    for(const x of [-75,-52,-11,11,52,75]){
      if(x*s>0)put('barrel',x,z);
      if(x*s>0)put('box',x+2*s,z,.28*s);
    }
  }
  for(const x of [-91,-37,37,91]){
    for(const z of [38,55,70])put(z===55?'barrel':'bollard',x,z*s);
  }
  for(const z of [-63,-44,46,64]){
    put('box',s*9,z);
    put('barrel',s*9,z+1.8);
  }
  for(let i=0;i<5;i++){
    put('cone',s*(21+i*2),s*33);
    put('fence',s*(40+i*2),s*33,0);
  }
}
export const baseMap={solids,districts,jumps,pads,sites,props};
