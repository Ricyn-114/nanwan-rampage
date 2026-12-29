import * as T from '../vendor/three.module.js'

// Local coordinates in metres. +X faces forward, +Y is up and +Z is the near side.
// All parts in one rigid assembly go into a single buffer per surface finish.
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], sides = [-1, 1]
const add = (a, b) => a.map((v, i) => v + b[i])
const sub = (a, b) => a.map((v, i) => v - b[i])
const mul = (a, s) => a.map(v => v * s)
const mix = (a, b, t) => add(a, mul(sub(b, a), t))
const cross = ([x,y,z], [u,v,w]) => [y*w-z*v, z*u-x*w, x*v-y*u]
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1))
const basis = n => {
  const u = unit(cross(Math.abs(n[1]) < .98 ? Y : X, n))
  return [u, cross(n, u)]
}
const tau = Math.PI * 2
const radial = (u,v,t) => add(mul(u, Math.cos(t)), mul(v, Math.sin(t)))
const BLACK = 0x10161a, COAL = 0x222931, RUBBER = 0x1c2024
const CHROME = [0xdce2d9, 'steel'], TIN = [0x95a3a2, 'steel'], IRON = [0x53616b, 'steel']
const GOLD = [0xffc650,'steel'], EDGE = [0xffeab1,'steel'], BRASS = [0xb56c24,'steel']
const YELLOW = 0xffa215, OCHRE = 0xc46513, LEMON = 0xffc236
const INK = 0x182633, MILK = 0xf0ede0
const HEAD = [0xfff3c7,'lit'], BRAKE = [0xe93720,'lit'], SIGNAL = [0xff8a11,'lit']
const LIGHTS = { amber:0xff5804, red:0xff1523, blue:0x187dff }
const clamp = v => Math.max(0, Math.min(1,v))

// Lettering is drawn once at print resolution. Every other surface is vertex coloured.
let plates, flareMap
const marks = [
  ['南湾拖车', '#32241a'], ['警 察', '#182530'], ['南 湾 银 行', '#ffcd6b'],
  ['07', '#172531'], ['南 · 3827', '#222827'], ['南 · 017警', '#222827'],
  ['NAN WAN  •  1936', '#ecc179'], ['NW  •  032', '#ecc179'],
  ['23','#172531'], ['51','#172531'], ['南 · 023警','#222827'], ['南 · 051警','#222827'],
  ['出租','#23494c'], ['的士','#521c13'], ['南湾汽水','#fbeec5'], ['公安','#e9e6d9'],
  ['26','#e9e6d9'], ['海丰鲜鱼','#1c4661'], ['城南电器','#ffe1ab'], ['南湾的士','#f9eacc']
]
function lettering() {
  if (plates) return plates
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128 * marks.length
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  marks.forEach(([text, color],i) => {
    ctx.save()
    ctx.font = '700 96px Arial, "Microsoft YaHei", sans-serif'
    ctx.translate(256, 128*i + 66)
    ctx.scale(464/ctx.measureText(text).width, 1)
    if(i===0) {
      // The tow firm's brush lettering is sign-written onto both doors.
      ctx.font='500 99px "KaiTi", "Microsoft YaHei", sans-serif'
      ctx.transform(1,0,-.155,1,0,-3)
      ctx.lineJoin='round'
      ctx.lineWidth=12
      ctx.strokeStyle='#7a2720'
      ctx.strokeText(text,-3,7)
      ctx.strokeStyle='#2b1920'
      ctx.strokeText(text,0,0)
      ctx.lineWidth=1.1
      ctx.strokeStyle='#fff1c9'
      ctx.strokeText(text,0,0)
    }
    ctx.fillStyle = i===0?'#fff1c9':color
    ctx.fillText(text, 0, 0)
    ctx.restore()
  })
  plates = new T.CanvasTexture(canvas)
  plates.colorSpace = T.SRGBColorSpace
  plates.anisotropy = 4
  return plates
}

function finish(type) {
  const props = { vertexColors:true, side:T.DoubleSide }
  if (type in LIGHTS || type === 'lit') return new T.MeshBasicMaterial(props)
  if (type === 'type') return new T.MeshLambertMaterial({
    ...props, map:lettering(), transparent:true, depthWrite:false, forceSinglePass:true,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1
  })
  if (type === 'glass') return new T.MeshPhongMaterial({ ...props, specular:0xc4e6ea, shininess:18 })
  if (type === 'steel') return new T.MeshPhongMaterial({ ...props, specular:0x999f97, shininess:37 })
  return new T.MeshPhongMaterial({ ...props, specular:0x343230, shininess:25 })
}

class Shop {
  constructor(compact=false) { this.parts = new Map(); this.compact=compact }
  face(points, paint, uv, tris, tint) {
    const [hex, surface] = Array.isArray(paint) ? paint : [paint,'paint']
    const type = this.compact && (surface==='steel' || surface==='glass') ? 'paint' : surface
    if (!this.parts.has(type)) this.parts.set(type,{pos:[],colors:[],uv:[],indices:[]})
    const b = this.parts.get(type), start = b.pos.length/3
    const c = new T.Color(hex)
    for (let i=0; i<points.length; i++) {
      b.pos.push(...points[i])
      const shade=tint ? tint[i] : 1
      b.colors.push(c.r*shade,c.g*shade,c.b*shade)
      if (uv) b.uv.push(...uv[i])
    }
    if (tris) {
      for (const [a,j,k] of tris) b.indices.push(start+a,start+j,start+k)
    } else {
      for (let i=2; i<points.length; i++) b.indices.push(start,start+i-1,start+i)
    }
  }
  print(i, p, right, up) {
    const x = mul(right,.5), y = mul(up,.5)
    const h = 1 / marks.length, lo = 1-(i+1)*h, hi = 1-i*h
    this.face([sub(sub(p,x),y),sub(add(p,x),y),add(add(p,x),y),add(sub(p,x),y)],
      [0xffffff,'type'], [[0,lo],[1,lo],[1,hi],[0,hi]])
  }
  bridge(a,b,paint) {
    for (let i=0; i<a.length; i++) {
      const j = (i+1)%a.length
      this.face([a[i],a[j],b[j],b[i]],typeof paint === 'function' ? paint(i) : paint)
    }
  }
  loft(rings,paint) {
    const cap = typeof paint === 'function' ? paint(-1) : paint
    this.face(rings[0].slice().reverse(),cap)
    for(let i=1;i<rings.length;i++) this.bridge(rings[i-1],rings[i],paint)
    this.face(rings.at(-1),cap)
  }
  // Clipped corners on the end rings give painted panels an actual catching edge.
  box(x,y,z,l,h,w,paint,bevel = 0) {
    const a=l/2, b=h/2, c=w/2, k=bevel<.017?0:Math.min(bevel,a*.9,b*.9,c*.9)
    if (!k) {
      this.loft(sides.map(s=>[[x+s*a,y-b,z-c],[x+s*a,y+b,z-c],[x+s*a,y+b,z+c],[x+s*a,y-b,z+c]]),paint)
      return
    }
    this.loft([[-a,k],[-a+k,0],[a-k,0],[a,k]].map(([dx,r])=>{
      const u=b-r, v=c-r, d=Math.min(k-.6*r,u*.9,v*.9)
      return [[-u,-v+d],[-u+d,-v],[u-d,-v],[u,-v+d],[u,v-d],[u-d,v],[-u+d,v],[-u,v-d]].map(([dy,dz])=>[x+dx,y+dy,z+dz])
    }),paint)
  }
  beam(a,b,h,w,paint,normal = Z) {
    const dir = unit(sub(b,a))
    const u = mul(unit(cross(normal,dir)),h/2), v = mul(unit(cross(dir,u)),w/2)
    this.loft([a,b].map(p=>[sub(sub(p,u),v),sub(add(p,u),v),add(add(p,u),v),add(sub(p,u),v)]),paint)
  }
  // Flat-sided polygon extrusion in any of the three principal planes.
  slab(points,a,b,paint,axis=2) {
    const profile = points.map(([x,y])=>new T.Vector2(x,y))
    const tris = T.ShapeUtils.triangulateShape(profile, [])
    const ring = z => points.map(([x,y])=> axis===2 ? [x,y,z] : axis===1 ? [x,z,y] : [z,y,x])
    const lo=ring(a), hi=ring(b)
    this.face(lo,paint,null,tris)
    this.face(hi,paint,null,tris)
    this.bridge(lo,hi,paint)
  }
  lathe(p,axis,profile,n=16,phase=0) {
    const [u,v] = basis(axis)
    const dirs = Array.from({length:n},(_,i)=>radial(u,v,(i+phase)*tau/n))
    let last
    for(const [offset,radius,paint] of profile) {
      const center = add(p,mul(axis,offset))
      const ring = dirs.map(d=>add(center,mul(d,radius)))
      if(last) this.bridge(last,ring,paint)
      last = ring
    }
  }
  cyl(a,b,r,paint,n=12,r2=r) {
    const span=sub(b,a), axis=unit(span), [u,v]=basis(axis)
    const dirs=Array.from({length:n},(_,i)=>radial(u,v,i*tau/n))
    this.loft([dirs.map(d=>add(a,mul(d,r))),dirs.map(d=>add(b,mul(d,r2)))],paint)
  }
  bolt(p,axis,r=.025,color=CHROME,h=.017) {
    this.cyl(p,add(p,mul(axis,h)),r,color,6,r*.85)
  }
  bake(group, deform=false) {
    for(const [type,b] of this.parts) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(b.colors,3))
      if(b.uv.length) geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
      geo.setIndex(b.indices)
      geo.computeVertexNormals()
      if(deform) {
        const crumpled = b.pos.slice()
        for(let i=0;i<b.pos.length;i+=3) {
          const x=b.pos[i], y=b.pos[i+1], z=b.pos[i+2]
          const bend = clamp((x-1.65)/.74)
          const ridge = Math.max(0, 1-Math.abs(x-1.5)*2.32)
          crumpled[i] -= bend*(.31 + z*.09)
          crumpled[i+1] += .19*ridge*clamp((y-.68)*4)-bend*(.16-z*.08)
          crumpled[i+2] += bend*.003 - ridge*z*.037
        }
        geo.morphAttributes.position=[new T.Float32BufferAttribute(crumpled,3)]
      }
      const mesh = new T.Mesh(geo,finish(type))
      mesh.name = type
      mesh.castShadow = type!=='type' && type!=='lit'
      mesh.receiveShadow = type!=='lit' && !(type in LIGHTS)
      group.add(mesh)
    }
  }
}

