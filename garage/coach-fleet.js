import * as T from '../vendor/three.module.js'
import {Shop,axles,panel,opening,windowPane,add,mul,mix,clamp,tau,X,Y,Z,sides,
  BLACK,COAL,IRON,TIN,CHROME,HEAD,BRAKE,SIGNAL,YELLOW,LEMON,OCHRE} from './vehicles.js'

// Both alternatives use the common working cable, rear bottle saddles and
// spring stroke. Their bodies, running gear and protection kits are independent.
const ivory=0xffedc1,rust=0xc03625,tangerine=0xfa6824,ink=0x171822,graphite=0x2a2c37
const gold=0xffbb43,hot=[0xff4222,'lit'],ice=[0xe8ffff,'lit'],tail=[0xff1d18,'lit']
const onSide=(k,s,z,poly,c)=>k.face(poly.map(([x,y])=>[x,y,s*z]),c)
const hoop=(k,x,r,base,s,path)=>{
  let prev
  for(const [size,z,color] of path){
    const section=opening(x,r,size,base).map(([u,v])=>[u,v,s*z])
    if(prev)for(let j=1;j<section.length;j++){
      k.face([prev[j-1],prev[j],section[j],section[j-1]],color)
    }
    prev=section
  }
}
function steeringWheel(heavy) {
  const k=new Shop(true),r=heavy?.591:.437,o=[0,0,0]
  const w=heavy?.219:.185
  k.lathe(o,Z,[[-w,.51],[-w,.881,BLACK],[-w+.048,.972,0x292931],
    [w-.044,.972,BLACK],[w,.904,0x2d2d32],[w+.016,.801,0x17161d],
    [w+.013,heavy?.628:.751,0x2c2c30],[w+.022,heavy?.589:.73,BLACK],
    [w+.036,heavy?.55:.698,heavy?0xda862a:0xf4e7d2],
    [w-.031,heavy?.495:.629,0x634a43],[w-.097,.419,BLACK]].map(([d,f,c])=>[d,r*f,c]),heavy?16:24)
  k.cyl([0,0,-w],[0,0,w-.094],r*.633,0x191a22,18)
  if(heavy){
    k.cyl([0,0,w-.117],[0,0,w-.023],r*.494,0x4c5158,16)
    k.cyl([0,0,w-.024],[0,0,w+.027],r*.339,0x2c2d36,10,r*.259)
    k.cyl([0,0,w+.027],[0,0,w+.039],r*.218,0xe08c39,8)
  }else{
    k.cyl([0,0,w-.094],[0,0,w-.076],r*.571,0x63636c,20)
    k.box(-.153,.015,w-.053,.08,.216,.038,0xf13119,.019)
    k.cyl([0,0,w-.093],[0,0,w+.032],.091,0x272935,12)
    k.cyl([0,0,w+.031],[0,0,w+.052],.052,gold,8)
  }
  for(let i=0;i<(heavy?8:6);i++){
    const a=tau*i/(heavy?8:6)
    const p=(dist,u,z)=>[dist*Math.cos(a)-u*Math.sin(a),dist*Math.sin(a)+u*Math.cos(a),z]
    if(heavy) {
      k.bolt(p(.24,0,w-.019),Z,.041,0xa5a5a1,.026)
      k.bolt(p(.169,0,w+.02),Z,.027,0x10131b,.016)
    }else{
      const section=(r,t,u,z)=>[p(r,t-u,z),p(r,t+u,z),p(r,t+u,z-.053),p(r,t-u,z-.053)]
      k.loft([section(.071,0,.046,w+.027),section(.151,-.025,.026,w+.004),
        section(.301,.032,.042,w+.028)],j=>j===0?0xeeeeeb:0x3c404a)
      k.bolt(p(.066,.001,w+.028),Z,.012,0xd2c7a7,.01)
    }
  }
  for(let i=0;i<(heavy?18:24);i++){
    const a=tau*i/(heavy?18:24),p=(f,z)=>[r*.967*Math.cos(a+f),r*.967*Math.sin(a+f),z]
    for(const s of sides)k.beam(p(.018,.016*s),p(-.083,w*s*.906),
      heavy?.129:.061,heavy?.046:.024,i%2?0x303036:0x252329,[Math.cos(a),Math.sin(a),0])
  }
  const n=new T.Group();k.bake(n)
  return n
}

