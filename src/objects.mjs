import {randomStream,roadX,roadZ,PI} from './drive.mjs';
import {solids} from './layout.mjs';

// Static body definitions. Dynamic state and instancing refer to the same IDs.
export const pads=[
 {x:55,z:8,label:'顺达车行'},
 {x:-68,z:-54,label:'西平码头'},
 {x:-64,z:57,label:'茶楼后巷'}
];
export const rampSize={half:3.46,width:2.71,rise:1.37};
export const jumps=[
 {x:-29,z:27,a:0},{x:75,z:-27,a:PI},{x:32,z:-53,a:-PI/2},
 {x:-96,z:-15,a:PI/2},{x:1,z:81,a:PI},{x:96,z:37,a:PI/2},
 {x:6,z:-81,a:0},{x:-35,z:55,a:PI/2}
];
// Only the metal launch plates fold, never the shared layout or the ferry apron.
export function freshRamps(map){
 return (map?.jumps||jumps).map((p,id)=>({...p,id,dx:Math.cos(p.a),dz:Math.sin(p.a),foldedAt:null,crushed:false}));
}
// radius, resistance, money, heat, local height
export const material={
 cone:[.27,.01,40,.34,.8],bollard:[.26,.031,75,.6,1],pole:[.31,.051,160,.93,5],
 box:[.85,.04,110,.9,1.43],barrel:[.53,.035,210,1.7,1.28],hydrant:[.37,.046,170,1,1.1],
 stand:[1.43,.07,380,2.1,2.78],cart:[1.36,.062,300,1.8,2.4],melon:[1.2,.05,240,1.5,1.36],
 fence:[1.11,.027,120,.8,1.43],bench:[1,.044,130,.86,.99],tree:[.51,.075,160,1.02,4.95],
 board:[.58,.016,70,.41,1.59],ice:[.84,.053,235,1.57,2.1],
 bottle:[.56,.018,90,.62,1.22],pot:[.54,.019,85,.62,1.53],barrier:[1.34,.039,150,.98,1.3],
};
export function objects(map){
 if(map?.props)return map.props.map((p,id)=>{
   const [r,drag,money,heat,h]=material[p.type];
   return {id,a:0,...p,r,drag,money,heat,h,broken:false};
 });
 let arr=[],seed=randomStream(5791);
 function put(type,x,z,a=0,force=false){
   const [r,drag,money,heat,h]=material[type];
   const close=(o,d)=>(x-o.x)**2+(z-o.z)**2<d*d;
   if(!force&&(solids.some(o=>Math.abs(x-o.x)<o.w/2+r+.21&&Math.abs(z-o.z)<o.d/2+r+.21)||
     arr.some(o=>close(o,(r+o.r)*1.03+.21))||pads.some(o=>close(o,4.62+r))||jumps.some(o=>close(o,4.17+r))))return;
   arr.push({id:arr.length,type,x,z,a,r,drag,money,heat,h,broken:false});
 }
 // The first turn. A runaway handcart and its produce block the inside lane.
 put('melon',-47.5,27.05,-.26);put('box',-46,29.25,.09);put('box',-44.33,28.27,-.09);
 put('cone',-49.15,28.77);put('cone',-47.92,29.85);
 put('cart',-47.8,31.91,.33);put('bottle',-45.46,31.31,-.3);
 put('stand',-51.46,20.69,.08);put('melon',-48.38,20.48,-.04);
 put('board',-54.12,21.38,.39);put('stand',-63.6,33.21,PI);
 put('barrier',-39,26.47,-1.51);put('cone',-40,28.86);put('cone',-40.48,24.63);
 put('stand',-10.6,26.8,.24);put('bottle',-12.07,24.95,.2);
 put('cart',-6.81,28.22,.02);put('barrel',-4.12,28.26);
 put('box',-3.47,26.41);put('fence',-1.2,27,-1.56);
 put('hydrant',-58,20.29);put('pole',-66.57,19.59);
 for(let s of [-1,1]){
  for(let i=0;i<4;i++){
    const x=s*(5.6+4.35*i);
    put(['stand','cart','stand','cart'][i],x,-5.37,(seed()-.5)*.28);
    put(['cart','melon','stand','melon'][i],x,5.42,PI+seed()*.21);
    put('bottle',x+s*2.23,-4.31);
    put('board',x-s*1.56,3.82,-.24);
  }
  for(let i=0;i<4;i++)put(i%2?'box':'barrel',64+s*3.33,-54+s*(i-1)*1.72,.23);
 }
 for(let [x,z] of [[-64,-54],[64,54],[64,-54]]){
  for(let i=-20;i<=20;i+=2.1)for(let side of [-1,1]){
    if(seed()>.78)continue;
    put(seed()<.21?'barrel':'box',x+i,z+side*(3.34-seed()*.55),seed()*.68-.34);
  }
  for(let s of [-1,1]){
    put('fence',x+s*17,z,-1.57);
    put('cone',x+s*18.32,z+1.55);put('cone',x+s*18.32,z-1.55);
  }
 }
 for(let ramp of jumps){
   for(let side of [-1,1])for(let f of [-2.62,0,2.62])put('cone',ramp.x+Math.cos(ramp.a)*f-Math.sin(ramp.a)*side*3.17,ramp.z+Math.sin(ramp.a)*f+Math.cos(ramp.a)*side*3.17,0,true);
 }
 for(let z of roadZ)for(let s of [-1,1]){
   let a=s>0?PI:0;
   for(let x of [-64,0,64])for(let i=0;i<8;i++){
     let q=x-19.5+i*5.57+seed()*.46;
     let kind=['tree','pole','pot','bench','hydrant','board','ice','bottle','cart','stand','melon','box'];
     if(seed()<.095&&i>0&&i<7)continue;
     const type=i===0?'pole':i===7?'tree':kind[Math.floor(seed()*kind.length)];
     put(type,q,z+s*(7+seed()*.6),a);
   }
 }
 for(let x of roadX)for(let s of [-1,1])for(let z of [-54,0,54]){
    const a=PI*.5*s;
    for(let i=-14;i<=14;i+=7){
      let t=['tree','ice','hydrant','bench','bollard','pot','box','cart','board','barrel'];
      put(i===-14?'pole':i===14?'tree':t[Math.floor(seed()*t.length)],x+s*7.25,z+i+seed()*.42,a);
    }
 }
 for(let [x,z,a] of [[32,20,0],[-25,-24,PI*.5],[95,3,0],[6,81,0],[66,-84,PI*.5],[-71,-24,1.57],[-3,51,0],[3,-26,PI*.5],[61,27,1.57],[-89,80,1.57]]){
    for(let i=-2;i<=2;i++){
      const h=i*1.94;
      put(i===0?'barrel':Math.abs(i)===1?'box':'cone',x+h*Math.cos(a),z+h*Math.sin(a),-a);
    }
 }
 return arr;
}