// Indexed reflections occupy the same plane as their window, with no transparency.
// The broken diagonal sky bands remain legible when the car is only 80px long.
function windowPane(k, corners, inset=.05, flip=false) {
  const [a,b,c,d] = corners
  const at = (u,v) => mix(mix(a,b,u),mix(d,c,u),v)
  const inner = (u,v)=>at(inset+u*(1-2*inset),inset+v*(1-2*inset))
  const edge = [inner(0,0),inner(1,0),inner(1,1),inner(0,1)]
  k.bridge(corners,edge,BLACK)
  const stop = flip ? [.04,.085,.102,.284,.404,.685,.726,.95] : [.035,.16,.196,.201,.351,.682,.787,.91]
  const tones = [0x243b4b,0x355267,0x7396a4,0x4c727f,0x435f71,0x35536b,0x4a6a7c,0x334e60,0x172636]
  let l=0, h=0
  for(let i=0;i<=stop.length;i++) {
    const r = i===stop.length ? 1 : stop[i]
    const u = i===stop.length ? 1 : .141+.852*r
    const p = (left,t)=>inner((1-t)*(left?l:r)+t*(left?h:u),t)
    const a=.41+u*.084, b=.41+h*.084
    k.face([p(true,0),p(false,0),p(false,a),p(true,b)],[tones[i],'glass'],null,null,[.29,.29,.695,.695])
    k.face([p(true,b),p(false,a),p(false,1),p(true,1)],[tones[i],'glass'],null,null,[1.033,1.033,1.52,1.52])
    l=r; h=u
  }
}

// The tyre, shoulder and rim share one revolved section. Mirror only the Z axis
// so wheels on both sides use the same signed rotation about the axle.
function wheel(truck) {
  const k = new Shop(), r = truck ? .45 : .35, w = truck ? .158 : .125
  const ring = [
    [-w,.58,BLACK],[-w,.8,RUBBER],[-w+.034,.94,0x292b2b],[-w+.06,truck ? .985 : 1,BLACK],
    [w-.06,truck ? .985 : 1,RUBBER],[w-.022,.947,BLACK],[w,.88,0x272929],
    [w+.005,.76,0x252729],[w+.002,.725,0x151719],[w+.008,.687,0x303232],
    [w+.008,.6,RUBBER],[w+.015,.565,0x969fa0],[w+.017,.535,0xe7e2ce],
    [w-.018,.49,0x5d656a],[w-.022,.41,0x242f36],[w+.012,.35,0x8e9a9d],
    [w+.016,.21,truck ? 0xc5c6b7 : 0x515e65],[w+.026,.18,BLACK], [w+.05,.16,0x949e9c]
  ]
  k.lathe([0,0,0],Z,ring.filter((_,i)=>truck||![3,5,8,9,11,15].includes(i))
    .map(([z,f,col])=>[z,f*r,col]),truck?16:12)
  k.cyl([0,0,-w],[0,0,w+.053],r*.16,truck ? 0xc5c4b4 : 0x99a3a0,10)
  k.cyl([0,0,-w],[0,0,-w+.04],r*.65,BLACK,12)
  const n = truck ? 8 : 6
  for(let i=0;i<n;i++) {
    const d = radial(X,Y,tau*i/n)
    k.bolt(add(mul(d,.272*r),mul(Z,w+.016)),Z,r*.044,truck ? 0x384148 : 0xdadbcf,.018)
    k.bolt(add(mul(d,.437*r),mul(Z,w-.021)),Z,r*.076,BLACK,.011)
  }
  if(truck) {
    for(let i=0;i<24;i++) {
      const d=radial(X,Y,tau*i/24), tangent=cross(Z,d), p=mul(d,.9722*r)
      for(const s of sides) {
        const a=add(p,mul(tangent,.02)), b=add(add(p,mul(Z,w*s*.87)),mul(tangent,-.025))
        k.beam(a,b,.065,.025,0x292c2c,d)
      }
    }
  }
  const node = new T.Group()
  k.bake(node)
  return node
}