function rearDriveWheel(){
  const k=new Shop(true)
  k.cyl([0,0,-.179],[0,0,.179],.328,BLACK,18)
  for(const s of sides){
    const axis=mul(Z,s)
    k.lathe([0,0,0],axis,[[.175,.313],[.195,.294,0x6e7072],[.196,.253,0x292d36],
      [.212,.232,0xbd7228],[.207,.209,0x363b45],[.221,.115,0x494850],[.249,.087,0x161722]],14)
    k.cyl(mul(axis,.209),mul(axis,.257),.087,0xe08d31,8)
    for(let j=0;j<6;j++)k.bolt([.165*Math.cos(j*tau/6),.165*Math.sin(j*tau/6),s*.219],axis,.026,0xbbb8ac,.021)
  }
  const n=new T.Group();k.bake(n)
  return n.children[0]
}
function repeated(parent,source,count,name) {
  const m=new T.InstancedMesh(source.geometry,source.material,count)
  m.name=name
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.castShadow=m.receiveShadow=true
  m.frustumCulled=false
  parent.add(m)
  return m
}
function crawler(parent) {
  const k=new Shop(true),m=new T.Matrix4()
  k.box(0,0,0,.17,.081,.485,0x23272d)
  k.box(0,-.046,0,.085,.034,.49,0x4a4d52)
  for(const s of sides)k.box(0,.004,s*.238,.117,.072,.035,0x686762)
  const n=new T.Group();k.bake(n)
  const count=28,links=repeated(parent,n.children[0],count*2,'履带板')
  const wheels=repeated(parent,rearDriveWheel(),6,'负重轮')
  const front=-.673,rear=-2.13,span=front-rear,r=.39,arc=Math.PI*r,length=2*(span+arc)
  let previous
  return distance=>{
    if(previous===distance)return
    previous=distance
    for(let i=0;i<count;i++) {
      let t=((i/count+distance/length)%1+1)%1*length,x,y,a
      if(t<span) {x=front-t;y=.059;a=0}
      else if(t<span+arc){a=-(t-span)/r;x=rear+Math.sin(a)*r;y=.449-Math.cos(a)*r}
      else if(t<2*span+arc){a=-Math.PI;x=rear+t-span-arc;y=.839}
      else{a=-Math.PI-(t-2*span-arc)/r;x=front+Math.sin(a)*r;y=.449-Math.cos(a)*r}
      m.makeRotationZ(a)
      links.setMatrixAt(i,m.setPosition(x,y,.966))
      links.setMatrixAt(i+count,m.setPosition(x,y,-.966))
    }
    m.makeRotationZ(-distance/.328)
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)
      wheels.setMatrixAt(i*2+j,m.setPosition(rear+span*i/2,.449,(2*j-1)*.967))
    links.instanceMatrix.needsUpdate=wheels.instanceMatrix.needsUpdate=true
  }
}

function rollingGear(parent,heavy) {
  const front=steeringWheel(heavy)
  const roll=heavy?crawler(parent):null
  let steer
  const r=heavy?.591:.437
  if(heavy){
    const nodes=sides.map(s=>{
      const wheel=front.clone()
      wheel.position.set(1.558,r,.951*s)
      wheel.scale.z=s
      parent.add(wheel)
      return wheel
    })
    steer=(yaw,spin)=>{for(const n of nodes)n.rotation.set(0,yaw,spin,'YXZ')}
  }else steer=axles(front,1.624,-1.62,r,.956,.992)(parent)
  let last=NaN,distance=0
  return ({time=0,speed=0,steer:yaw=0,showroom=false})=>{
    if(showroom||time<last)distance=0
    else if(Number.isFinite(last))distance+=speed*(time-last)
    last=showroom?NaN:time
    steer(yaw,-distance/r%tau)
    if(roll)roll(distance)
  }
}


