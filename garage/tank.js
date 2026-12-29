import * as T from '../vendor/three.module.js'
import {Shop, X,Y,Z, sides, mul, add, mix, clamp,tau, panel, scrape, COAL, BLACK,
  TIN, IRON, MILK, RUBBER} from './vehicles.js'

const hull=0x687449, sun=0x8b925e, shade=0x424e35, deep=0x303f31, rim=0xadad79
const chain=0x44433b, gun=0x454d40, gold=0xf5c759

function runningGear(k) {
  k.box(-.063,.799,0,5.433,.746,2.34,deep,.13)
  for(const s of sides) {
    const normal=mul(Z,s)
    const surround=[[-2.332,.073],[2.332,.073],[2.735,.357],[2.939,.622],
      [2.911,.913],[2.617,1.177],[-2.617,1.177],[-2.911,.913],[-2.939,.622],[-2.735,.357]]
    k.slab(surround,s*1.027,s*1.548,BLACK)
    for(const x of [-2.572,-1.959,-1.176,-.392,.392,1.176,1.959,2.572]) {
      const high=Math.abs(x)>2.4, center=[x,high?.767:.474,s*1.543], r=high?.314:.389
      k.lathe(center,normal,[[-.118,r*.955],[.042,r,RUBBER],[.056,r*.873,0x2e2e28],
        [.056,r*.791,hull],[.033,r*.704,shade],[.051,r*.385,deep],[.079,r*.293,sun]],12)
      k.cyl(add(center,mul(normal,.069)),add(center,mul(normal,.098)),r*.31,shade,8,.085)
      if(high) for(let i=0;i<6;i++){
        const a=i*tau/6
        k.bolt(add(center,[Math.sin(a)*.171,Math.cos(a)*.171,s*.049]),normal,.032,BLACK,.008)
      }
    }
  }
}

// A belt segment advances to its neighbour, then wraps by an exact pitch.
// The two tracks share one morph target and a single draw call.
const trackPath=[[-2.278,.048],[2.278,.048],[2.785,.353],[2.972,.576],[2.994,.893],
  [2.767,1.14],[2.448,1.191],[-2.448,1.191],[-2.767,1.14],[-2.994,.893],[-2.972,.576],[-2.785,.353]]