// One rigid bone per wheel keeps the four spinning tyres in one draw call.
// The geometry and bind pose are shared, each car owns its steering state.
export function axles(tyre,front,rear,radius,frontZ,rearZ) {
  const src=tyre.children[0], geo=src.geometry, a=geo.attributes
  const pos=[],col=[],idx=[],skin=[],weights=[],joints=[]
  for(const s of sides) for(const f of [true,false]) {
    const x=f?front:rear, z=(f?frontZ:rearZ)*s
    const start=pos.length/3, id=joints.length
    joints.push({x,z,f})
    for(let i=0;i<a.position.count;i++) {
      pos.push(x+a.position.getX(i),radius+a.position.getY(i),z+s*a.position.getZ(i))
      col.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i))
      skin.push(id,0,0,0)
      weights.push(1,0,0,0)
    }
    for(const i of geo.index.array) idx.push(start+i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(skin,4))
  g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return root=>{
    const mesh=new T.SkinnedMesh(g,src.material)
    mesh.name='车轮'
    const bones=joints.map(({x,z,f})=>{
      const b=new T.Bone()
      b.name=f?'front axle':'rear axle'
      b.position.set(x,radius,z)
      mesh.add(b)
      return b
    })
    mesh.bind(new T.Skeleton(bones))
    mesh.boundingSphere=g.boundingSphere.clone()
    mesh.boundingSphere.radius+=radius
    mesh.castShadow=true
    mesh.receiveShadow=true
    root.add(mesh)
    return (steer,angle)=>{
      for(let j=0;j<4;j++)bones[j].rotation.set(0,joints[j].f?steer:0,angle,'YXZ')
    }
  }
}
function opening(x,y,r,base) {
  const points = [[x-r,base]]
  for(let i=0;i<=8;i++) {
    const a=Math.PI*i/8
    points.push([x-Math.cos(a)*r, y+Math.sin(a)*r])
  }
  points.push([x+r,base])
  return points
}
function fender(k,x,y,r,base,z,depth,paint) {
  const outside = opening(x,y,r+.064,base)
  const inside = opening(x,y,r,base)
  const sign = Math.sign(z)
  k.slab([...outside,...inside.slice().reverse()],z,z+sign*depth,paint)
  k.slab([...inside,...opening(x,y,r-.021,base).reverse()],z-.13*sign,z+sign*(depth-.011),BLACK)
}
function doorTrim(k,x,y,z,side,truck) {
  const w=side*z
  k.box(x,y,w,.206,.062,.026,BLACK,.01)
  k.box(x+.012,y+.005,w+.019*side,.164,.028,.022,truck ? CHROME : TIN,.006)
  const p=[x+.075,y-.067,w]
  k.bolt(p,mul(Z,side),.017,TIN,.018)
}
function mirrors(k,x,y,z,truck) {
  for(const s of sides) {
    const color=truck ? IRON : INK
    const out=truck ? 1.061 : .962
    k.beam([x,y-.095,z*s],[x-.06,y-.057,out*s],.045,.05,BLACK,X)
    k.box(x-.066,y,out*s,.095,truck ? .19 : .104,truck ? .158 : .136,color,.024)
    k.box(x-.119,y,out*s,.014,truck ? .143 : .074,truck ? .122 : .108,[0x92b2b4,'glass'],.004)
  }
}
function bar(k,x,y,truck) {
  const L=truck ? 1.5 : 1.4
  for(const s of sides) k.box(x,y+.027,s*.49,.21,.096,.102,COAL)
  k.box(x,y+.084,0,.283,.072,L,BLACK,.028)
  k.box(x,y+.12,0,.253,.023,L-.04,TIN)
  k.box(x,y+.181,0,.234,.121,L*.24,truck? COAL : MILK,.018)
  for(const s of sides) {
    const id = truck ? 'amber' : s===1 ? 'red' : 'blue'
    const lamp = [LIGHTS[id],id]
    const c = s*L*.307
    k.box(x,y+.18,c,.259,.143,L*.368,lamp,.038)
    k.box(x-.032,y+.253,c,.125,.009,L*.284,[truck?0xffd467:s===1?0xff8783:0x77d7ff,id])
    for(const q of sides) {
      k.box(x+q*.13,y+.178,c,.012,.045,L*.254,[truck?0xffe688:s===1?0xffada2:0x9edfff,id])
      k.box(x,y+.176,c+q*.148,.267,.133,.013,COAL)
    }
  }
}
function grille(k,x,y,width,h,truck) {
  k.box(x,y,0,.066,h,width,BLACK,.024)
  const grilleWidth=truck ? .94 : .92
  k.box(x+.031,y,0,.04,h-.049,grilleWidth+.045,truck? TIN : IRON,.011)
  k.box(x+.052,y,0,.012,h-.071,grilleWidth,BLACK)
  for(let i=-1;i<=1;i++) k.box(x+.062,y+i*h*.181,0,.017,.013,grilleWidth,IRON)
  for (const s of sides) {
    const w=(width-grilleWidth)*.5
    const z=s*(width/2-w*.47)
    k.box(x+.043,y,z,.036,h*.8,w*.88,TIN,.014)
    k.box(x+.067,y,z-s*w*.07,.022,h*.654,w*.685,HEAD,.008)
    k.box(x+.064,y,z+s*w*.335,.024,h*.68,w*.145,SIGNAL,.008)
    if(truck) k.box(x+.08,y,z-.082*s,.022,h*.72,.017,COAL)
    k.box(x+.081,y+h*.195,z-s*w*.07,.006,.021,w*.635,[0xffffff,'lit'])
  }
  k.box(x+.079,y,0,.019,.065,.181,truck ? CHROME : GOLD,.007)
}
function plate(k,x,y,side,truck) {
  k.box(x,y,0,.027,.14,.441,BLACK,.011)
  k.box(x+.016*side,y,0,.009,.118,.42,truck?LEMON:MILK)
  k.print(truck ? 4:[5,10,11][k.unit],[x+.023*side,y,0],mul(Z,-side*.417),mul(Y,.108))
}
function wipers(k,x,y,z) {
  for(const s of sides) {
    const p=[x,y,s*z]
    k.cyl(p,add(p,[-.042,.057,.314]),.012,COAL,6)
    k.cyl(add(p,[-.034,.053,.11]),add(p,[-.052,.074,.479]),.015,BLACK,5)
  }
}
function stripes(k,p,right,up,count) {
  const tab = (x,y)=>add(p,add(mul(right,x/count),mul(up,y)))
  for(let i=0;i<count;i++)
    k.face([tab(i,0),tab(i+.5,0),tab(i+1,1),tab(i+.5,1)],COAL)
}
// Tapered sheet metal sections, from tail to nose, with a flat shoulder
// and a separate upper plane for hand-shaped roof, hood and trunk reflections.
function panel(k, sections, paint) {
  k.loft(sections.map(([x,base,y,w,b])=>[
    [x,base,-w],[x,base+b,-w-b],[x,y-b,-w-b],[x,y,-w],
    [x,y,w],[x,y-b,w+b],[x,base+b,w+b],[x,base,w]
  ]),paint)
}

// Irregular chips with an exposed primer edge. Each mark is placed on a corner
// that would meet a boot, a steel cable or a loading ramp during normal use.
function scrape(k,p,u,v,rust=0x884527,rim=0xffcf61) {
  const at=(x,y)=>add(p,add(mul(u,x),mul(v,y)))
  k.face([at(0,.23),at(.43,.39),at(.76,.4),at(.68,.12),at(.31,.09)],rust)
  k.face([at(.71,.43),at(1,.8),at(.89,.26),at(.76,.18)],rust)
  k.face([at(.03,.21),at(.31,.09),at(.71,.099),at(.37,-.08)],rim)
  k.face([at(.24,.61),at(.49,.91),at(.42,.66)],rust)
}
// The pickup keeps a separate wheel shell and steering bones. All the rings
// share one draw call, including the cut spokes and the tread blocks.
function truckWheel() {
  const k=new Shop(true),centre=[0,0,0]
  const alloy=0xe1d8bd, gold=0xd99138, iron=0x535769
  k.lathe(centre,Z,[
    [-.195,.27],[-.2,.427,BLACK],[-.16,.484,0x2b2b2f],[-.135,.498,BLACK],
    [.143,.498,0x222127],[.193,.465,0x303037],[.218,.425,0x22242a],
    [.219,.392,0x1a1920],[.222,.381,0x343139],[.216,.341,0x242229],
    [.224,.329,0x100f15],[.229,.314,alloy],[.223,.299,gold],
    [.151,.267,0x6d6060],[.141,.2,BLACK],[.135,.1,iron]
  ],24)
  k.cyl([0,0,-.19],[0,0,.124],.293,0x11141b,20)
  for(let i=0;i<24;i++) {
    const a=tau*i/24,d=radial(X,Y,a),t=cross(Z,d)
    const p=(r,u,z)=>add(add(mul(d,r),mul(t,u)),mul(Z,z))
    for(const s of sides) {
      k.beam(p(.497,.015,.004*s),p(.497,-.026,s*.166),.077,.022,0x28282d,d)
      k.face([p(.499,-.061,.167*s),p(.499,.014,.167*s),
        p(.455,-.014,.201*s),p(.455,-.075,.201*s)],0x333239)
    }
    // Short painted sidewall marks break up the uniform black ring at speed.
    if(i%12<4) k.face([p(.403,-.052,.223),p(.403,.046,.223),p(.418,.049,.223),
      p(.418,-.054,.223)],0xa59c84)
  }
  for(let i=0;i<5;i++) {
    const a=i*tau/5+.19, d=radial(X,Y,a), t=cross(Z,d)
    const p=(r,u,z)=>add(add(mul(d,r),mul(t,u)),mul(Z,z))
    const section=(r,w,z)=>[p(r,-w,z-.046),p(r,w,z-.046),p(r,w,z),p(r,-w,z+.016)]
    k.loft([section(.073,.064,.228),section(.17,.041,.207),section(.296,.068,.189)],
      j=>j===2?alloy:j===1?gold:iron)
    k.bolt(p(.096,0,.242),Z,.019,0xffe8bb,.016)
  }
  k.lathe(centre,Z,[[.133,.113],[.232,.117,iron],[.246,.098,0x211f27],
    [.248,.071,BLACK],[.26,.057,gold]],15)
  k.cyl([0,0,.233],[0,0,.261],.056,0xf3bd5b,10)
  const node=new T.Group()
  k.bake(node)
  return node
}