// Long-nose, short-tail fastback. A continuous shoulder flares above each
// wheel while the glass tapers into the rear deck around the winch.
const foxHood=[[1.252,1.121],[1.497,1.146],[1.994,1.106],[2.383,.996],[2.549,.913]]
const foxRoof=[[-.652,1.569],[-.433,1.625],[.272,1.614],[.492,1.56]]
function fastback(k){
  k.box(.02,.437,0,4.799,.269,1.357,BLACK,.04)
  for(const x of [1.624,-1.62])k.cyl([x,.438,-.941],[x,.438,.941],.093,COAL,8)
  k.slab([[-2.516,.339],...opening(-1.62,.437,.497,.292),...opening(1.624,.437,.496,.287),
    [2.478,.262],[2.564,.642],[2.511,.793],[1.984,.958],[1.069,1.049],
    [-.83,1.106],[-2.331,1.147],[-2.526,1.062]],-1.012,1.012,YELLOW)
  panel(k,[[-2.512,.87,1.158,.939,.071],[-2.193,.884,1.196,1.004,.094],
    [-1.602,.976,1.203,1.026,.092],[-.974,.981,1.154,.967,.065],
    [.67,1.008,1.106,.978,.051],[1.256,.951,1.112,.997,.061],
    [1.689,.883,1.124,1.043,.077],[1.96,.89,1.08,1.014,.079],
    [2.381,.751,.984,.985,.072],[2.546,.738,.903,.885,.064]],YELLOW)
  k.loft(foxHood.map(([x,y])=>[[x,.747,-.777],[x,y-.051,-.724],[x,y,-.559],
    [x,y,.559],[x,y-.051,.724],[x,.747,.777]]),i=>i===1||i===3?LEMON:YELLOW)
  const front=(s,v)=>mix([1.277,1.104,s*.946],[.411,1.527,s*.766],v)
  const back=(s,v)=>mix([-1.468,1.183,s*.998],[-.591,1.523,s*.776],v)
  for(const s of sides){
    const at=(u,v)=>mix(back(s,v),front(s,v),u)
    const quad=(l,r,b,t)=>[at(l,b),at(r,b),at(r,t),at(l,t)]
    k.face(quad(0,1,0,.061),OCHRE)
    k.face(quad(0,1,.927,1),YELLOW)
    k.face(quad(0,.185,.061,.927),YELLOW)
    k.face(quad(.951,1,.061,.927),LEMON)
    windowPane(k,quad(.185,.402,.061,.927),.059,true)
    windowPane(k,quad(.404,.951,.061,.927),.047)
    k.beam(at(.396,.055),at(.396,.961),.062,.045,BLACK)
    k.beam(at(.04,0),at(.968,0),.046,.035,ink)
    // Chrome flying buttress and the side mirror sit outside the glass.
    k.beam(back(s,.02),back(s,.975),.046,.061,LEMON)
    k.beam([.916,1.119,.968*s],[.822,1.198,1.119*s],.043,.057,BLACK,X)
    k.slab([[.701,1.134],[.876,1.152],[.972,1.23],[.771,1.251]],1.052*s,1.221*s,ink)
    k.box(.811,1.245,1.136*s,.181,.039,.18,YELLOW,.021)
    // Deep pressed flares, undercut doors and twin sill exhausts.
    for(const x of [-1.62,1.624]){
      hoop(k,x,.437,.285,s,[[.612,1.006],[.56,1.106,YELLOW],
        [.526,1.201,LEMON],[.495,1.212,OCHRE],[.475,1.191,BLACK],[.475,.927,0x281e26]])
    }
    k.slab([[-1.175,.214],[1.121,.214],[1.04,.377],[-1.029,.404]],
      s*.918,s*1.157,0x22222d)
    k.beam([-1.154,.21,1.153*s],[1.127,.21,1.153*s],.029,.027,0xe26d33)
    for(const x of [-.936,-.744]){
      const a=[x,.398,.975*s],b=[x-.084,.377,1.199*s]
      k.cyl(a,b,.084,IRON,10,.078)
      k.cyl(b,add(b,[-.009,0,.012*s]),.058,BLACK,10)
    }
    const seam=[[-.727,1.062],[-.539,.548],[-.411,.407],[.836,.391],[1.022,.699],[1.017,1.04]]
    for(let i=1;i<seam.length;i++)k.beam([...seam[i-1],s*1.019],[...seam[i],s*1.019],.015,.018,0x663b18)
    k.box(-.467,.978,1.025*s,.207,.043,.035,BLACK)
    k.box(-.447,.986,1.046*s,.147,.017,.018,TIN)
    const side=(poly,c,d=1.037)=>onSide(k,s,d,poly,c)
    side([[-1.169,.808],[-.945,.968],[.125,.558],[.954,.621],[.849,.418],[-.486,.411]],0x4a171f)
    side([[-1.135,.922],[-.979,1.063],[.171,.611],[.909,.635],[.286,.53]],ivory,1.043)
    side([[-1.069,.796],[-.997,.884],[-.008,.534],[-.447,.514]],tangerine,1.049)
    side([[-1.031,.48],[-.913,.787],[-.62,.719],[-.582,.489]],ink,1.054)
    for(let j=0;j<3;j++){
      const x=-.96+j*.105
      k.beam([x,.537,s*1.061],[x+.076,.704,s*1.061],.029,.023,IRON)
    }
    // Hand-cut fox mask on the door: swept ears and two sharp cheek patches.
    for(const t of sides){
      const shape=(v,c,d)=>side(v.map(([x,y])=>[.291+x*t+.147*(y-.59),y]),c,d)
      shape([[0,.517],[.291,.754],[.316,1.044],[.117,.911],[0,.948]],ink,1.056)
      shape([[0,.568],[.218,.738],[.283,.975],[.113,.848],[0,.912]],tangerine,1.059)
      shape([[.016,.599],[.059,.749],[.247,.816],[.168,.714]],ivory,1.069)
      shape([[.04,.772],[.188,.812],[.134,.755]],ink,1.076)
    }
    for(let i=0;i<3;i++){
      const x=-2.42+i*.123
      k.beam([x,.799,1.044*s],[x+.085,.928,1.044*s],.043,.032,ink)
    }
    k.box(2.354,.674,1.019*s,.205,.049,.023,SIGNAL)
    k.beam([2.224,.439,1.034*s],[2.5,.442,1.034*s],.17,.041,ink)
  }
  windowPane(k,[front(-1,0),front(1,0),front(1,1),front(-1,1)],.045,true)
  windowPane(k,[back(-1,0),back(1,0),back(1,1),back(-1,1)],.03)
  for(let j=0;j<5;j++){
    const v=.143+j*.159,a=back(-1,v),b=back(1,v)
    k.beam(add(a,[-.039,.016,0]),add(b,[-.039,.016,0]),.044,.133,ink,Y)
  }
  panel(k,foxRoof.map(([x,y])=>[x,1.507,y,.733,.049]),YELLOW)
  for(const s of sides)k.beam([-.565,1.573,.783*s],[.453,1.553,.783*s],.021,.031,LEMON)

  // Wedge-shaped nose with inset boomerang lamps, twin radiator ducts and
  // a lower carbon splitter. Its shallow profile clears the special blade.
  k.slab([[-.956,.819],[-.777,.516],[-.317,.437],[.317,.437],
    [.777,.516],[.956,.819],[.693,.904],[-.693,.904]],2.492,2.576,ink,0)
  k.box(2.549,.528,0,.147,.078,1.76,OCHRE,.033)
  k.box(2.523,.294,0,.296,.105,2.089,BLACK,.043)
  k.box(2.679,.283,0,.034,.044,1.893,0xed5d22)
  for(const s of sides){
    const f=(poly,c,x)=>k.slab(poly.map(([z,y])=>[s*z,y]),x-.013,x,c,0)
    f([[.278,.85],[1.017,.943],[1.032,.793],[.874,.682],[.393,.71]],0x231c25,2.596)
    f([[.345,.823],[.978,.916],[.929,.844],[.481,.765]],ice,2.611)
    f([[.834,.777],[1.037,.839],[.951,.75],[.778,.716]],SIGNAL,2.616)
    f([[.131,.694],[.396,.709],[.48,.581],[.15,.564]],0x0d1117,2.597)
    for(let i=0;i<3;i++)k.box(2.609,.575+i*.045,s*.281,.018,.016,.228,IRON)
    f([[0,.893],[.164,.938],[.097,.846],[0,.802]],0xffc557,2.617)
    // Tail: uninterrupted red ribbon, three louvred lamps on each corner.
    k.box(-2.505,.942,.74*s,.159,.302,.653,BLACK,.043)
    for(let i=0;i<3;i++){
      const z=(.486+i*.175)*s
      k.beam([-2.599,.864,z],[-2.599,1.028,z+.12*s],.092,.033,tail,X)
      k.beam([-2.614,.891,z+.019*s],[-2.614,.999,z+.092*s],.031,.011,[0xff8b4d,'lit'],X)
    }
    k.box(-2.568,.776,.713*s,.046,.043,.482,SIGNAL)
    k.box(-2.547,.485,.838*s,.12,.157,.304,0x262932,.038)
    k.box(-2.55,.367,.829*s,.136,.061,.3,BLACK)
    k.slab([[-2.605,1.136],[-2.286,1.127],[-2.533,1.322],[-2.649,1.33]],s*.442,s*1.106,YELLOW)
    k.beam([-2.612,1.304,s*.442],[-2.612,1.304,s*1.086],.051,.095,ink,Y)
    k.beam([-2.669,1.262,s*.47],[-2.669,1.262,s*.984],.027,.024,hot,Y)
    k.box(-2.281,1.236,.883*s,.51,.138,.141,COAL,.024)
    k.beam([-2.176,1.29,.892*s],[-1.461,1.293,.892*s],.067,.113,IRON)
  }
  k.box(-2.55,.659,0,.152,.152,2.016,ink,.028)
  k.box(-2.634,.692,0,.027,.031,1.949,tail)
  k.box(-2.537,.378,0,.199,.178,1.165,BLACK,.032)
  for(let i=-2;i<=2;i++)k.box(-2.623,.322,.191*i,.198,.17,.034,0x47404a)
  k.box(-2.528,.987,0,.213,.312,.864,0x1a1b21,.029)
  k.box(-2.557,1.221,0,.122,.061,.886,YELLOW)
}