const treadCount=54
const lengths=trackPath.map(([x,y],i)=>{
  const b=trackPath[(i+1)%trackPath.length]
  return Math.hypot(x-b[0],y-b[1])
})
const step=lengths.reduce((a,b)=>a+b,0)/treadCount
function station(i,z) {
  let d=((i+treadCount)%treadCount)*step,id=0
  while(d>lengths[id] && id<lengths.length-1){d-=lengths[id];id++}
  return [...mix(trackPath[id],trackPath[(id+1)%trackPath.length],d/lengths[id]),z]
}
function treads(parent) {
  const build=offset=>{
    const k=new Shop(true)
    for(const s of sides) for(let i=offset;i<treadCount+offset;i++) {
      const p=t=>station(i+t,1.342*s)
      k.beam(p(.022),p(.98),.071,.612,chain)
      k.beam(p(.19),p(.39),.092,.634,0x666760)
    }
    return k
  }
  const neutral=build(0), next=build(1),node=new T.Group()
  neutral.bake(node)
  const geo=node.children[0].geometry
  geo.morphAttributes.position=[new T.Float32BufferAttribute(next.parts.get('paint').pos,3)]
  node.children[0].updateMorphTargets()
  node.name='双履带'
  parent.add(node)
}
function glacis(k) {
  panel(k,[[-2.925,.938,1.432,1.059,.121],[-2.467,.904,1.592,1.166,.138],
    [1.59,.819,1.592,1.146,.133],[2.936,.641,1.124,1.102,.153],[3.028,.85,.983,1.051,.052]],hull)
  for(const s of sides) {
    // Side bins alternate in depth and value. Heavy angled plates protect the front.
    k.box(-.032,1.235,s*1.306,5.841,.127,.737,shade,.051)
    for(let i=0;i<6;i++) {
      const x=-2.405+i*.933
      k.box(x,1.399,s*1.452,.917,.237,.431,i%2?hull:shade,.036)
      k.box(x,1.525,s*1.465,.887,.041,.412,i%2?sun:hull,.011)
      k.slab([[x-.47,1.306],[x-.444,.858],[x+.397,.858],[x+.445,1.306]],s*1.61,s*1.673,i%2?shade:hull)
      k.box(x-.035,1.282,s*1.676,.827,.032,.017,sun)
      for(const t of sides) k.bolt([x+.334*t,1.189,1.674*s],mul(Z,s),.031,rim)
    }
    k.beam([2.617,1.452,s*1.374],[3.039,1.117,s*1.374],.113,.632,hull)
    k.box(2.887,1.016,s*1.38,.123,.322,.641,deep)
    k.box(2.301,1.456,s*.958,.294,.192,.383,shade,.042)
    k.cyl([2.386,1.49,s*.947],[2.564,1.49,s*.947],.138,deep,10)
    k.cyl([2.566,1.49,s*.947],[2.581,1.49,s*.947],.106,0xffe8ab,10)
    k.box(2.513,1.622,s*.947,.222,.037,.303,sun)
    k.box(2.972,.865,s*.754,.168,.237,.146,gun,.046)
    k.bolt([3.046,.898,s*.754],X,.044,TIN)
    k.box(-2.922,1.255,s*1.299,.066,.122,.23,0xa5291e)
    // Exhaust cans and tow cables
    const a=[-2.619,1.603,s*.991],b=[-1.604,1.603,s*.991]
    k.cyl(a,b,.171,shade,10)
    for(const t of [.139,.787]) k.cyl(mix(a,b,t),mix(a,b,t+.079),.183,deep,10)
    k.cyl(a,add(a,[-.33,.052,0]),.118,gun,9)
    k.cyl(add(a,[-.332,.052,0]),add(a,[-.356,.053,0]),.088,BLACK,9)
    k.cyl([-2.941,1.202,s*.984],[-2.971,.881,0],.041,IRON,6)
    k.beam([1.666,1.582,s*.601],[2.843,1.171,s*.601],.045,.086,shade)
  }
  k.box(-2.005,1.585,0,.866,.06,1.39,deep)
  for(let i=0;i<9;i++) k.box(-2.348+i*.084,1.624,0,.043,.05,1.313,hull)
  k.box(1.484,1.615,-.238,.601,.167,.83,shade,.063)
  k.box(1.807,1.638,-.238,.067,.079,.521,0x12282b)
  k.box(1.78,1.717,-.238,.153,.043,.687,sun)
  k.beam([2.124,1.431,0],[2.633,1.253,0],.064,1.141,sun)
  k.box(2.552,1.325,0,.073,.073,1.394,shade)
  k.cyl([0,1.503,0],[0,1.739,0],1.056,deep,16,.99)
}
function turret(k) {
  const rings=[[1.666,-1.48,1.178,.99,.288],[1.886,-1.638,1.276,1.111,.374],
    [2.315,-1.451,1.051,.931,.318],[2.391,-1.346,.973,.832,.266]]
  k.loft(rings.map(([y,a,b,r,c])=>[[a,y,-r+c],[a+c,y,-r],[b-c,y,-r],[b,y,-r+c],
    [b,y,r-c],[b-c,y,r],[a+c,y,r],[a,y,r-c]]),hull)
  k.box(1.107,1.974,0,.641,.626,.852,shade,.098)
  k.cyl([1.287,1.98,0],[1.588,1.98,0],.317,sun,12,.238)
  k.box(-1.693,1.981,0,.396,.505,1.967,deep,.043)
  k.box(-1.693,2.257,0,.397,.074,1.978,hull,.022)
  for(const s of sides) {
    k.box(-1.776,2.01,s*.613,.259,.539,.117,shade)
    k.cyl([-.405,2.35,s*.462],[-.405,2.499,s*.462],.394,shade,12,.352)
    k.cyl([-.405,2.479,s*.462],[-.405,2.538,s*.462],.362,sun,12)
    k.box(-.452,2.568,s*.462,.182,.069,.054,deep)
    k.box(.352,2.415,s*.463,.414,.164,.286,shade,.042)
    k.box(.564,2.434,s*.465,.017,.064,.226,0x12282b)
    k.box(.578,2.452,s*.465,.021,.017,.207,0x76b6a6)
    // Stencilled number and harbour shield on the sloping side of the turret.
    const mark=(x,y,d=.004)=>[x,y,s*(1.111-(y-1.886)*.18/.429+d)]
    k.print(16,mark(-.62,2.087),mul(X,s*.542),[0,.36,-.151*s])
    const shield=[[-1,.74],[0,1],[1,.74],[.87,-.31],[0,-1],[-.87,-.31]]
    for(const [r,d,c] of [[.205,.006,gold],[.174,.009,0x24384b]])
      k.face(shield.map(([x,y])=>mark(.069+x*r,2.096+y*r,d)),c)
    for(const t of sides) {
      k.face([mark(.067,2.212,.012),mark(.069+t*.114,2.108,.012),
        mark(.069+t*.114,2.048,.012),mark(.067,2.135,.012)],gold)
    }
    k.face([mark(.069,2.109,.012),mark(.119,2.057,.012),mark(.069,1.99,.012),mark(.019,2.057,.012)],MILK)
    for(const y of [1.788,2.134])k.box(-1.895,y,.493*s,.043,.039,.814,shade)
    k.box(-1.902,2.061,.794*s,.044,.173,.181,gun)
    k.box(-1.928,2.079,.794*s,.021,.036,.141,TIN)
    k.box(-1.711,2.291,.544*s,.19,.027,.626,shade)
    k.box(-1.713,2.311,.544*s,.037,.044,.293,gun)
    for(let i=0;i<3;i++) {
      const p=[.454+i*.148,2.042,s*1.002], b=add(p,[.139,.196,s*.127])
      k.cyl(p,b,.081,gun,8)
      k.cyl(b,add(b,[.011,.018,s*.011]),.063,BLACK,8)
    }
    k.beam([-1.222,2.385,s*.739],[-.859,2.385,s*.739],.042,.055,rim)
    scrape(k,[-1.071,2.395,s*.525],[.238,0,0],[0,0,s*.077],shade,rim)
  }
  k.cyl([-1.219,2.342,-.242],[-1.219,2.504,-.242],.078,shade,8)
  k.cyl([-1.219,2.504,-.242],[-1.478,3.249,-.242],.022,COAL,6,.009)
}
function cannon(k) {
  k.lathe([0,1.98,0],X,[[.819,.146],[1.799,.183,deep],[1.88,.148,sun],[2.226,.144,hull],
    [2.25,.183,shade],[2.664,.182,hull],[2.687,.129,shade],[3.399,.115,hull],
    [3.419,.121,rim],[3.525,.121,MILK],[3.544,.115,shade],[3.79,.109,hull],
    [3.841,.188,deep],[4.19,.19,gun],[4.26,.147,shade],[4.26,.098,deep],[4.001,.095,BLACK]],12)
  k.cyl([4,1.98,0],[4.054,1.98,0],.102,BLACK,10)
  for(const s of sides) for(const x of [3.917,4.04]) k.box(x,1.98,s*.185,.076,.123,.018,BLACK)
}