// The flare is pressed out of the quarter panel. At the arch crown the lip
// reaches past the tyre, at the rocker it tucks back against the chassis.
function truckArch(k,x,s) {
  const ring=(r,z)=>opening(x,.506,r,.425).map(([u,v])=>[u,v,s*(z-.082*clamp((.79-v)*3))])
  const bands=[[.671,1.002],[.636,1.086,YELLOW],[.609,1.153,LEMON],
    [.578,1.174,OCHRE],[.553,1.163,BLACK],[.542,.965,0x211e24]]
  let prev
  for(const [r,z,c] of bands) {
    const next=ring(r,z)
    if(prev)for(let i=1;i<next.length;i++) k.face([prev[i-1],prev[i],next[i],next[i-1]],c)
    prev=next
  }
  for(const j of [1,3,5,7]) {
    const a=Math.PI*j/8
    k.bolt([x+.595*Math.cos(a),.506+.595*Math.sin(a),s*1.156],mul(Z,s),.017,0x663b18,.013)
  }
}

function coachNose(k) {
  // The grille drops just behind the blade. Large round lamps are set into
  // recessed octagonal bezels rather than sitting on top of the grille.
  const grille=[[-.995,1.144],[-.925,.833],[-.48,.762],[.48,.762],[.925,.833],
    [.995,1.144],[.901,1.209],[-.901,1.209]]
  k.slab(grille,2.397,2.495,0x171b24,0)
  for(let i=0;i<4;i++)k.box(2.504,.852+i*.085,0,.022,.025,.984,0x414754)
  k.box(2.506,1.182,0,.054,.037,1.864,CHROME)
  k.box(2.502,.816,0,.045,.036,1.792,IRON)
  for(const s of sides) {
    const p=[2.491,1.006,s*.703]
    k.lathe(p,X,[[0,.221],[.041,.214,COAL],[.05,.2,0x8b8782],
      [.06,.176,0xffecd2],[.041,.149,0x452c22],[.046,.127,[0xffb43a,'lit']],
      [.061,.111,HEAD]],16)
    k.cyl(add(p,[.045,0,0]),add(p,[.063,0,0]),.111,[0xfffdeb,'lit'],16)
    k.box(2.557,.968,.703*s,.011,.03,.21,[0xffdf80,'lit'])
    k.box(2.513,1.007,.938*s,.034,.161,.052,SIGNAL)
    k.box(2.379,1.023,1.004*s,.141,.1,.025,BLACK)
    k.box(2.386,1.041,1.022*s,.115,.045,.019,SIGNAL)
    k.slab([[s*.041,.991],[s*.075,1.05],[s*.347,1.071],[s*.271,1.024]],2.524,2.544,CHROME,0)
    k.slab([[s*.057,.98],[s*.202,1.003],[s*.136,.963],[s*.051,.945]],2.524,2.544,TIN,0)
  }
  k.slab([[-.106,1.067],[.106,1.067],[0,.926]],2.535,2.557,0xfc9820,0)
  k.box(2.474,.64,0,.218,.328,1.99,COAL,.053)
  k.box(2.527,.736,0,.151,.073,1.963,TIN,.029)
  plate(k,2.604,.546,1,true)
}

// Panel seams follow the break in the bonnet so the two challenge paints
// can use the same stamping in the garage and in motion.
export const bonnetRidge=[[1.156,1.312],[1.335,1.403],[1.974,1.373],[2.311,1.281],[2.436,1.24]]
export const cabCrown=[[-.548,1.978],[-.392,2.036],[.383,2.034],[.663,1.997]]
export function coachRibbon(k,section,z1,z2,paint,rise=.005){
  for(let i=1;i<section.length;i++){
    const p=(j,z)=>[section[j][0],section[j][1]+rise,z]
    k.face([p(i-1,z1),p(i-1,z2),p(i,z2),p(i,z1)],paint)
  }
}

