import * as T from '../vendor/three.module.js';
import {Shop} from './vehicles.js';

// Break the actual coachwork along its seams once per livery. A long side
// panel can straddle two seams, so cut the triangle and interpolate its UVs.
const store=new WeakMap();
const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function trim(poly,plane,pass){
  const [a,b,c,d]=plane, cut=[],out=[];
  const at=([x,y,z])=>a*x+b*y+c*z+d;
  let p=poly[poly.length-1],u=at(p);
  for(const q of poly){
    const v=at(q);
    if((u>0)!==(v>0)){
      const t=u/(u-v),r=p.map((x,i)=>x+(q[i]-x)*t);
      out.push(r);cut.push(r);
    }
    (v>0?cut:out).push(q);
    u=v;p=q;
  }
  if(cut.length>=3)pass(plane[4],cut);
  return out;
}
function polygon(bin,vertices){
  const n=bin.pos.length/3;
  for(const v of vertices){
    bin.pos.push(v[0],v[1],v[2]);bin.colors.push(v[3],v[4],v[5]);
    if(v.length>6)bin.uv.push(v[6],v[7]);
  }
  for(let i=2;i<vertices.length;i++)bin.indices.push(n,n+i-1,n+i);
}
const bin=()=>({pos:[],indices:[],uv:[],colors:[]});
function bake(data){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(data.pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));
  if(data.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
  geo.setIndex(data.indices);geo.computeVertexNormals();
  return geo;
}
// Exposed sections: pressed-steel floors, door liners, cracked pillars,
// a transverse engine and the hanging ends of the chassis rails.
function interiors(p,kind){
  const [base,nose,boot,roof]=p;
  const soot=0x232328,iron=0x504a48,edge=0x918577;
  if(kind==='heli'){
    base.box(-.2,1.54,0,2.76,1.23,1.59,soot,.14);
    nose.box(-1.98,1.94,0,.34,.57,.71,iron,.08);
    boot.box(-.29,2.51,0,1.64,.17,1.27,iron,.06);
    base.box(-1.69,1.58,0,.17,1.21,1.36,iron,.052);
    for(const side of [-1,1]){
      base.beam([-1.795,1.142,.62*side],[-1.798,2.015,.12*side],.042,.064,edge,[1,0,0]);
      boot.cyl([-1.028,2.39,side*.43],[.45,2.39,side*.43],.189,soot,9);
      nose.cyl([-2.285,1.942,side*.148],[-1.747,1.949,side*.133],.078,edge,7);
    }
    return;
  }
  if(kind==='tank'){
    base.box(0,.95,0,3.72,.88,1.87,soot,.098);
    base.cyl([0,1.36,0],[0,1.43,0],.88,iron,14);
    base.cyl([0,1.42,0],[0,1.46,0],.69,soot,14);
    for(let i=-3;i<=3;i++)base.box(i*.43,.51,0,.13,.09,1.88,iron);
    nose.cyl([0,1.22,0],[0,1.78,0],.78,iron,12);
    for(const s of [-1,1])p[s<0?3:4].box(0,.66,s*1.17,4.5,.79,.31,soot,.1);
    return;
  }
  base.box(.018,.43,0,2.33,.28,1.54,iron,.043);
  nose.box(1.57,.655,0,.85,.51,1.36,soot,.068);
  nose.box(1.46,.937,0,.48,.096,.86,iron,.032);
  boot.box(-1.61,.637,0,.87,.46,1.38,iron,.036);
  roof.box(-.11,1.095,0,1.89,.082,1.42,soot,.029);
  for(const s of [-1,1]){
    base.beam([-1.32,.397,.53*s],[1.39,.339,.56*s],.142,.116,edge);
    base.box(.04,.764,.398*s,.157,.52,.5,soot,.057);
    const wall=p[s<0?4:5];
    wall.box(-.073,.774,s*.833,2.14,.59,.082,iron,.036);
    wall.beam([-.68,.81,s*.782],[.47,.89,s*.778],.048,.082,soot);
    nose.beam([1.19,.796,s*.26],[1.7,.824,s*.26],.05,.083,edge);
    boot.beam([-1.48,.51,s*.495],[-1.04,.396,s*.469],.076,.13,edge);
  }
  // A dark underside reads as an empty rectangle in the chase camera.
  // Model the exhaust, return rails and fluted trunk pan on the reverse too.
  base.cyl([-1.243,.232,.218],[1.166,.216,.221],.044,edge,7);
  base.box(-.61,.239,-.153,.607,.13,.411,0x6b6155,.03);
  for(const s of [-1,1]){
    base.box(.013,.269,s*.594,2.14,.112,.12,0x817668,.027);
    roof.beam([-.985,1.044,s*.638],[.82,1.043,s*.638],.043,.059,edge);
    for(const [part,x] of [[nose,1.563],[boot,-1.56]]){
      part.box(x,.318,s*.43,.84,.162,.127,iron);
      part.beam([x-.36,.253,s*.51],[x+.373,.248,s*.26],.042,.058,edge);
    }
    p[s<0?4:5].box(-.113,.922,s*.785,.218,.051,.09,edge);
  }
  for(let i=-2;i<=2;i++){
    nose.box(1.46,.986,i*.13,.45,.033,.054,edge);
    boot.box(-1.62,.416,i*.214,.664,.055,.068,0x665a50);
  }
}
const carCuts=[[1,-.12,-.032,-1.025,1],[-1,.079,.066,-1.23,2],[0,1,.035,-1.06,3],[0,.091,-1,-.883,4],[0,.12,1,-.894,5]];
const hullCuts=[[0,-.072,-1,-.934,3],[0,-.072,1,-.934,4],[1,-.068,0,-1.78,5],[-1,-.086,0,-1.808,6]];
const aircraftCuts=[[-1,.096,.02,-2.03,1],[0,1,-.03,-2.37,2],[0,-1,0,.66,3]];
const turretCuts=[[0,1,0,-2.42,7]];
export function frameKit(root,kind){
  const body=root.children.find(o=>o.isGroup);
  const key=body.children[0].geometry;
  if(store.has(key))return store.get(key);
  const air=kind==='heli',tank=kind==='tank';
  const pieces=Array.from({length:8},()=>new Shop(true));
  for(const p of pieces)p.parts.set('paint',bin());
  const labels=pieces.map(bin);
  let ink;
  const physical=pieces.map(p=>p.parts.get('paint'));
  function collect(mesh){
    if(!mesh.isMesh)return;
    const geo=mesh.geometry,{position,color,uv}=geo.attributes,indices=geo.index?.array;
    if(!indices||color?.itemSize!==3)return;
    const parent=mesh.parent.name,rotor=parent==='主旋翼',tail=parent==='尾桨';
    const tire=mesh.name==='车轮',decal=!!uv&&!!mesh.material.map&&mesh.name==='type';
    if(decal)ink=mesh.material;
    const raw=position.array,colors=color.array,crush=!air&&!tank&&geo.morphAttributes.position?.[0]?.array;
    const dst=decal?labels:physical;
    const verts=Array(position.count);
    for(let j=0;j<position.count;j++){
      const k=j*3;
      let x=raw[k],y=raw[k+1],z=raw[k+2];
      if(crush){x+=.65*(crush[k]-x);y+=.65*(crush[k+1]-y);z+=.65*(crush[k+2]-z)}
      if(rotor||tail){x+=mesh.parent.position.x;y+=mesh.parent.position.y;z+=mesh.parent.position.z}
      const v=[x,y,z,colors[k],colors[k+1],colors[k+2]];
      if(decal)v.push(uv.getX(j),uv.getY(j));
      verts[j]=v;
    }
    const take=(i,poly)=>polygon(dst[i],poly);
    const planes=air?aircraftCuts:tank?parent==='炮塔'?turretCuts:hullCuts:carCuts;
    for(let k=0;k<indices.length;k+=3){
      const a=verts[indices[k]],b=verts[indices[k+1]],c=verts[indices[k+2]];
      let poly=[a,b,c];
      const x=a[0]+b[0]+c[0],z=a[2]+b[2]+c[2];
      if(tire){take(x>0?z<0?6:1:z>0?7:2,poly);continue}
      if(rotor){
        take(x*x+z*z<.25?2:Math.abs(x)>=Math.abs(z)?x>0?4:6:z>0?5:7,poly);continue;
      }
      if(tail){take(1,poly);continue}
      if(parent==='炮管'){take(2,poly);continue}
      if(parent==='双履带'){take(z<0?3:4,poly);continue}
      for(const plane of planes){
        const [u,v,w,d,id]=plane;
        const da=u*a[0]+v*a[1]+w*a[2]+d,db=u*b[0]+v*b[1]+w*b[2]+d,dc=u*c[0]+v*c[1]+w*c[2]+d;
        if(da<=0&&db<=0&&dc<=0)continue;
        if(da>=0&&db>=0&&dc>=0){take(id,poly);poly=null;break}
        poly=trim(poly,plane,take);
        if(poly.length<3)break;
      }
      if(poly?.length>=3)take(parent==='炮塔'?1:0,poly);
    }
  }
  body.traverse(collect);
  const wheels=root.getObjectByName('车轮');if(wheels)collect(wheels);
  interiors(pieces,kind);
  const masses=air?[410,93,141,39,17,17,17,17]:tank?[1700,543,151,334,334,215,248,37]:[360,264,174,81,44,46,19,19];
  const names=air?['机舱','尾梁','发动机舱','起落架','旋翼一','旋翼二','旋翼三','旋翼四']:tank?['底盘','炮塔','炮管','左履带','右履带','前甲','后甲','顶盖']:['底盘','车头','后备箱','车顶','左车门','右车门','前轮','后轮'];
  const kit=physical.map((data,i)=>{
    const geo=bake(data);
    geo.computeBoundingBox();
    const mid=geo.boundingBox.getCenter(new T.Vector3());
    const size=geo.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5);
    geo.translate(-mid.x,-mid.y,-mid.z);
    geo.computeBoundingSphere();
    const label=labels[i].pos.length?bake(labels[i]).translate(-mid.x,-mid.y,-mid.z):null;
    const tire=!air&&!tank&&i>=6,blade=air&&i>=4,head=tank&&(i===1||i===2||i===7);
    return {i,name:names[i],geo,label,ink,finish,mid,size,mass:masses[i],tire,blade,head};
  });
  store.set(key,kit);
  return kit;
}
