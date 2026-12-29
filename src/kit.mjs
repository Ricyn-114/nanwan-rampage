import * as T from '../vendor/three.module.js';
import {randomStream} from './drive.mjs';
export {T};
export const tau=Math.PI*2, PI=Math.PI;
export const v=(x,y,z)=>new T.Vector3(x,y,z);
const up=v(0,1,0), cache=new Map(), palette=new Map();
const cube=new T.BoxGeometry(1,1,1).toNonIndexed();
const flat=new T.PlaneGeometry().toNonIndexed();
export function tex(canvas){
  const t=new T.CanvasTexture(canvas);
  t.anisotropy=4;t.colorSpace=T.SRGBColorSpace;return t;
}
export function canvas(w,h){
  let c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d');
}
export function color(c){
  if(c?.isColor)return c;
  if(!palette.has(c))palette.set(c,new T.Color(c));
  return palette.get(c);
}
export const tint=(c,t)=>color(c).clone().multiplyScalar(t);
const tmp=v(), mat=new T.Matrix4(), nm=new T.Matrix3(), q=new T.Quaternion();
const basic=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
const trans=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
const bright=new T.MeshBasicMaterial({vertexColors:true});
const grouped=new Map();
const gray=new T.Color();
function sides(n,k){
  const id=n+'-'+k;
  if(!cache.has(id))cache.set(id,new T.CylinderGeometry(k,1,1,n).toNonIndexed());
  return cache.get(id);
}
const stone=new T.DodecahedronGeometry(1,0);
const ico=new T.IcosahedronGeometry(1,0);
const round=new T.IcosahedronGeometry(1,1);
export const panes={};
function degree(rot){
  if(!rot)return q.identity();
  if(rot.isQuaternion)return rot;
  if(Array.isArray(rot))return q.setFromEuler(new T.Euler(...rot,'YXZ'));
  return q.setFromAxisAngle(up,rot);
}
function base(){return {pos:[],norm:[],col:[],uv:[]}}
function vertex(b,p,n,c,a=1){
  if(!Number.isFinite(p.x+p.y+p.z))throw Error('invalid coordinates '+JSON.stringify(p));
  b.pos.push(p.x,p.y,p.z);b.norm.push(n.x,n.y,n.z);
  b.col.push(c.r,c.g,c.b,a);
}
export class Model{
  constructor(){this.surfaces=new Map();this.m=new T.Matrix4()}
  get(material){
    if(!this.surfaces.has(material))this.surfaces.set(material,base());
    return this.surfaces.get(material);
  }
  at(x,y,z,rot,fn){
    const before=this.m;
    this.m=mat.compose(v(x,y,z),degree(rot),v(1,1,1)).clone().premultiply(before);
    fn(this);this.m=before;
  }
  draw(g,pos,rot,scale,c,material=basic,alpha=1,shade=0){
    const b=this.get(material),a=g.attributes.position,n=g.attributes.normal;
    const ink=color(c);
    mat.compose(pos,degree(rot),scale).premultiply(this.m);
    nm.getNormalMatrix(mat);
    const pt=v(),no=v();
    for(let i=0;i<a.count;i++){
      pt.fromBufferAttribute(a,i).applyMatrix4(mat);
      no.fromBufferAttribute(n,i).applyNormalMatrix(nm);
      let col=ink;
      if(shade)col=gray.copy(ink).multiplyScalar(1+shade*(a.getY(i)-.5));
      vertex(b,pt,no,col,alpha);
      if(material.map)b.uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));
    }
  }
  box(x,y,z,w,h,d,c,rot,shade=0){this.draw(cube,v(x,y,z),rot,v(w,h,d),c,basic,1,shade)}
  glow(x,y,z,w,h,d,c,rot){this.draw(cube,v(x,y,z),rot,v(w,h,d),c,bright)}
  cylinder(x,y,z,r,h,c,n=10,rot,k=1){this.draw(sides(n,k),v(x,y,z),rot,v(r,h,r),c)}
  rock(x,y,z,a,b,d,c,rot,style=0){this.draw([stone,ico,round][style],v(x,y,z),rot,v(a,b,d),c,basic,1,.26)}
  pipe(a,b,r,c,n=7,k=1){
    let u=v(...a),w=v(...b),diff=w.clone().sub(u),d=diff.length();
    if(d<.0001)return;
    this.draw(sides(n,k),u.add(w).multiplyScalar(.5),q.setFromUnitVectors(up,diff.normalize()),v(r,d,r),c)
  }
  wire(a,b,sag,r,c,n=10){
    let last=a;
    for(let i=1;i<=n;i++){
      let t=i/n,p=a.map((x,j)=>x+(b[j]-x)*t-(j===1?sag*4*t*(1-t):0));
      this.pipe(last,p,r,c,5);last=p;
    }
  }
  face(points,c,both=false){
    const b=this.get(basic),ink=color(c),p=points.map(a=>v(...a).applyMatrix4(this.m));
    for(let i=1;i<points.length-1;i++){
      const tri=[p[0],p[i],p[i+1]];
      const n=tmp.subVectors(tri[1],tri[0]).cross(tri[2].clone().sub(tri[0])).normalize();
      tri.forEach(point=>vertex(b,point,n,ink));
      if(both){n.negate();tri.reverse().forEach(point=>vertex(b,point,n,ink))}
    }
  }
  decal(x,y,z,w,h,material,rot=0,c=0xffffff){this.draw(flat,v(x,y,z),rot,v(w,h,1),c,material)}
  film(x,y,z,w,h,c,a,rot=0){this.draw(flat,v(x,y,z),rot,v(w,h,1),c,trans,a)}
  pack(cast=true,receive=true){
    const group=new T.Group();
    for(const [m,b] of this.surfaces){
      const g=new T.BufferGeometry();
      for(const [tag,key,num] of [['position','pos',3],['normal','norm',3],['color','col',4],['uv','uv',2]]){
        if(b[key].length)g.setAttribute(tag,new T.Float32BufferAttribute(b[key],num));
      }
      const mesh=new T.Mesh(g,m);
      mesh.castShadow=cast&&!m.transparent&&!m.map;
      mesh.receiveShadow=receive;group.add(mesh);
    }
    this.surfaces.clear();return group;
  }
}
// Letter the actual sign faces at build time; no external font, bitmap, or network needed.
export function surface(name,w,h,draw,glow=0){
  if(grouped.has(name))return grouped.get(name);
  const ctx=canvas(w,h);
  draw(ctx,w,h);
  const map=tex(ctx.canvas);
  const m=new T.MeshLambertMaterial({map,emissiveMap:glow?map:null,emissive:glow?0xffffff:0,emissiveIntensity:glow,
    alphaTest:.35,side:T.DoubleSide});
  grouped.set(name,m);return m;
}
export function words(g,str,x,y,w,h,fill,font='"Microsoft YaHei",sans-serif',weight=900,spacing=.04,border=0){
  g.save();
  g.translate(x,y);
  g.textAlign='center';g.textBaseline='middle';g.font=weight+' 100px '+font;
  const letters=[...str];
  const widths=letters.map(i=>g.measureText(i).width);
  const advance=widths.reduce((s,n)=>s+n,0)+(letters.length-1)*100*spacing;
  g.scale(w/advance,h/100);
  let at=-advance/2;
  letters.forEach((ch,i)=>{
    const cx=at+widths[i]/2;
    g.fillStyle=fill;
    if(border){g.lineWidth=border;g.lineJoin='round';g.strokeStyle=fill;g.strokeText(ch,cx,4)}
    g.fillText(ch,cx,4);at+=widths[i]+100*spacing;
  });
  g.restore();
}
export function age(g,w,h,density=1){
  const r=randomStream(1451+w+h);
  for(let i=0;i<.016*w*h*density;i++){
    g.fillStyle=r()>.5?'#fbefc42b':'#2a1a1433';
    g.fillRect(w*r(),h*r(),1+r()*4,r()*3);
  }
  for(let i=0;i<18;i++){
    g.fillStyle='#29252b18';g.fillRect(r()*w,0,r()*4,h*(r()**2)*.7);
  }
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#32211355');grad.addColorStop(.16,'#2f211300');grad.addColorStop(.8,'#fffdeb00');grad.addColorStop(1,'#180a1222');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
}
export function sign(text,bg,fg,sub='',opts={}){
  const {tall=false,ratio=4.5,outline=true,font='"Microsoft YaHei",sans-serif',icon=false}=opts;
  const key=JSON.stringify([...arguments]);
  return surface(key,tall?192:Math.min(1024,Math.round(ratio*185)),tall?196*text.length:192,(g,w,h)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    if(outline){
      g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(7,7,w-14,h-14);
    }
    if(tall){
      for(let i=0;i<text.length;i++)words(g,text[i],w/2,h*(i+.5)/text.length,w*.69,h/text.length*.72,fg,font,900,.065,2);
    }else{
      let l=0;
      if(icon){
        l=.187*w;
        g.fillStyle=fg;g.beginPath();g.arc(l*.55,h*.5,h*.356,0,tau);g.fill();
        g.fillStyle=bg;g.fillRect(l*.55-h*.148,h*.35,h*.296,h*.30);
        g.fillRect(l*.55-4,h*.13,8,h*.74);
      }
      words(g,text,(w+l)*.5,sub?h*.386:h*.495,(w-l)*.88,h*(sub?.50:.722),fg,font,900,icon?.213:.096,icon?4:2);
      if(sub)words(g,sub,(w+l)*.5,h*.79,(w-l)*.795,h*.16,fg,'"Arial Black","Microsoft YaHei",sans-serif',700,.19);
    }
    age(g,w,h);
  },.1);
}
export function shadow(w,d,alpha=.58){
  const name='spot';
  if(!panes[name]){
    const g=canvas(128,128),s=g.createRadialGradient(64,64,8,64,64,64);
    s.addColorStop(0,'#ffffff');s.addColorStop(.44,'#ffffffd0');s.addColorStop(.74,'#ffffff56');s.addColorStop(1,'#ffffff00');
    g.fillStyle=s;g.fillRect(0,0,128,128);panes[name]=tex(g.canvas);
  }
  const mesh=new T.Mesh(flat,new T.MeshBasicMaterial({color:0x251e20,map:panes[name],opacity:alpha,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  mesh.scale.set(w,d,1);mesh.rotation.x=-PI/2;mesh.renderOrder=1;
  return mesh;
}
