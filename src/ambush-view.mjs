import {Model,T,canvas,tex,words,PI} from './kit.mjs';
import {clamp} from './drive.mjs';
import {skid} from './ambush.mjs';

// A hinged steel loading skid with a row of inlaid, westbound chevrons.
function loadingSkid(){
  const m=new Model(),{half:h,width:w,rise:y}=skid;
  const length=Math.hypot(2*h,y),slope=Math.atan2(y,2*h);
  for(const s of [-1,1]){
    const z=s*w;
    m.face([[h,0,z],[-h,0,z],[-h,y,z]],'#1a4346',true);
    for(let i=0;i<4;i++){
      const x=-h+i*1.54;
      m.pipe([x,.08,z],[x,y*(1-i*.21),z],.075,'#ffc24b',5);
    }
    m.box(-h,y*.4,s*(w-.25),.28,y*.82,.38,'#293d43');
  }
  m.box(-h,y/2,0,.18,y,w*2,'#143236');
  m.at(0,y/2,0,[0,0,-slope],()=>{
    m.box(0,-.06,0,length,.14,2*w,'#047c80');
    for(const s of [-1,1]){
      m.glow(0,.049,s*(w-.35),length,.04,.15,'#49ffe2');
      m.box(0,.085,s*(w-.085),length,.19,.19,'#ffb42b');
      for(let i=0;i<8;i++)m.box(length/2-.28-i*.94,.09,s*(w-.085),.49,.2,.2,'#23363a');
      for(const x of [-2.6,-.32,1.96]){
        m.glow(x,.045,s*.86,.59,.046,2.26,'#fff9bc',s*.62);
      }
    }
  });
  const group=m.pack();
  group.position.set(skid.x,.039,skid.z);
  return group;
}

// The clock is fixed to the wheelhouse, visible from the approach. Redraw
// its texture only on a change of whole second, even with a 90 Hz simulation.
function lastCall(vessel){
  const m=new Model(),ctx=canvas(512,144);
  const face=new T.MeshBasicMaterial({map:tex(ctx.canvas)});
  m.box(0,0,0,.28,1.72,5.94,'#163b38');
  m.box(.14,.78,0,.41,.13,6.1,'#ffb638');
  for(const z of [-2.32,2.32])m.box(0,-.99,z,.16,.48,.19,'#203434');
  m.decal(.155,-.005,0,5.69,1.42,face,PI/2);
  const clock=m.pack(false,false);
  clock.position.set(-18.42,5.28,-1.7);
  vessel.add(clock);
  let last=-1;
  return (open,left)=>{
    clock.visible=open;
    if(!open)return;
    const second=Math.ceil(left);
    if(last===second)return;
    last=second;
    ctx.fillStyle='#102523';ctx.fillRect(0,0,512,144);
    words(ctx,'末班',118,68,188,87,'#fff4cd');
    words(ctx,String(second).padStart(2,'0'),339,67,168,122,second<=7?'#ff6444':'#64ffb5','Arial');
    words(ctx,'秒',466,86,57,62,'#fff4cd');
    face.map.needsUpdate=true;
  };
}

export function ambushView(root,vessel){
  const ramp=loadingSkid(),clock=lastCall(vessel);
  root.add(ramp);
  return (m,t,open,sailing)=>{
    clock(open,m.left);
    const plate=m.skid;
    ramp.visible=!!plate&&(open||sailing||m.state==='lost');
    if(!ramp.visible)return;
    const fold=plate.foldedAt===null?0:clamp((t-plate.foldedAt)/(plate.crushed?.12:.38));
    ramp.scale.y=1-.965*fold*fold;
  };
}