function cab(k) {
  k.box(.016,.547,0,4.87,.34,1.36,COAL,.065)
  for(const s of sides)k.box(0,.39,s*.554,4.72,.176,.153,BLACK)
  for(const x of [-1.57,1.695]) {
    k.cyl([x,.506,-.969],[x,.506,.969],.094,BLACK)
    k.cyl([x,.506,-.232],[x,.506,.232],.173,COAL,10)
  }
  k.slab([[-.539,.421],...opening(1.695,.506,.564,.421),[2.399,.457],[2.477,.74],
    [2.401,1.186],[1.15,1.236],[-.539,1.236]],-.999,.999,YELLOW)
  panel(k,[[-.54,1.177,1.315,.927,.079],[1.146,1.177,1.311,.929,.077],
    [2.238,1.137,1.262,.918,.078],[2.409,1.134,1.231,.899,.084],
    [2.49,1.139,1.198,.866,.068]],YELLOW)
  k.loft(bonnetRidge.map(([x,y])=>[[x,1.18,-.586],[x,y-.066,-.576],[x,y,-.461],
    [x,y,.461],[x,y-.066,.576],[x,1.18,.586]]),j=>j===1||j===3?LEMON:YELLOW)
  for(const s of sides) {
    truckArch(k,1.695,s)
    k.beam([1.153,1.307,.804*s],[2.29,1.257,.804*s],.014,.014,0x663b18)
    k.beam([1.166,1.314,.821*s],[2.29,1.26,.821*s],.012,.019,LEMON)
    for(let i=0;i<4;i++) {
      const x=1.19+i*.067
      k.beam([x,1.323-i*.003,.611*s],[x+.051,1.32-i*.003,.763*s],.03,.018,COAL,Y)
    }
    // One-piece door with a deep sill. The long cream sweep on the bed
    // continues across the seam and resolves underneath the door sign.
    const skin=[[-.475,.478],[.915,.478],[1.061,.853],[1.061,1.233],[-.475,1.233]]
    k.slab(skin,.988*s,1.011*s,0x663b18)
    k.slab([[-.458,.504],[.902,.504],[1.04,.849],[1.04,1.231],[-.458,1.231]],1.008*s,1.018*s,YELLOW)
    const onDoor=(points,c,z=1.023)=>k.face(points.map(([x,y])=>[x,y,s*z]),c)
    onDoor([[-.53,.984],[.138,.676],[.88,.677],[.949,.826],[.205,.8],[-.53,1.133]],0x7a2b23)
    onDoor([[-.53,1.099],[.186,.766],[.924,.763],[.964,.817],[.193,.823],[-.53,1.165]],0xffedc3,1.026)
    onDoor([[-.53,.948],[.12,.635],[.877,.631],[.888,.665],[.124,.669],[-.53,.991]],0x28202a,1.027)
    k.print(0,[.315,.993,1.038*s],[s*1.303,.101,0],[-.021*s,.358,0])
    onDoor([[-.174,.806],[.603,.862],[.838,.911],[.728,.847],[.461,.818],[-.215,.782]],0x72201a,1.032)
    doorTrim(k,-.289,1.167,1.026,s,true)
    k.box(.181,.451,1.03*s,1.669,.15,.173,COAL,.028)
    k.box(.158,.493,1.11*s,1.543,.04,.069,TIN)
    k.box(.235,.55,1.026*s,1.328,.049,.018,OCHRE)
    for(const [x,y,w] of [[-.415,.591,.201],[.603,.569,.226],[-.386,.559,.11]])
      scrape(k,[x,y,1.039*s],[w,0,0],[0,.037,0])
  }
  const frontAt=(s,v)=>[1.149-.603*v,1.31+v*.61,s*(.979-v*.145)]
  const rearAt=(s,v)=>[-.542+.093*v,1.31+v*.61,s*(.979-v*.145)]
  for(const s of sides) {
    const side=(u,v)=>mix(rearAt(s,v),frontAt(s,v),u)
    const shape=(l,r,b,t)=>[side(l,b),side(r,b),side(r,t),side(l,t)]
    k.face(shape(0,1,0,.04),YELLOW)
    k.face(shape(0,1,.962,1),YELLOW)
    k.face(shape(0,.115,.04,.962),YELLOW)
    k.face(shape(.948,1,.04,.962),LEMON)
    windowPane(k,shape(.115,.948,.04,.962),.043)
    k.beam(side(.114,.065),side(.115,.964),.023,.021,CHROME)
    k.beam(side(.805,.021),side(.86,.986),.021,.041,BLACK)
    k.box(.29,1.307,.986*s,1.647,.038,.052,BLACK)
    k.box(.254,1.326,1.001*s,1.537,.015,.026,TIN)
    k.beam([.899,1.333,.98*s],[.797,1.422,1.116*s],.048,.045,COAL,X)
    k.box(.815,1.45,1.153*s,.151,.142,.213,COAL,.044)
    k.box(.741,1.447,1.154*s,.023,.109,.168,[0x7d9db1,'glass'],.018)
    k.box(.89,1.468,1.148*s,.023,.073,.173,YELLOW,.02)
  }
  windowPane(k,[frontAt(-1,0),frontAt(1,0),frontAt(1,1),frontAt(-1,1)],.047,true)
  windowPane(k,[rearAt(-1,0),rearAt(1,0),rearAt(1,1),rearAt(-1,1)],.092)
  panel(k,cabCrown.map(([x,y])=>[x,1.885,y,.811,.052]),YELLOW)
  for(const s of sides) {
    k.beam([-.408,1.936,.868*s],[.633,1.932,.868*s],.044,.035,LEMON)
    k.beam([-.449,1.913,.864*s],[.653,1.907,.864*s],.014,.031,OCHRE)
    k.beam([1.104,1.37,s*.154],[1.057,1.42,s*.748],.015,.023,BLACK,Y)
  }
  coachNose(k)
  // Split outboard amber pods leave a clear slot for the folded skyhook.
  for(const s of sides) {
    const z=.584*s
    k.box(-.114,2.07,z,.276,.103,.307,BLACK,.03)
    k.box(-.117,2.125,z,.36,.079,.396,TIN,.034)
    k.box(-.112,2.211,z,.344,.117,.394,[0xff5d0d,'amber'],.045)
    k.box(-.108,2.269,z,.23,.024,.312,[0xffcf61,'amber'])
    for(const t of sides)k.box(-.114+t*.17,2.208,z,.019,.044,.279,[0xffdc83,'amber'])
  }
}