// A compact half-track with a high, forward-set armoured cab. The open
// wheel well ends at a steel step. A separate track frame carries the bed.
const rhinoRoof=[[-.473,2.327],[-.327,2.429],[1.057,2.429],[1.327,2.331]]
const rhinoHood=[[1.724,1.586],[1.944,1.635],[2.383,1.575],[2.534,1.522]]
function halfTrack(k) {
  k.box(-.021,.563,0,4.936,.588,1.375,BLACK,.102)
  k.cyl([1.558,.591,-.951],[1.558,.591,.951],.157,IRON,10)
  k.slab([[-.347,.524],...opening(1.558,.591,.68,.462),[2.455,.462],[2.512,.987],
    [2.467,1.451],[1.665,1.532],[-.347,1.551]],-.988,.988,YELLOW)
  panel(k,[[-.401,1.233,1.586,.883,.146],[1.76,1.318,1.606,.951,.128],
    [2.382,1.295,1.561,.954,.119],[2.529,1.277,1.51,.896,.104]],YELLOW)
  k.loft(rhinoHood.map(([x,y])=>[[x,1.386,-.498],[x,y-.083,-.497],[x,y,-.389],
    [x,y,.389],[x,y-.083,.497],[x,1.386,.498]]),i=>i===1||i===3?LEMON:YELLOW)
  k.slab([[-2.531,.921],[-.241,.928],[-.295,1.349],[-2.393,1.356],[-2.531,1.223]],
    -1.109,1.109,YELLOW)
  k.box(-1.45,1.346,0,1.966,.036,1.83,ink)
  k.box(-1.294,1.408,0,1.617,.129,.893,IRON,.039)
  for(let i=-4;i<=4;i++)k.box(-1.319,1.48,.104*i,1.384,.054,.062,COAL)
  k.box(-2.33,1.256,0,.462,.23,.721,graphite,.041)
  const front=(s,v)=>mix([1.762,1.593,s*1.031],[1.114,2.273,s*.904],v)
  const back=(s,v)=>mix([-.388,1.556,s*1.026],[-.326,2.266,s*.911],v)
  for(const s of sides) {
    const at=(u,v)=>mix(back(s,v),front(s,v),u)
    const area=(l,r,b,t)=>[at(l,b),at(r,b),at(r,t),at(l,t)]
    k.face(area(0,.217,0,1),YELLOW)
    k.face(area(.217,.914,0,.141),OCHRE)
    k.face(area(.217,.914,.926,1),LEMON)
    k.face(area(.914,1,0,1),YELLOW)
    windowPane(k,area(.217,.914,.141,.926),.081)
    k.beam(at(.222,.162),at(.222,.925),.053,.061,IRON)
    k.beam(at(.676,.131),at(.644,.948),.07,.066,ink)
    windowPane(k,[front(.042*s,0),front(s,0),front(s,1),front(.042*s,1)],.09,s>0)
    k.beam(front(s,.04),front(s,.994),.083,.097,TIN)
    for(const h of [.276,.66])k.beam(front(.021*s,h),front(1.011*s,h),.048,.071,ink,X)
    k.box(.993,1.917,1.216*s,.177,.319,.122,COAL,.031)
    k.beam([1.173,1.727,1.006*s],[.963,1.806,1.226*s],.047,.061,IRON,X)
    k.box(.898,1.915,1.219*s,.031,.214,.094,TIN)
    // Flared front steel mudguards and a reinforced step.
    k.slab([[.658,.981],[.949,1.261],[1.179,1.405],[2.168,1.377],[2.465,1.114],
      [2.382,.961],[2.137,1.204],[1.249,1.261],[.812,.859]],.884*s,1.237*s,LEMON)
    k.slab([[.722,.965],[1.125,1.351],[2.103,1.338],[2.406,1.11],[2.351,1.017],
      [2.083,1.22],[1.217,1.237],[.812,.903]],1.236*s,1.269*s,0x2b2d36)
    for(const x of [1.151,1.596,2.043])k.bolt([x,1.291,1.269*s],mul(Z,s),.034,IRON,.019)
    k.box(.269,.537,1.03*s,1.019,.22,.265,ink,.064)
    for(const y of [.397,.637])k.box(.286,y,1.131*s,1.019,.079,.212,TIN,.024)
    const door=[[-.281,.728],[.582,.721],[.919,1.063],[1.096,1.411],[.934,1.521],[-.266,1.513]]
    k.slab(door,.977*s,1.092*s,0x663b18)
    k.slab([[-.241,.759],[.567,.752],[.89,1.091],[1.024,1.397],[.909,1.494],[-.227,1.48]],
      1.091*s,1.119*s,YELLOW)
    k.box(-.133,1.388,1.138*s,.136,.079,.041,ink)
    // Rhino door emblem and a short rescue-orange belt.
    const side=(poly,c,z=1.13)=>onSide(k,s,z,poly,c)
    side([[-.232,.769],[.563,.767],[.701,.906],[-.235,.906]],tangerine)
    side([[-.232,.918],[.714,.918],[.761,.976],[-.235,.976]],ivory)
    side([[.013,1.121],[.113,1.391],[.363,1.463],[.532,1.299],[.674,1.254],
      [.776,1.413],[.752,1.147],[.59,1.049],[.342,1.069],[.138,1.002]],0x131820,1.14)
    side([[.028,1.157],[.14,1.355],[.329,1.436],[.234,1.164],[.146,1.046]],0xe6a13e,1.145)
    side([[.248,1.161],[.364,1.402],[.518,1.249],[.679,1.219],[.755,1.361],
      [.718,1.157],[.565,1.091],[.373,1.103]],ivory,1.146)
    side([[.368,1.263],[.521,1.226],[.415,1.188]],ink,1.158)
    for(const x of [-.162,.517])k.bolt([x,.825,s*1.144],mul(Z,s),.028,IRON)
    // Track carrier and drive guards sit above the moving shoes.
    k.box(-1.416,.946,.992*s,2.267,.145,.453,ink,.029)
    for(let j=0;j<3;j++){
      const x=-2.157+.734*j
      k.slab([[x-.343,1.005],[x+.311,1.005],[x+.343,1.289],[x-.245,1.352]],
        1.045*s,1.191*s,YELLOW)
      k.box(x,1.077,s*1.204,.616,.062,.034,0xe56425)
      k.bolt([x-.183,1.235,s*1.199],mul(Z,s),.034,TIN)
      k.bolt([x+.207,1.217,s*1.199],mul(Z,s),.034,TIN)
    }
    k.box(-1.39,1.351,s*1.039,2.154,.069,.229,0x686975)
    // Paired exhaust stacks with slotted heat shields and a slash-cut outlet.
    const flue=[-.574,1.262,.979*s]
    k.lathe(flue,Y,[[.053,.127],[.49,.136,ink],[.584,.164,IRON],[.951,.164,0x717681],
      [1.001,.146,COAL],[1.169,.118,0x9c9a97],[1.189,.135,0x2b2c37]],12)
    for(let j=0;j<4;j++)k.cyl([-.574,1.84+j*.113,.979*s],[-.574,1.881+j*.113,.979*s],.169,ink,12)
    k.cyl([-.574,2.442,.979*s],[-.669,2.548,.98*s],.125,0x595c62,10)
    k.cyl([-.669,2.548,.98*s],[-.758,2.603,.98*s],.131,TIN,10)
    k.cyl([-.758,2.603,.98*s],[-.771,2.61,.98*s],.099,BLACK,10)
    k.beam([-.548,1.653,1.019*s],[-.266,1.638,1.054*s],.073,.161,0xd95320)
  }
  k.beam(front(0,0),front(0,1),.103,.14,IRON)
  windowPane(k,[back(-1,0),back(1,0),back(1,1),back(-1,1)],.12)
  panel(k,rhinoRoof.map(([x,y])=>[x,2.208,y,.862,.104]),YELLOW)
  k.box(.381,2.43,0,.829,.093,1.165,ink,.059)
  k.box(.387,2.478,0,.728,.047,1.047,IRON,.021)
  for(const s of sides){
    k.box(.382,2.506,.431*s,.693,.043,.073,BLACK)
    k.beam([-.271,2.428,s*.753],[1.125,2.411,s*.801],.069,.113,0xd76621)
    k.box(1.18,2.334,.682*s,.235,.181,.441,ink,.04)
    k.box(1.303,2.335,.684*s,.028,.089,.362,SIGNAL)
    k.box(-.41,2.331,.694*s,.151,.126,.342,ink,.023)
    k.box(-.491,2.34,.694*s,.021,.066,.295,hot)
  }
  // Deep radiator with armoured cheeks and a projecting central horn.
  k.box(2.475,1.069,0,.188,.808,1.902,ink,.065)
  for(let j=-3;j<=3;j++)k.box(2.561,1.11,j*.131,.059,.637,.053,IRON)
  k.box(2.524,.676,0,.249,.273,2.244,0x363a45,.067)
  for(const s of sides){
    k.box(2.507,1.107,.825*s,.274,.537,.564,YELLOW,.069)
    k.box(2.631,1.121,.825*s,.106,.383,.489,ink,.046)
    for(const h of [1.061,1.193])k.box(2.687,h,.825*s,.029,.081,.351,HEAD)
    k.box(2.632,.882,.858*s,.131,.096,.281,SIGNAL)
    k.beam([2.631,.764,1.113*s],[2.639,1.374,1.111*s],.096,.093,TIN)
    k.beam([2.708,.946,.593*s],[2.716,1.331,.586*s],.071,.063,COAL)
    k.box(2.558,.665,.758*s,.233,.21,.108,0xe15320)
  }
  k.loft([[2.423,1.184,.261],[2.642,1.271,.198],[2.828,1.415,.127],[2.948,1.691,.017]]
    .map(([x,y,r])=>[[x,y-r,0],[x,y,r],[x,y+.563*r,0],[x,y,-r]]),
    j=>j===1||j===2?0xf2d297:0x927344)
  k.box(-2.476,.918,0,.231,.772,1.546,ink,.068)
  k.box(-2.56,.583,0,.23,.232,2.11,0x393b45,.065)
  for(const s of sides){
    k.box(-2.528,1.066,.843*s,.133,.451,.631,COAL,.036)
    k.box(-2.612,1.191,.828*s,.046,.089,.509,hot)
    k.box(-2.621,1.034,1.054*s,.044,.328,.097,hot)
    k.box(-2.617,1.006,.776*s,.043,.067,.327,SIGNAL)
    k.box(-2.643,.603,.732*s,.119,.134,.331,0xe65722)
    k.beam([-2.493,.373,.612*s],[-2.658,.543,.917*s],.114,.157,COAL,X)
    k.cyl([-1.837,1.361,.429*s],[-.79,1.425,.469*s],.113,IRON,10)
    k.beam([-1.991,1.381,.411*s],[-1.081,1.556,.461*s],.101,.136,0xf18f23)
  }
}

