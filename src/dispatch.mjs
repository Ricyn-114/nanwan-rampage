import {clamp,distance,PI,wrap} from './drive.mjs';
import {free,clear,Navigator,X,Z} from './paths.mjs';
import {handle,vehicle} from './motion.mjs';

// A world may render several times between simulation ticks. Snapshot the
// actual post-shake, off-axis frustum. Never keep a reference to the shared
// Three.js camera, which is also used for menu previews and other levels.
export function recordDispatchView(g,frustum,cam,fogFar=Infinity){
  const view=g.dispatchView??={planes:new Float64Array(24)};
  view.x=cam.position.x;view.y=cam.position.y;view.z=cam.position.z;
  view.t=g.t;view.fogFar=fogFar;
  for(let i=0;i<6;i++){
    const p=frustum.planes[i],n=p.normal;
    view.planes[4*i]=n.x;view.planes[4*i+1]=n.y;
    view.planes[4*i+2]=n.z;view.planes[4*i+3]=p.constant;
  }
}

// Three's linear fog uses depth along the viewing axis, not radial player
// distance. Only consider a distant approach when its *nearest* extremity
// is fully swallowed by the actual fog of the current scene.
function fogDepth(v,p){
  const f=v.planes;
  // Plane 5 is the normalised near plane, directed into the view volume.
  return f[20]*(p.x-v.x)+f[21]*((p.y||0)+1.25-v.y)+f[22]*(p.z-v.z);
}
export function beyondFog(g,p,radius=10){
  const v=g.dispatchView;
  return Number.isFinite(v?.fogFar)&&fogDepth(v,p)>v.fogFar+radius;
}

// Additive sprites still brighten the framebuffer when fogged to the
// background colour. The model refreshes flash intensity every frame;
// attenuate that intensity before rendering the two rooftop lights.
const lightBars=new WeakMap();
export function shadeLightBar(g,b,obj){
  const v=g.dispatchView;
  if(!Number.isFinite(v?.fogFar))return;
  const strength=clamp((v.fogFar-fogDepth(v,b))/32);
  if(strength>=1)return;
  let lamps=lightBars.get(obj);
  if(!lamps){
    lamps=[];
    obj.traverse(o=>{
      if(o.isSprite&&(o.name==='red glow'||o.name==='blue glow'))lamps.push(o.material);
    });
    lightBars.set(obj,lamps);
  }
  for(const lamp of lamps)lamp.opacity*=strength;
}

// Positive outside the image. Padding includes the whole hull and some
// travel between the last rendered frame and the next simulation tick.
export function outsideView(g,p,radius=6){
  const view=g.dispatchView;
  if(view){
    const f=view.planes;
    for(let i=0;i<24;i+=4)
      if(f[i]*p.x+f[i+1]*((p.y||0)+1.25)+f[i+2]*p.z+f[i+3]<-radius)return true;
    return false;
  }
  // A simulation without a camera can use the road line of sight. Keep a
  // forward exclusion cone, including a margin around every turning corner.
  const c=g.car,a=g.profile.fixed?-PI/2:c.a;
  const x=p.x-c.x,z=p.z-c.z;
  return (x*Math.cos(a)+z*Math.sin(a))<.27*Math.hypot(x,z)-radius||!clear(c,p,-2.5);
}

// Centre lines follow each actual map, not the old town's road spacing.
// Keep the train tracks and restricted runway shoulders free of new units.
const lanes=[
  null,
  [[-96,-32,32,96],[-81,-27,27,81]],
  [[-96,-64,-32,0,32,64,96],[-81,-27,27,81]],
  [[-96,-32,0,32,96],[-81,-27,0,27,81]],
  [[-138,-96,-54,0,54,96,138],[-108,-53,0,53,108]],
  [[-132,-68,0,68,132],[-104,-52,0,52,104]],
  [[-132,-76,0,76,132],[-106,-56,0,56,106]]
];
const laneCache=new Map();
function approaches(stage){
  const key=stage+'@'+X+'x'+Z;
  if(laneCache.has(key))return laneCache.get(key);
  const roads=[],[xs,zs]=lanes[stage]||[[0,-X+12,X-12],[0,-Z+12,Z-12]];
  for(const x of xs)for(let z=-Z+7;z<=Z-7;z+=6)
    if(stage!==2||Math.abs(z)>10)roads.push({x,z,vertical:true});
  for(const z of zs)for(let x=-X+7;x<=X-7;x+=6)roads.push({x,z,vertical:false});
  laneCache.set(key,roads);return roads;
}

// Test against road furniture as well as the physical walls. A new cruiser
// must not materialise *inside* a stall, ramp, checkpoint or moving train.
export function entryClear(g,p,tank=false,distant=false){
  const radius=tank?3.7:2.85;
  if(!(outsideView(g,p,tank?10:8)||distant&&beyondFog(g,p))||!free(p.x,p.z,radius))return false;
  if(g.cars.some(o=>o.active&&distance(o,p)<(tank?10:8)))return false;
  if(g.ramps.some(o=>o.foldedAt===null&&distance(o,p)<6.4))return false;
  if(g.mission.blocks?.some(o=>!o.broken&&
    Math.abs(p.x-o.x)<o.w*.5+radius&&Math.abs(p.z-o.z)<o.d*.5+radius))return false;
  const n=Math.sqrt(g.bins.length);
  const props=g.bins[Math.floor(p.x/8)+n/2+n*(Math.floor(p.z/8)+n/2)];
  return !props?.some(o=>!o.broken&&distance(o,p)<radius+o.r);
}

