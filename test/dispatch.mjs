import assert from 'node:assert/strict';
import {Game,defaultProfile} from '../src/game.mjs';
import {CameraRig} from '../src/view.mjs';
import {T} from '../src/kit.mjs';
import {deploy,air,retirePatrol} from '../src/ai.mjs';
import {recordDispatchView} from '../src/dispatch.mjs';
import {dt,distance,PI} from '../src/drive.mjs';
import {free,X,Z} from '../src/paths.mjs';
import {integrate,vehicle} from '../src/motion.mjs';
import {pilot} from './drive.mjs';

const frustum=new T.Frustum(),viewProj=new T.Matrix4();
const fogEnd=[0,140,136,108,191,147,185];
function camera(g,w,h,fixed){
  globalThis.innerWidth=w;globalThis.innerHeight=h;
  g.profile.fixed=fixed;
  const rig=new CameraRig(),blocks=g.solids.map(b=>({...b,obj:{}}));
  rig.bearing=fixed?-PI/2:g.car.a;
  rig.open=1;
  return (step=dt)=>{
    const cam=rig.pose(g,step,g.profile,blocks);
    frustum.setFromProjectionMatrix(viewProj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    recordDispatchView(g,frustum,cam,fogEnd[g.stage]);
    return cam;
  };
}
function onScreen(body,r=body.kind==='tank'?5:3.5){
  return frustum.intersectsSphere(new T.Sphere(new T.Vector3(body.x,body.y+1.25,body.z),r));
}

const screens=[[1280,720],[390,844],[844,390],[1920,720]];
let starts=0,probes=0,entries=0,deferred=0,edge=0,fog=0;
for(const stage of [1,2,3,4,5,6]){
 for(const demolition of [false,true]){
  const g=new Game({...defaultProfile(),chapter:stage,demolition});
  const c=g.car,spawn={x:c.x,z:c.z,a:c.a};
  g.stars=5;g.t=2;
  const points=[spawn,{x:X-8,z:Z-9,a:-PI*.75},{x:8-X,z:9-Z,a:PI*.25},
    {x:X-8,z:9-Z,a:PI*.75},{x:8-X,z:Z-9,a:-PI*.25}];
  for(const pos of points){
    if(!free(pos.x,pos.z,2.5))continue;
    Object.assign(c,pos);g.nav.update(c);
    for(const [w,h] of screens)for(const fixed of [true,false]){
      const draw=camera(g,w,h,fixed);
      const cam=draw(.2);
      for(const b of [g.cops.at(-1),g.tank]){
        for(const cut of [true,false]){
          probes++;
          b.active=false;b.stun=2;b.vacuum=true;b.retiring=true;b.split=true;
          if(!deploy(g,b,cut)){
            deferred++;g.t+=.54;
            assert.ok(deploy(g,b,cut),'no fallback approach in stage '+stage);
          }
          entries++;
          if(pos===spawn)starts++;else edge++;
          assert.equal(b.stun,0);
          assert.ok(!b.retiring&&!b.vacuum&&b.alive&&!b.split);
          assert.ok(distance(c,b)>=(b.kind==='tank'?41:cut?36:33));
          assert.ok(free(b.x,b.z,b.r+b.d));
          if(stage===2)assert.ok(Math.abs(b.z)>10);
          const depth=()=>-new T.Vector3(b.x,b.y+1.25,b.z).applyMatrix4(cam.matrixWorldInverse).z;
          if(onScreen(b,6)){
            assert.ok(depth()>fogEnd[stage]+10,'new vehicle inside visible frustum');
            fog++;
          }
          assert.ok(b.speed>5&&b.vx*Math.cos(b.a)+b.vz*Math.sin(b.a)>5);
          const from={x:b.x,z:b.z};
          for(let n=0;n<5;n++)integrate(b);
          assert.ok(distance(from,b)>.32&&(!onScreen(b)||depth()>fogEnd[stage]+8),'entry must begin outside visibility');
          b.active=false;
        }
      }
      g.heli.active=false;air(g);
      assert.ok(g.heli.active&&!onScreen(g.heli,8),'helicopter should approach from above');
    }
  }
 }
}
console.log({probes,entries,deferred,starts,edge,fog});
assert.equal(entries,probes);
assert.equal(starts,384);

// A visible police car or tank must keep its original position, even if it
// is over 97 m away. A clear road in the direct view blocks a dispatch.
{
  const g=new Game(),b=g.cops[0];
  g.t=4;
  Object.assign(g.car,{x:-83,z:27,a:0});
  const draw=camera(g,1280,720,false);draw(.15);
  Object.assign(b,vehicle('cop',24,27,PI));
  assert.ok(onScreen(b));
  for(let k=0;k<8;k++){
    g.t+=.36;deploy(g,b,true);
    assert.ok(b.active&&b.x===24&&b.z===27);
  }
  const blocker=new T.Frustum();
  for(const plane of blocker.planes)plane.setComponents(0,1,0,500);
  recordDispatchView(g,blocker,{position:{x:0,y:8,z:0}});
  assert.equal(deploy(g,g.cops[1],true),false);
  assert.ok(!g.cops[1].active);
  draw(.1);
  Object.assign(b,{x:-55,z:27});
  assert.ok(onScreen(b));
  for(let i=0;i<1300&&b.active;i++){
    g.t+=dt;draw();retirePatrol(g,b);
    if(!b.active)assert.ok(!onScreen(b,6));
    else integrate(b);
  }
  assert.ok(!b.active,'patrol should drive away after escape');
}

// Advance real pursuit ticks between renders, including turns through the
// dock ambush. Test a first-haul run using actual camera settings.
for(const [w,h] of screens)for(const fixed of [false,true]){
  const g=new Game(),move=pilot(0),draw=camera(g,w,h,fixed);
  draw(.1);
  let arrivals=0,vanishes=0,firstSeen=0,closest=Infinity;
  while(!g.done&&g.t<65){
    const previous=g.enemies.map(b=>({active:b.active,alive:b.alive,x:b.x,z:b.z}));
    g.step(move(g));
    if(g.mission.intercept?.b)closest=Math.min(closest,distance(g.car,g.mission.intercept.b));
    for(const [i,b] of g.enemies.entries()){
      const p=previous[i];
      if(!p.active&&b.active){
        arrivals++;
        assert.ok(!onScreen(b,6),'visible delivery');
        assert.ok(distance(g.car,b)>29);
      }
      if(p.active&&p.alive&&b.alive&&b.active)assert.ok(distance(p,b)<7,'teleport');
      if(p.active&&p.alive&&!b.active){
        vanishes++;
        assert.ok(!onScreen(b,6),'visible retirement');
      }
    }
    if(g.tick%3===0&&!g.done){
      draw(3*dt);
      if(g.enemies.some(b=>b.active&&onScreen(b)))firstSeen++;
    }
  }
  console.log(w,h,fixed?'fixed':'chase',g.done,g.t.toFixed(2),{arrivals,vanishes,firstSeen,closest:closest.toFixed(1)});
  assert.ok(closest<14,'ferry interception arrived too late');
  assert.ok(arrivals&&firstSeen);
  assert.equal(g.done,'escaped');
}