function markings(k,heavy,style) {
  const palette=[[0x151722,ivory,tangerine],[0xfaf7e7,0x79d7ff,0x132754],
    [0xffbf31,0xffeed2,0xc34122],[0x16475a,0x1fa7a2,0xef5325],[0x46eddc,0xfff6ce,0xff7040],[0xffbd3e,0xffecb6,0xc28324]][style]
  const [main,line,edge]=palette
  const hood=heavy?rhinoHood:foxHood,roof=heavy?rhinoRoof:foxRoof
  for(const s of sides) {
    const stripe=(profile,z1,z2,col,skew=0)=>{
      const pt=(i,z)=>[profile[i][0],profile[i][1]+.009,s*(z+skew*i)]
      for(let i=1;i<profile.length;i++)k.face([pt(i-1,z1),pt(i-1,z2),pt(i,z2),pt(i,z1)],col)
    }
    if(!heavy){
      stripe(roof,.023,.168,main)
      stripe(roof,.196,.229,line)
      const tailDeck=[[-2.483,1.163],[-2.193,1.196],[-1.602,1.203],[-1.451,1.199]]
      stripe(tailDeck,.037,.211,main)
      stripe(tailDeck,.232,.263,line)
      stripe(hood,.078,.256,main,-.015)
      stripe(hood,.293,.332,line,-.014)
      for(let j=0;j<3;j++){
        const x=1.578+j*.112,h=1.156-(x-1.497)*.081
        k.beam([x,h,s*.337],[x+.067,h-.006,s*.551],.049,.015,ink,Y)
      }
      k.beam([-2.162,1.224,.465*s],[-1.502,1.219,.465*s],.039,.067,edge)
    }else{
      stripe(hood,.112,.243,edge)
      stripe(hood,.261,.298,line)
      for(let j=0;j<3;j++) {
        const x=.014+j*.209
        k.face([[x,2.508,.22*s],[x+.104,2.508,.22*s],
          [x+.238,2.508,.372*s],[x+.143,2.508,.372*s]],style?main:edge)
      }
      k.beam([-2.392,1.369,.697*s],[-.859,1.369,.701*s],.021,.098,style?main:edge)
    }
    if(style===5){
      stripe(hood,.487,.502,line)
      for(let j=0;j<3;j++){
        const z=heavy?1.218:1.077,x=heavy?-2.5+j*.195:-.516+j*.23,y=heavy?1.11:.733
        onSide(k,s,z,[[x,y],[x+.084,y+.073],[x+.173,y],[x+.084,y-.073]],j===1?line:main)
      }
    }
    if(style===2)for(let j=0;j<3;j++){
      const z=heavy?1.218:1.077,x=heavy?-2.48+j*.159:-.484+j*.123,y=heavy?1.11:.657
      onSide(k,s,z,[[x,y],[x+.081,y],[x+.198,y+.18]],main)
    }
  }
}