function recoveryBed(k) {
  const outline=[[-2.497,.472],...opening(-1.57,.506,.562,.423),
    [-.556,.423],[-.556,1.22],[-2.373,1.219],[-2.497,1.102]]
  k.slab(outline,-1,1,YELLOW)
  k.box(-1.47,1.219,0,1.858,.043,1.879,COAL)
  for(let i=-5;i<=5;i++)k.box(-1.512,1.245,i*.134,1.79,.024,.029,0x44424a)
  for(const s of sides) {
    const n=mul(Z,s)
    truckArch(k,-1.57,s)
    k.box(-2.216,.33,s*.921,.053,.437,.361,BLACK)
    k.box(-2.247,.153,s*.921,.017,.037,.358,0xc13622)
    k.slab([[-2.488,1.127],[-2.391,1.054],[-.558,1.054],[-.558,1.343],
      [-1.697,1.33],[-2.492,1.31]],s*.872,s*1.013,YELLOW)
    k.beam([-2.47,1.304,s*.932],[-.562,1.342,s*.932],.07,.167,LEMON)
    k.beam([-2.47,1.344,s*.951],[-.569,1.382,s*.951],.016,.109,0xffedc3)
    for(const x of [-2.295,-.715]) {
      const y=1.349+(x+2.47)*.02
      k.box(x,y,s*.939,.147,.042,.185,COAL)
      k.bolt([x,y+.024,s*.943],Y,.035,TIN)
    }
    const sweep=(pts,col,depth)=>k.face(pts.map(([u,v])=>[u,v,depth*s]),col)
    sweep([[-2.456,1.148],[-.883,1.125],[-.555,.997],[-.555,1.124],[-.886,1.259],[-2.452,1.264]],0x7a2b23,1.018)
    sweep([[-2.431,1.233],[-.874,1.225],[-.555,1.109],[-.555,1.179],[-.881,1.289],[-2.449,1.289]],0xffedc3,1.021)
    for(const x of [-2.288,-2.111,-1.934]){
      sweep([[x,1.148],[x+.069,1.148],[x+.194,1.262],[x+.142,1.262]],0xffc447,1.024)
    }
    // Twin buttresses on the cab back carry the load from the roof fairlead.
    const top=[-.63,2.027,s*.802]
    k.cyl([-1.084,1.354,.951*s],top,.067,COAL,8)
    k.cyl([-.629,1.32,.846*s],top,.061,IRON,8)
    k.box(-.651,2.047,s*.683,.153,.137,.232,COAL,.029)
    k.box(-.737,2.046,s*.683,.021,.057,.157,HEAD)
    k.box(-.718,.748,1.008*s,.232,.256,.027,OCHRE)
    k.box(-.718,.75,1.024*s,.193,.208,.017,YELLOW)
    k.box(-.718,.806,1.039*s,.1,.034,.018,COAL)
    scrape(k,[-2.446,.799,1.008*s],[.16,-.019,0],[0,.061,0])
  }
  k.cyl([-.628,2.035,-.815],[-.628,2.035,.815],.071,COAL,10)
  for(const y of [1.467,1.681,1.884])k.box(-.61,y,0,.045,.034,1.593,IRON)
  // The drum winds between the two cheeks of the pivot, above the deck.
  const pin=[-1.055,1.533,0], nose=[-2.365,1.18,0]
  k.cyl(add(pin,mul(Z,-.529)),add(pin,mul(Z,.529)),.193,BLACK,20)
  for(let i=-7;i<=7;i++) {
    const p=add(pin,mul(Z,i*.041))
    k.cyl(add(p,mul(Z,-.018)),add(p,mul(Z,.018)),.213,i%3 ? TIN : CHROME,14)
  }
  for(const s of sides) {
    const n=mul(Z,s)
    const from = (p,d) => add(p,mul(n,d))
    k.cyl(from(pin,.311),from(pin,.374),.26,COAL,16)
    const pivot=[[-1.313,1.151],[-1.28,1.518],[-1.153,1.791],[-.942,1.791],[-.751,1.151]]
    k.slab(pivot,s*.395,s*.542,YELLOW)
    const a=from(pin,.463), b=from(nose,.167)
    k.beam(a,b,.221,.162,COAL)
    k.beam(add(a,[0,.038,0]),add(b,[0,.038,0]),.174,.181,YELLOW)
    k.cyl(from(pin,.416),from(pin,.622),.153,IRON,12)
    k.bolt(from(pin,.622),n,.095,TIN,.034)
    k.bolt(from(pin,.657),n,.05,BLACK,.023)
    const ram=[-1.016,1.224,s*.739], piston=[-1.935,1.313,s*.254]
    k.bolt([-1.935,1.313,s*.334],n,.069,IRON,.056)
    k.cyl(ram,piston,.051,CHROME,10)
    k.cyl(ram,mix(ram,piston,.56),.083,0x912f17,10)
    k.cyl(mix(ram,piston,.48),mix(ram,piston,.59),.09,COAL,10)
    k.box(ram[0],ram[1],ram[2],.187,.185,.182,IRON,.02)
    k.bolt(from(ram,.085),n,.055,CHROME)
  }
  k.cyl([-1.027,1.735,0],[-2.368,1.345,0],.034,TIN,8)
  k.cyl([-2.362,1.178,-.247],[-2.362,1.178,.247],.143,BLACK,14)
  for(const s of sides) {
    k.cyl([-2.363,1.178,s*.101],[-2.363,1.178,s*.185],.175,IRON,14)
    k.bolt([-2.362,1.178,s*.244],mul(Z,s),.062,TIN,.031)
  }
  k.box(-2.512,1.02,0,.129,.305,.523,BLACK,.036)
  // Wide smoked tail panel, four inset red lenses, and a stepped bumper.
  // Leave the middle lane clear to y=1.08 for either live fairlead.
  k.box(-2.502,.999,0,.116,.525,2.059,0x24202a,.053)
  k.box(-2.524,1.264,0,.116,.06,2.009,LEMON,.022)
  k.box(-2.557,1.211,0,.027,.023,1.908,TIN)
  k.box(-2.551,.777,0,.044,.055,1.963,0x11141c)
  k.box(-2.559,.643,0,.214,.244,2.142,0x272631,.062)
  k.box(-2.564,.719,0,.217,.045,2.07,TIN,.019)
  k.box(-2.539,.492,0,.191,.104,1.98,BLACK,.029)
  for(const s of sides) {
    const z=.206*s, y=1.021+.112*s
    k.cyl([-2.566,y,-.188],[-2.566,y,.188],.042,TIN,10)
    k.cyl([-2.58,.882,z],[-2.58,1.159,z],.038,CHROME,10)
    k.box(-2.558,1.007,s*.73,.06,.361,.54,0x120f18,.029)
    const rear=[-1,0,0]
    for(const [u,r] of [[.846,.136],[.589,.103]]) {
      const p=[-2.585,1.018,u*s]
      k.lathe(p,rear,[[0,r*1.12],[.023,r,IRON],[.037,r*.94,0x9d2222],
        [.044,r*.813,[0xff2c15,'lit']],[.043,r*.568,[0xff9c52,'lit']],
        [.029,r*.519,0x8d1516]],14)
      k.cyl(add(p,mul(rear,.014)),add(p,mul(rear,.03)),r*.52,[0xd5190d,'lit'],14)
    }
    k.box(-2.583,.837,.693*s,.032,.038,.129,HEAD)
    k.box(-2.583,.837,.879*s,.032,.038,.174,SIGNAL)
    k.box(-2.469,1.024,1.036*s,.139,.229,.028,0x461c23)
    k.box(-2.49,1.051,1.057*s,.108,.136,.021,BRAKE)
    k.box(-2.656,.621,.869*s,.039,.063,.254,BRAKE)
    k.box(-2.626,.566,.366*s,.205,.24,.122,BLACK,.025)
    k.box(-2.735,.576,.366*s,.039,.118,.067,TIN)
    for(let j=0;j<2;j++){
      const z=s*(.443+j*.143)
      k.face([[-2.675,.571,z],[-2.675,.571,z+s*.081],[-2.675,.684,z+s*.153],
        [-2.675,.684,z+s*.072]],0xffae20)
    }
  }
  plate(k,-2.673,.621,-1,true)
}

function flare(k,x,y,z,id) {
  if(!flareMap) {
    const size=64, pixels=new Uint8Array(size*size*4)
    for(let i=0; i<size*size;i++) {
      const r=Math.hypot(i%size-31.5,Math.floor(i/size)-31.5)/32
      pixels.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-r),2.45))],i*4)
    }
    flareMap=new T.DataTexture(pixels,size,size)
    flareMap.magFilter=T.LinearFilter
    flareMap.needsUpdate=true
  }
  const glow = new T.Sprite(new T.SpriteMaterial({
    map:flareMap,color:LIGHTS[id],depthWrite:false,transparent:true,blending:T.AdditiveBlending
  }))
  glow.name = id+' glow'
  glow.scale.set(1.2,1.2,1)
  glow.position.set(x,y,z)
  k.add(glow)
}

const templates = new Map()
function prototype(truck,unit) {
  const body = new T.Group()
  body.name='coachwork'
  const k = new Shop(!truck)
  k.unit=unit
  if(truck) { cab(k); recoveryBed(k) }
  else patrol(k)
  k.bake(body,!truck)
  for(const s of sides) {
    flare(body,truck ? -.114 : .085,truck ? 2.231 : 1.773,
      s*(truck ? .584 : .43),truck ? 'amber' : s===1 ? 'red' : 'blue')
  }
  return { body, wheels:truck ? axles(truckWheel(),1.695,-1.57,.506,.932,.946)
                              : axles(wheel(false),1.505,-1.483,.35,.826,.826) }
}

function buildVehicle(truck,unit=0) {
  const result = new T.Group()
  result.name=truck?'南湾拖车':'南湾巡逻车'
  const key=truck?'truck':'patrol-'+unit
  if(!templates.has(key)) templates.set(key,prototype(truck,unit))
  const model=templates.get(key), body=model.body.clone()
  result.add(body)
  // Geometry is immutable. Instances own their blink phase, wheel spin and damage.
  const lamps = [], surfaces=[]
  for(const part of body.children) {
    part.material=part.material.clone()
    const kind=part.name.split(' ')[0]
    if(kind in LIGHTS) lamps.push(part)
    else surfaces.push(part)
  }
  const radius=truck ? .506 : .35, wheels=model.wheels(result)
  let last=NaN,angle=0,wear=-1
  result.userData.update = ({time=0,speed=0,steer=0,roll=0,pitch=0,damage=0,showroom=false}={}) => {
    const dt=Number.isFinite(last) ? Math.max(0,time-last) : 0
    angle=showroom || time<last ? 0 : (angle-speed*dt/radius)%tau
    last=showroom?NaN:time
    wheels(steer,angle)
    const d=truck?0:clamp(damage)
    body.rotation.set(roll,0,pitch,'ZXY')
    body.position.y=-.043*d
    if(wear!==d) {
      for(const mesh of surfaces) {
        mesh.material.color.setScalar(1-d*.54)
        if(mesh.morphTargetInfluences) mesh.morphTargetInfluences[0]=d
      }
      wear=d
    }
    for(const lamp of lamps) {
      const phase=lamp.name.startsWith('blue') ? .5 : 0
      const cycle=time*(truck?1.9:2.65)+phase+unit*.264
      const u=cycle-Math.floor(cycle)
      const intensity=truck?Math.pow(Math.max(0,Math.cos(tau*u)),3)
        : u<.17 || (u>.24 && u<.404) ? 1 : 0
      if(lamp.isSprite) lamp.material.opacity=intensity*(1-d)*1.12
      else lamp.material.color.setScalar((.67+intensity*1.64)*(1-d*.8))
    }
  }
  result.userData.update()
  last=NaN
  return result
}

