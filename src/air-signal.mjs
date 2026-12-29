import {T,Model,PI,canvas,tex} from './kit.mjs';
import {clamp} from './drive.mjs';

// Paint one transparent footprint. Its edges use the same local axes as
// the collision test (+x along travel, +z across the street).
function footprint(){
  const ctx=canvas(512,208);
  ctx.fillStyle='#111a2dcc';ctx.fillRect(0,0,512,208);
  ctx.fillStyle='#6199ac66';
  for(let i=-200;i<520;i+=44){
    ctx.beginPath();ctx.moveTo(i,208);ctx.lineTo(i+13,208);
    ctx.lineTo(i+221,0);ctx.lineTo(i+208,0);ctx.fill();
  }
  ctx.strokeStyle='#fff';ctx.lineWidth=10;
  ctx.strokeRect(9,9,494,190);
  ctx.lineWidth=15;
  for(let i=0;i<2;i++){
    for(let x of [36,80,124]){
      ctx.beginPath();ctx.moveTo(x,61);ctx.lineTo(x+34,104);ctx.lineTo(x,147);ctx.stroke();
    }
    ctx.translate(512,0);ctx.scale(-1,1);
  }
  const zone=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:tex(ctx.canvas),transparent:true,depthWrite:false
  }));
  zone.rotation.set(-PI/2,PI/2,0,'YXZ');
  zone.position.y=.095;
  return zone;
}

// A single atlas for the tenths avoids refreshing canvas textures during
// a pursuit. The clock floats above the point of impact until touchdown.
function clock(){
  const ctx=canvas(640,400);
  for(let n=1;n<=20;n++){
    ctx.save();
    ctx.translate(((n-1)%4)*160,Math.floor((n-1)/4)*80);
    ctx.fillStyle='#10172b';
    ctx.beginPath();ctx.roundRect(4,4,152,72,11);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle='#fff';
    ctx.beginPath();ctx.moveTo(35,13);ctx.lineTo(17,46);ctx.lineTo(31,46);
    ctx.lineTo(24,67);ctx.lineTo(53,34);ctx.lineTo(39,34);ctx.lineTo(51,13);ctx.fill();
    ctx.font='900 59px "Arial Black",sans-serif';ctx.textAlign='center';
    ctx.fillText((n/10).toFixed(1),101,60,91);
    ctx.restore();
  }
  const map=tex(ctx.canvas);
  map.repeat.set(.25,.2);
  map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
  sprite.renderOrder=4;
  return sprite;
}

function beacon(){
  const m=new Model();
  m.cylinder(0,.13,0,.39,.26,'#1a2b3a',7,0,.8);
  m.cylinder(0,.63,0,.211,1.07,'#24435b',7);
  m.cylinder(0,1.24,0,.276,.22,'#d19c32',7);
  for(const y of [.43,.86,1.42])m.glow(0,y,0,.421,.166,.421,y>1?'#edffff':'#56ebff');
  return m.pack(false,false);
}

function wires(){
  const m=new Model();
  for(const height of [.48,1.08]){
    let y=height;
    for(let i=0;i<20;i++){
      const next=i===19?height:height+.16*Math.sin(i*2.65+height)+.066*Math.cos(i*2.01);
      const z=-.95+i*.1;
      const angle=-Math.atan2(next-y,.43);
      const len=.1/Math.cos(angle);
      // Lay out a wide cyan edge and a white core before scaling the line.
      m.glow(0,(next+y)*.5,z*4.3,.104,.177,len*4.3+.035,'#0d9aff',[angle,0,0]);
      m.glow(0,(next+y)*.5,z*4.3,.14,.079,len*4.3+.023,'#f2ffff',[angle,0,0]);
      y=next;
    }
  }
  return m.pack(false,false);
}

export class AirSignal {
  constructor(scene){
    const root=this.root=new T.Group();
    this.zone=footprint();
    this.dial=clock();
    this.pole=beacon();
    this.other=this.pole.clone();
    this.arcs=wires();
    root.add(this.zone,this.dial,this.pole,this.other,this.arcs);
    root.visible=false;
    scene.add(root);
  }
  draw(m,t,car,state){
    this.root.visible=!!m;
    if(!m)return;
    const live=m.phase==='live',track=m.phase==='track';
    const tint=live?0x67f5ff:track?0x81e7ff:0xffca42;
    this.root.position.set(m.x,0,m.z);this.root.rotation.y=-m.a;
    this.zone.scale.set(2*m.r,2*m.depth,1);
    this.zone.material.color.setHex(tint);
    this.zone.material.opacity=live?clamp(m.ttl*6):track?.72:.98;
    this.dial.visible=!live;
    if(!live){
      const frame=clamp(Math.ceil(m.left*10)-1,0,19);
      this.dial.material.map.offset.set(frame%4*.25,.8-Math.floor(frame/4)*.2);
      this.dial.material.color.setHex(tint);
      // Keep the last tenths clear of the windscreen when the car stops
      // under the light. In the fixed overhead view, use the far post.
      const near=clamp((7-Math.hypot(car.x-m.x,car.z-m.z))/4.5);
      this.dial.position.set(0,1.63+near*(2.24+car.y),state.fixed?near*m.r:0);
      this.dial.scale.set(3.19,1.595,1);
    }
    this.pole.visible=this.other.visible=!track;
    const y=live?0:3.6*(m.left/m.lock)**2;
    this.pole.position.set(0,y,m.r);this.other.position.set(0,y,-m.r);
    this.arcs.visible=live;
    this.arcs.scale.set(1,state.steady||state.flash===false?1:1+.088*Math.sin(t*31),m.r/4.3);
  }
}