function pressureBlade(k,heavy){
  if(heavy){
    for(const s of sides) {
      k.slab([[2.677,.227],[2.961,.128],[3.092,.178],[2.987,.422],[2.928,.777],
        [2.689,.894],[2.63,.576]],0,s*1.223,0x313544)
      k.box(3.084,.19,.61*s,.049,.063,1.219,TIN)
      k.beam([2.914,.786,.006*s],[2.914,.786,1.221*s],.077,.063,tangerine,X)
      for(let j=0;j<4;j++){
        const z=(.173+.286*j)*s
        k.slab([[2.912,.691],[3.001,.661],[3.146,.204],[3.061,.136]],z-.058,z+.058,IRON)
        k.bolt([3.015,.557,z],X,.037,0xf5a62f)
      }
      k.slab([[2.511,.325],[3.007,.141],[2.963,.821],[2.842,1.102],[2.578,.739]],1.129*s,1.264*s,ink)
      k.slab([[2.598,.381],[2.951,.236],[2.879,.794],[2.789,.898]],
        1.264*s,1.281*s,tangerine)
    }
  }else{
    for(const s of sides){
      const span=[[2.627,.259],[2.96,.143],[3.026,.154],[2.991,.331],[2.829,.543],
        [2.628,.519]]
      k.loft([0,1.202].map(z=>span.map(([x,y])=>[x-.173*z,y+.047*z,s*z])),
        i=>i===2?COAL:i===3?OCHRE:i===4?YELLOW:ink)
      k.beam([3.046,.163,0],[2.842,.215,s*1.223],.061,.079,0x14131b,Y)
      k.beam([3.036,.209,0],[2.836,.265,s*1.207],.026,.025,ivory,Y)
      k.slab([[2.402,.283],[2.891,.166],[2.606,.688],[2.521,.666]],s*1.106,s*1.209,ink)
      k.cyl([2.442,.456,.777*s],[2.669,.477,.691*s],.123,IRON,8)
    }
  }
}