export function makeTruck() { return buildVehicle(true) }
export function makeCop(unit=0) { return buildVehicle(false,Math.abs(unit|0)%3) }

// Shared bodywork tools for the other vehicles in the garage.
export {Shop, add, sub, mul, mix, X, Y, Z, sides, tau, clamp, panel, opening, windowPane,
  stripes, scrape, COAL, BLACK, TIN, IRON, CHROME, MILK, INK, HEAD, BRAKE, SIGNAL,
  YELLOW, LEMON, OCHRE, RUBBER}

function patrol(k) {
  // Black and ivory four-door saloon. The lower belt has separate wheel cut-outs
  // so the front tyres can steer clear of the wing.
  k.box(0,.379,0,4.374,.268,1.39,COAL,.058)
  const base=[
    [-2.294,.351],...opening(-1.483,.35,.397,.31),...opening(1.505,.35,.397,.31),
    [2.257,.332],[2.306,.65],[2.176,.793],[.937,.91],[-1.458,.961],[-2.278,.856]
  ]
  k.slab(base,-.923,.923,INK)
  panel(k,[[-2.31,.722,.936,.804,.048],[-2.221,.738,.972,.864,.073],
    [-1.506,.749,1.009,.889,.062],[1.04,.738,.978,.883,.064],
    [1.503,.713,.945,.883,.064],[2.168,.657,.897,.85,.068],[2.301,.604,.831,.833,.049]],INK)
  // Door frames meet halfway up the B pillar.
  const at=(u,v,s) => mix([-1.515+.69*v,1.003+.436*v,s*(.907-.174*v)],
    [1.094-.697*v,.962+.477*v,s*(.907-.174*v)],u)
  for(const s of sides) {
    const door=(l,r,b,t) => [at(l,b,s),at(r,b,s),at(r,t,s),at(l,t,s)]
    k.face(door(0,1,0,.049),INK)
    k.face(door(0,1,.951,1),MILK)
    k.face(door(0,.106,.049,.951),MILK)
    k.face(door(.953,1,.049,.951),INK)
    windowPane(k,door(.106,.51,.049,.951),.047)
    k.face(door(.51,.542,.049,.951),BLACK)
    windowPane(k,door(.542,.953,.049,.951),.047,true)
    k.slab([[-1.202,.777],[-1.093,.547],[-1.002,.363],[-.181,.363],[-.181,.969],[-1.221,.991]],
      s*.923,s*.956,MILK)
    k.slab([[-.162,.361],[.941,.361],[1.076,.693],[1.058,.95],[-.162,.971]],s*.923,s*.956,MILK)
    k.beam([-1.184,.985,.947*s],[1.048,.96,.947*s],.025,.017,TIN)
    k.box(-.052,.464,.964*s,2.065,.081,.036,BLACK,.009)
    k.box(-.052,.493,.984*s,2.051,.012,.01,IRON)
    k.box(-.052,.34,.93*s,2.11,.086,.09,INK,.02)
    for(const x of [1.505,-1.483]) {
      fender(k,x,.35,.387,.298,.931*s,.044,INK)
    }
    for(const x of [-.986,-.013]) doorTrim(k,x,.888,.958,s,false)
    k.print(1,[.487,.687,.96*s],mul(X,s*.767),mul(Y,.294))
    // Six-point brass emblem with a blue roundel on the rear door.
    const sign=[-.64,.703,.958*s]
    const star = Array.from({length:12},(_,i)=>{
      const r=i%2 ? .105 : .167, a=i*tau/12
      return [sign[0]+Math.sin(a)*r,sign[1]+Math.cos(a)*r]
    })
    k.slab(star,.956*s,.966*s,BRASS)
    k.cyl(sign,add(sign,[0,0,.015*s]),.105,GOLD,12)
    k.cyl(sign,add(sign,[0,0,.022*s]),.077,INK,12)
    k.bolt(add(sign,[0,0,.022*s]),mul(Z,s),.047,GOLD,.006)
    k.box(2.127,.709,s*.936,.172,.073,.022,SIGNAL,.009)
    k.box(-2.186,.79,s*.932,.175,.099,.03,BRAKE,.012)
  }
  windowPane(k,[at(1,0,-1),at(1,0,1),at(1,1,1),at(1,1,-1)],.062,true)
  windowPane(k,[at(0,0,-1),at(0,0,1),at(0,1,1),at(0,1,-1)],.062)
  panel(k,[[-.867,1.42,1.492,.68,.026],[-.637,1.416,1.532,.708,.04],[.227,1.416,1.523,.702,.036],
    [.457,1.421,1.47,.694,.021]],MILK)
  k.print([3,8,9][k.unit],[-.424,1.534,0],mul(Z,.832),[.397,-.004,0])
  mirrors(k,.873,1.041,.878,false)
  wipers(k,1.055,.986,.389)
  bar(k,.085,1.518,false)
  k.cyl([-1.974,.99,-.636],[-2.066,1.642,-.662],.011,BLACK,6,.005)
  k.cyl([-1.974,.967,-.636],[-1.974,1.035,-.636],.041,IRON,8,.024)
  grille(k,2.289,.664,1.83,.267,false)
  k.box(2.276,.39,0,.212,.213,1.931,INK,.047)
  k.box(2.314,.441,0,.122,.078,1.904,IRON,.023)
  k.box(2.334,.371,0,.1,.096,1.906,BLACK,.02)
  k.box(-2.294,.465,0,.188,.22,1.938,INK,.043)
  k.box(-2.319,.511,0,.135,.07,1.923,IRON,.023)
  k.box(-2.329,.433,0,.116,.097,1.92,BLACK,.023)
  for(const s of sides) {
    k.box(2.332,.574,s*.463,.103,.467,.058,COAL,.021)
    k.box(2.364,.579,s*.463,.053,.455,.064,BLACK,.012)
    k.box(-2.309,.768,s*.583,.078,.179,.614,BLACK,.022)
    k.box(-2.352,.781,s*.554,.028,.133,.518,BRAKE,.013)
    k.box(-2.35,.773,s*.845,.023,.133,.076,SIGNAL,.011)
    k.box(-2.365,.782,s*.58,.007,.017,.555,0x8b2e24)
    k.box(-2.356,.777,s*.383,.022,.063,.111,HEAD)
    k.box(-2.367,.782,s*.568,.008,.116,.015,0x76211c)
    k.beam([1.121,.978,s*.609],[1.484,.95,s*.588],.014,.017,0x36424a)
    k.beam([1.484,.95,s*.588],[2.156,.899,s*.512],.014,.017,0x36424a)
  }
  k.box(2.344,.776,0,.047,.045,.884,COAL,.015)
  k.box(-2.307,.81,0,.041,.076,.37,IRON,.01)
  plate(k,2.368,.391,1,false)
  plate(k,-2.366,.638,-1,false)
  k.cyl([-2.108,.274,.627],[-2.388,.274,.627],.058,TIN)
}

const TEAL=0x215054, PATINA=0x347071, BAND=0x3e5457, GRUNGE=0x233d41