let template
function build() {
  const node=new T.Group(), k=new Shop(true)
  runningGear(k);glacis(k);k.bake(node)
  treads(node)
  const head=new T.Group(), h=new Shop(true)
  head.name='炮塔'
  turret(h); h.bake(head); node.add(head)
  const tube=new T.Group(), t=new Shop(true)
  tube.name='炮管'
  cannon(t);t.bake(tube);head.add(tube)
  return node
}

export function makeTank() {
  if(!template) template=build()
  const root=new T.Group(), body=template.clone(), head=body.getObjectByName('炮塔')
  root.name='26 号履带车'
  root.add(body)
  const tube=head.getObjectByName('炮管'), tracks=body.getObjectByName('双履带').children[0]
  const metal=body.children[0].material.clone()
  body.children[0].material=head.children[0].material=tube.children[0].material=metal
  let last,offset=0
  root.userData.update=({time=0,aim=0,fire=0,speed=0,roll=0,pitch=0,damage=0}={})=>{
    const dt=last===undefined ? 0 : Math.max(0,time-last)
    last=time
    offset=(offset-speed*dt/step)%1
    tracks.morphTargetInfluences[0]=offset-Math.floor(offset)
    head.rotation.y=-aim
    tube.position.x=-.464*clamp(fire)
    head.position.x=-.052*clamp(fire)*Math.cos(aim)
    head.position.z=-.052*clamp(fire)*Math.sin(aim)
    body.rotation.set(roll,0,pitch,'ZXY')
    metal.color.setScalar(1-.55*clamp(damage))
  }
  return root
}