function armorKit(k,heavy,level) {
  for(const s of sides) {
    if(level===1){
      if(heavy){
        k.slab([[-2.494,.738],[-.357,.733],[-.43,1.032],[-2.428,.998]],
          s*1.179,s*1.239,graphite)
        for(let j=0;j<4;j++)k.box(-2.138+j*.488,.867,s*1.251,.403,.102,.049,IRON)
      }else{
        for(const x of [-1.62,1.624])hoop(k,x,.437,.25,s,[[.565,1.107],[.524,1.233,IRON],[.483,1.232,ink]])
      }
      k.cyl([-.982,.372,1.154*s],[.897,.372,1.154*s],.068,IRON,10)
    }
    if(level===2){
      const rear=heavy?[-.287,2.425,.936*s]:[-.619,1.635,.801*s]
      const top=heavy?[1.25,2.398,.933*s]:[.452,1.606,.802*s]
      const foot=heavy?[1.848,1.498,1.119*s]:[1.317,1.097,1.041*s]
      k.cyl(rear,top,.061,IRON,8)
      k.cyl(top,foot,.066,IRON,8)
      k.cyl(rear,heavy?[-.311,1.226,1.158*s]:[-1.485,1.197,1.108*s],.067,IRON,8)
      for(const v of [rear,top])k.box(...v,.169,.159,.151,ink,.03)
      k.cyl([-2.46,.798,s*1.069],[-2.686,.599,s*1.082],.063,IRON,8)
    }
    if(level===3){
      const x=heavy?1.323:.481,y=heavy?2.366:1.564
      k.box(x,y,.417*s,.285,.117,.851,ink,.024)
      k.box(x+.129,y,.447*s,.041,.059,.698,tangerine)
      k.cyl([x+.056,y+.125,.571*s],[x+.141,y+.125,.571*s],.114,TIN,10)
      k.cyl([x+.141,y+.125,.571*s],[x+.153,y+.125,.571*s],.091,HEAD,10)
      k.beam([-2.369,1.369,1.014*s],[-1.089,1.412,1.043*s],.114,.098,IRON)
      if(heavy)k.beam([-.118,1.55,s*1.098],[.712,1.544,1.109*s],.085,.104,IRON)
      else k.beam([-.519,.552,s*1.074],[.711,.349,1.129*s],.072,.091,IRON)
    }
  }
}
function powerKit(k,heavy,level){
  if(level===2){
    for(const s of sides){
      const outlet=[-2.588,1.478,s*.698]
      k.lathe(outlet,X,[[-.261,.114],[-.261,.193,CHROME],[-.202,.197,rust],[-.015,.191,IRON]],12)
      if(heavy){
        k.cyl([-.718,1.503,s*.694],[-.721,2.258,s*.698],.106,IRON,10)
        k.cyl([-.721,2.258,s*.698],[-.869,2.487,s*.701],.118,COAL,10)
      }else{
        k.slab([[1.422,1.115],[2.079,1.041],[2.128,1.243],[1.732,1.241]],0,.345*s,graphite)
        k.box(2.116,1.171,s*.153,.062,.088,.281,BLACK)
        k.box(2.155,1.168,s*.149,.018,.035,.207,tangerine)
      }
    }
    return
  }
  for(const s of sides){
    k.slab([[-2.446,1.233],[-2.292,1.213],[-2.38,1.844],[-2.562,1.936]],
      .918*s,1.012*s,IRON)
    k.slab([[-2.828,1.816],[-2.259,1.767],[-2.119,1.927],[-2.794,2.051]],
      1.146*s,1.211*s,graphite)
    k.box(-2.541,1.936,1.215*s,.314,.061,.038,tangerine)
    if(heavy){
      k.cyl([-.661,2.521,.967*s],[-.961,2.756,.967*s],.16,IRON,10)
      k.cyl([-.913,2.719,.967*s],[-.975,2.767,.967*s],.167,TIN,10)
      k.cyl([-.975,2.767,.967*s],[-.989,2.778,.967*s],.128,BLACK,10)
    }
  }
  k.slab([[-2.791,1.91],[-2.299,1.831],[-2.202,1.878],[-2.765,1.996]],-1.179,1.179,ink)
  k.box(-2.783,1.969,0,.063,.054,2.316,hot)
}