function dial(k,p,axis,roof) {
  const [u,v]=basis(axis)
  const scale=roof ? 1.16 : 1
  const lift=(height,rad=0,a=0) => add(add(p,mul(axis,height)),mul(radial(u,v,a),scale*rad))
  k.cyl(lift(-.012),lift(.023),.493*scale,BLACK,32)
  k.lathe(p,axis,[
    [.015,.497],[.052,.475,BRASS],[.059,.456,EDGE],[.059,.389,GOLD],
    [.04,.367,BRASS],[.036,.327,GRUNGE],[.05,.305,GOLD],[.052,.297,EDGE],[.044,.279,BRASS],
  ].map(([z,r,c])=>[z,r*scale,c]),32)
  k.cyl(lift(.019),lift(.041),.365*scale,GRUNGE,32)
  for(let i=0;i<36;i++) {
    const a=tau*i/36, big=i%3===0
    k.beam(lift(.061,big ? .395 : .42,a),lift(.061,.45,a),big ? .024 : .011,.006,BLACK,axis)
  }
  // On the roof the brass drum carries the towing eye. The front has an open
  // three-spoke handle so the dial can be read between the spokes.
  if(roof) {
    k.cyl(lift(.035),lift(.071),.281,IRON,16,.264)
    k.cyl(lift(.071),lift(.087),.244,BRASS,16,.22)
    k.cyl(lift(.087),lift(.101),.186,COAL,12,.164)
    for(let i=0;i<6;i++) k.bolt(lift(.077,.191,tau*i/6),axis,.033,CHROME,.018)
    k.box(0,p[1]+.121,0,.175,.082,.228,BRASS,.02)
    k.cyl([-.104,p[1]+.142,0],[.104,p[1]+.142,0],.056,GOLD,10)
  } else {
    const r=.342
    k.lathe(p,axis,[[.08,r-.032],[.08,r+.024,BRASS],[.103,r+.037,GOLD],[.123,r+.023,EDGE],
      [.125,r-.022,GOLD],[.109,r-.047,BRASS],[.08,r-.032,GOLD]],28)
    for(let i=0;i<3;i++) {
      const a=tau*i/3+.55
      k.beam(lift(.097,.036,a),lift(.102,r,a),.053,.037,GOLD,axis)
      k.bolt(lift(.124,r-.004,a),axis,.026,BRASS,.008)
    }
    k.cyl(lift(.04),lift(.125),.147,BRASS,12,.124)
    k.cyl(lift(.125),lift(.141),.121,GOLD,12,.111)
    k.cyl(lift(.141),lift(.152),.069,COAL,8,.059)
  }
}

function vault(k) {
  k.box(-.107,.999,0,1.689,1.928,1.832,GRUNGE,.077)
  k.box(-.08,1.012,0,1.634,1.858,1.842,TEAL,.043)
  // Deep backing, machined frame, gasket and projecting door.
  k.box(.687,.996,0,.13,1.909,1.873,BAND,.049)
  k.box(.74,1.005,0,.054,1.749,1.692,BLACK,.023)
  k.box(.768,1.005,0,.064,1.644,1.604,PATINA,.026)
  k.box(.787,1.005,0,.04,1.573,1.535,TEAL,.013)
  k.box(-.084,.123,0,1.752,.174,1.886,COAL,.049)
  k.box(-.088,.065,0,1.75,.13,1.835,IRON,.033)
  k.box(-.089,1.891,0,1.745,.129,1.9,BAND,.041)
  k.box(-.038,1.942,0,1.69,.041,1.776,PATINA,.016)
  k.box(-.016,1.955,0,1.606,.039,1.695,TEAL,.017)
  for(const s of sides) {
    const n=mul(Z,s)
    // Heavy steel corner straps and their brass rivets.
    for(const x of [-.871,.666]) {
      k.box(x,1.007,s*.917,.149,1.802,.085,BAND,.021)
      k.box(x-.034,1.011,s*.949,.019,1.701,.022,TIN)
      for(const y of [.217,1.79]) {
        k.box(x,y,.922*s,.169,.269,.071,IRON,.018)
        k.bolt([x,y,.949*s],n,.041,GOLD,.011)
      }
    }
    k.box(-.095,1.009,s*.919,1.294,1.494,.036,GRUNGE,.014)
    k.box(-.095,1.009,s*.936,1.223,1.418,.026,TEAL,.009)
    for(const d of sides) {
      const x = -.095+d*.556
      k.box(x,1.009,s*.95,.014,1.263,.006,BRASS)
      k.box(-.095,1.009+d*.637,s*.95,1.125,.014,.006,BRASS)
      const t=d*.696, z=s*.713
      k.box(t,1.977,z,.249,.06,.274,BAND,.023)
      k.bolt([t,2.004,z],Y,.057,GOLD,.017)
      k.bolt([.809,1.005+d*.601,s*.58],X,.035,GOLD,.018)
    }
    k.box(.809,1.007,s*.654,.005,1.351,.017,GOLD)
    k.box(.809,1.007+s*.671,0,.005,.017,1.318,GOLD)
    k.box(.6264*s,1.977,0,.014,.008,1.316,BRASS)
    k.box(0,1.978,s*.66,1.263,.01,.014,BRASS)
    // Foundry mark on both flanks, reminiscent of a square-holed coin.
    const coin = [-.1,1.154,.951*s]
    k.lathe(coin,n,[[0,.334],[.008,.303,GOLD],[.008,.233,GOLD],[.003,.221,EDGE]],24)
    for(const d of sides) {
      k.box(-.1+d*.1,1.154,.957*s,.039,.235,.006,GOLD)
      k.box(-.1,1.154+.1*d,.957*s,.163,.039,.006,GOLD)
    }
    k.print(2,[-.1,.648,.954*s],mul(X,s*1.066),mul(Y,.228))
    k.box(.781,1.015+s*.449,.796,.153,.385,.149,GRUNGE,.026)
    const y=1.015+s*.449
    k.cyl([.846,y-.186,.799],[.846,y+.185,.799],.086,IRON,12)
    for(const d of sides) {
      k.cyl([.846,y+.137*d,.799],[.846,y+.181*d,.799],.097,GOLD,12)
      k.bolt([.846,y+.18*d,.799],mul(Y,d),.051,TIN,.019)
    }
    k.box(.808,y,-.703,.084,.175,.115,IRON,.014)
    k.bolt([.85,y,-.703],X,.045,GOLD,.018)
    for(const [x,w,h] of [[.48,.12,.404],[-.451,.163,.463],[-.392,.071,.491],[.32,.08,.349]]) {
      k.face([[x-w,h,.951*s],[x,h+.012,.951*s],[x-.055,h+.026,.951*s]],IRON)
    }
  }
  k.box(.815,1.578,0,.024,.124,.576,GRUNGE,.011)
  k.print(6,[.833,1.58,0],mul(Z,-.51),mul(Y,.087))
  // Recessed service cover on the back, with two clamping rails.
  k.box(-.954,1.028,0,.012,1.58,1.404,BAND)
  k.box(-.956,1.028,0,.009,1.507,1.317,TEAL)
  for(const s of sides) {
    k.box(-.957,1.028,s*.578,.011,1.398,.079,GRUNGE)
    for(const y of [.401,1.026,1.66])
      k.bolt([-.96,y,s*.578],mul(X,-1),.042,GOLD,.009)
  }
  k.box(-.958,1.212,0,.009,.211,.689,GRUNGE)
  k.print(7,[-.964,1.216,0],mul(Z,.605),mul(Y,.147))
  for(const y of [.566,.68,.794,.908]) {
    k.box(-.958,y,0,.009,.073,.722,GRUNGE)
    k.box(-.96,y-.039,0,.008,.011,.716,PATINA)
  }
  dial(k,[.808,1.008,0],X,false)
  dial(k,[0,1.951,0],Y,true)
}

let safeModel
export function makeSafe() {
  if(!safeModel) {
    safeModel=new T.Group()
    safeModel.name='南湾银行'
    const k = new Shop()
    vault(k)
    // Height over the lid is 2.02, the shackle crown reaches 2.06.
    for(const batch of k.parts.values()) {
      for(let i=0;i<batch.pos.length;i+=3) {
        const y=batch.pos[i+1]
        batch.pos[i] *= batch.pos[i]<0 ? .9907 : 1
        batch.pos[i+1]= y<=2.052 ? y*(2.02/2.052) : 2.02+(y-2.052)*.424
      }
    }
    k.bake(safeModel)
  }
  return safeModel.clone()
}
