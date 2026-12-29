// Metres. Rail traffic occupies the open strip around z=0. The four
// inspection lanes pass between the long stacks at x=+/-64.
const solids=[],props=[];
const districts=['西关仓','北岸桥','冷链库','转运西站','铁路道口','转运东站','散货场','南岸桥','保税仓']
  .map((name,i)=>({x:(i%3-1)*64,z:(Math.floor(i/3)-1)*54,name}));
function block(kind,x,z,w,d,h,label=''){
  solids.push({kind,x,z,w,d,h,label,district:Math.round(z/54)*3+Math.round(x/64)+4});
}
const jobs=['西关一库','北港冷运','南湾散货','东区保税'];
for(const z of [-54,54])for(const x of [-64,64]){
  const s=Math.sign(x),k=(z>0?2:0)+(x>0?1:0);
  const roof=k===1||k===2;
  block('warehouse',x+s*15,z,16,34,roof?10:7.6,jobs[k]);
  block('stack',x-s*15,z-8.7,16,14.8,k%2?5.4:8.1);
  block('stack',x-s*15,z+8.7,16,14.8,k%2?8.1:5.4);
}
for(const s of [-1,1]){
  block('stack',s*17,-58,12.3,25.6,5.4);
  block('stack',s*17,58,12.3,25.6,8.1);
  block('stack',s*66,-14,38,8.3,5.4);
  block('stack',s*72,14,25,8.3,8.1);
  block('tower',s*46,14,10,10,14,'港调');
  block('stack',s*16,-14,12.4,8.4,5.4);
  block('stack',s*16,14,12.4,8.4,5.4);
}
const jumps=[[-32,13,-1],[32,-13,1],[-96,-13,1],[96,13,-1],[0,-14,1],[0,14,-1]]
  .map(([x,z,s])=>({x,z,a:s*Math.PI/2}));
const pads=[[-96,56,'西港快修'],[96,-56,'东港快修'],[0,40,'桥下快修']]
  .map(([x,z,label])=>({x,z,label}));
const sites=[
  [-64,-39,'rush',0],[64,39,'rush',0],[0,-40,'rush',0],
  [-64,69,'shield',0],[64,-69,'shield',0],[96,60,'shield',0],
  [32,48,'magnet',0],[-32,-48,'magnet',0],[-96,-62,'magnet',0]
];
const put=(type,x,z,a=0)=>props.push({type,x,z,a});
for(const s of [-1,1]){
  for(const x of [-64,64]){
    for(const t of [-1,1]){
      put('cone',x+t*4.5,s*35);
      put('bollard',x+t*5.1,s*71);
      put('box',x+t*5,s*44);
      put('box',x+t*5,s*46.2);
      put('barrel',x+t*5,s*64);
    }
    for(let j=-2;j<=2;j++)put(j===0?'barrel':j%2?'box':'cone',x+2*j,s*20);
  }
  for(const x of [-81,-52,-20,20,52,81]){
    put('pole',x,s*73.8);
    put('cone',x+1.1,s*74.4);
    put('box',x+2.6,s*74.25);
    put('box',x+4.6,s*74.25);
    put('hydrant',x,s*34);
  }
  for(const x of [-24,24]){
    put('barrier',x,s*26,Math.PI/2);
    put('cone',x+2,s*27);
    put('cone',x+4,s*27);
  }
  for(const x of [-8,8])for(const z of [47,49,68,70])put(z===47?'barrel':'box',x,s*z);
  for(const x of [-87,-41,-23,23,41,87]){
    put('bollard',x,s*6);
    put('cone',x+1.1,s*6);
  }
}
export const portMap={solids,districts,jumps,pads,sites,props};