// Reuse the stable slot held by AI, physics and the renderer, but not the
// previous occupant's hook, wheel, damage, stun or steering state.
export function startPatrol(g,b,p,a,speed){
  const fresh=vehicle(b.kind,p.x,p.z,a,b.id);
  Object.assign(b,fresh,{
    speed,vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,stun:0,
    timer:b.kind==='tank'?1.37:0,ramBoost:0,ramWindup:0,ramUntil:0,ramAim:a,ramStart:0,ramReady:g.t+1.25,
    vacuum:false,onRamp:null,jumpX:undefined,retiring:false,exit:null,awayAt:null,deferredAt:null,
    enteredAt:g.t,entry:{x:p.x,z:p.z}
  });
}

// Pick a drivable approach just beyond the frame. Hidden side streets get
// priority over an open lane behind the player. A flanking patrol aims for
// a crossing one to two seconds ahead; a tail patrol joins from the rear.
function approach(g,b,cut,distant=false){
  const c=g.car,tank=b.kind==='tank';
  const x=Math.cos(c.a),z=Math.sin(c.a);
  const forward=cut?clamp(17+Math.abs(c.speed)*.61,18,35):-22;
  const side=(b.id%2?1:-1)*(cut?32:21),min=tank?41:cut?36:33;
  let best=null,score=Infinity;
  for(const p of approaches(g.stage)){
    const dx=p.x-c.x,dz=p.z-c.z,d2=dx*dx+dz*dz;
    if(distant?d2<=91*91:d2<min*min||d2>91*91)continue;
    const along=x*dx+z*dz,across=x*dz-z*dx;
    const lateral=Math.abs(across);
    let cost=Math.abs(Math.sqrt(d2)-min)*.66+Math.abs(along-forward)*.69
      +Math.abs(lateral-Math.abs(side))*.31+(side*across<0?4:0);
    if(cost>=score||!entryClear(g,p,tank,distant))continue;
    if(clear(c,p,.25))cost+=12;
    if(cost>=score)continue;
    const target=g.nav.target(p,c);
    // Spawn facing down the actual lane and leave room to turn. Reject a
    // lane facing a dead end, even when its centre is technically free.
    const tx=target.x-p.x,tz=target.z-p.z;
    const lane=p.vertical?Math.sign(tz)*PI/2:tx<0?PI:0;
    const delta=wrap(Math.atan2(tz,tx)-lane);
    if(Math.abs(delta)>.99)cost+=7;
    const a=lane+clamp(delta,-.34,.34);
    const tip={x:p.x+Math.cos(a)*6,z:p.z+Math.sin(a)*6};
    if(cost>=score||!free(tip.x,tip.z,tank?3:2)||!clear(p,tip,tank?3:2))continue;
    score=cost;best={p,a};
  }
  return best;
}

export function dispatch(g,b,cut){
  if(b.active){
    // Never relocate a live car. Once a unit has trailed off-camera for a
    // full second, release its slot; a later dispatch is a fresh vehicle.
    const gap=distance(g.car,b);
    if(!b.alive||b===g.tow||b.vacuum||b.activeShot||b.owned>0||b.y>.15||
       gap<97||!outsideView(g,b,10)){b.awayAt=null;return false}
    // The vehicle sent from a distant approach still needs time to drive
    // into the shot. Do not recycle a patrol making progress towards us.
    if(b.awayAt==null||gap<b.awayGap-4){b.awayAt=g.t;b.awayGap=gap}
    if(g.t-b.awayAt>1.03){
      b.active=false;
      if(b.kind==='tank')g.tankAfter=g.t+.55;
    }
    return false;
  }
  let choice=approach(g,b,cut);
  if(!choice){
    // A camera looking into the map from a corner may cover every usable
    // nearby lane. Give it time to move, then widen the search instead.
    b.deferredAt??=g.t;
    if(g.t-b.deferredAt>.48)choice=approach(g,b,cut,true);
  }
  if(!choice){
    if(b.kind==='tank')g.tankAfter=g.t+.18;
    return false;
  }
  const {p,a}=choice;
  startPatrol(g,b,p,a,b.kind==='tank'?8:cut?17:18);
  return true;
}

export function retreat(g,b){
  b.activeShot=null;b.ramBoost=b.ramWindup=b.ramUntil=0;
  if(distance(g.car,b)>38&&(outsideView(g,b,8)||beyondFog(g,b))&&g.tow!==b&&b.y<.2){
    b.active=false;b.retiring=false;b.exit=null;return;
  }
  if(!b.exit||distance(b,b.exit.point)<5||b.exit.until<g.t){
    const nav=new Navigator();
    let best=Infinity,point=null;
    for(const p of approaches(g.stage)){
      if(!free(p.x,p.z,3.4)||distance(p,g.car)<48)continue;
      const heading=Math.atan2(p.z-b.z,p.x-b.x);
      const cost=distance(b,p)+Math.abs(wrap(heading-b.a))*14+
        (outsideView(g,p,8)||beyondFog(g,p)?0:39)+(clear(b,p,2.2)?0:26);
      if(cost<best){best=cost;point=p}
    }
    if(!point)return;
    nav.update(point);b.exit={point,nav,until:g.t+4};
  }
  const aim=b.exit.nav.target(b,b.exit.point);
  const turn=wrap(Math.atan2(aim.z-b.z,aim.x-b.x)-b.a);
  handle(b,b.reverse?-.75:1,clamp(turn*2,-1,1),Math.abs(turn)>.88?9:18,18,10,2.5);
}