export function makeCharacter(root,body,blade,hero,assembly,paintShop) {
  const heavy=hero===2
  const skin=assembly(body,heavy?'铁犀装甲车':'赤狐跑车',heavy?halfTrack:fastback)
  const paint=paintShop(skin),metal=skin.getObjectByName('paint').material
  const gear=new T.Group()
  gear.name=heavy?'半履带底盘':'赛道底盘'
  root.add(gear)
  const animate=rollingGear(gear,heavy)
  const front=assembly(blade,heavy?'重型冲角':'前扰流铲',k=>pressureBlade(k,heavy))
  const tintBlade=heavy?null:paintShop(front,true)
  const trims=[0,1,2,3,4,5].map(n=>assembly(skin,'车身拉花'+n,k=>markings(k,heavy,n)))
  const armor=[1,2,3].map(n=>assembly(skin,'车体装甲'+n,k=>armorKit(k,heavy,n)))
  const power=[2,3].map(n=>assembly(skin,'性能套件'+n,k=>powerKit(k,heavy,n)))
  return {
    show(value){skin.visible=gear.visible=front.visible=value},
    update(options,index){
      animate(options)
      paint(index)
      tintBlade?.(index)
      metal.color.setScalar(1-clamp(options.damage||0)*.37)
      const kit=index>4?index-4:0
      for(let i=0;i<trims.length;i++)trims[i].visible=i===kit
      for(let i=0;i<armor.length;i++)armor[i].visible=options.armor>i
      for(let i=0;i<power.length;i++)power[i].visible=options.engine>i+1
    }
  }
}
