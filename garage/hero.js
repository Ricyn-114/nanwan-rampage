import * as T from '../vendor/three.module.js'
import {makeCharacter} from './coach-fleet.js'
import {Shop, makeTruck, bonnetRidge,cabCrown,coachRibbon, X,Y,Z, sides, mul, add, clamp, tau, stripes, scrape,
  COAL, BLACK, TIN, IRON, CHROME, YELLOW, LEMON, OCHRE, HEAD} from './vehicles.js'

const red = 0xbb3923, lead = 0x374551, blue=0x267eaf
const liveries = [
  [YELLOW, OCHRE, LEMON, 0x663b18, 0xffcf61],
  [0xd93628,0x8b2520,0xff6940,0x531f19,0xffac7c],
  [0x18ac98,0x087365,0x65e8bf,0x18473e,0xc4f9dc],
  [0xffa7bd,0xc86a87,0xffd2d6,0x7b4050,0xfff6dc],
  [0x333940,0x171e27,0x62707a,0x121921,0xa5a7ad],
  [0x176be1,0x103881,0x72d0ea,0x092449,0x96f4ff],
  [0x60152b,0x291523,0xe79d27,0x28121d,0xffb421],
  [0xfff4da,0x9fa492,0xffffff,0x124d61,0xef5325],
  [0x342d66,0x15122b,0x8260c4,0x1f1939,0xff7547],
  [0x103536,0x071d21,0x457c72,0x101f26,0xeba124]
].map(row=>row.map(c=>new T.Color(c)))

// Only the pressed body panels and winch uprights follow the paint swatch.
// Chrome, glass, signage and emergency fittings keep their own finishes.
function paintShop(body,fullPanel=false) {
  const mesh=body.getObjectByName('paint')
  mesh.geometry=mesh.geometry.clone()
  const {color:colors,position}=mesh.geometry.attributes
  const keys=liveries[0].map(()=>[])
  for(let i=0;i<colors.count;i++) {
    const c=new T.Color().fromBufferAttribute(colors,i)
    const slot=liveries[0].findIndex(p=>p.getHex()===c.getHex())
    // Keep both licence plates and rear bumper reflectors yellow on dark paint.
    if(slot>=0 && (fullPanel||Math.abs(position.getX(i))<2.59)) keys[slot].push(i)
  }
  let last=-1
  return index=>{
    if(last===index) return
    const recipe=liveries[index] || liveries[0]
    keys.forEach((ids,j)=>{
      const c=recipe[j]
      for(const i of ids) colors.setXYZ(i,c.r,c.g,c.b)
    })
    colors.needsUpdate=true
    last=index
  }
}

function assembly(parent,name,draw) {
  const g=new T.Group(),k=new Shop(true)
  g.name=name
  draw(k)
  k.bake(g)
  parent.add(g)
  return g
}
// Fine coach lines ride the bonnet and roof pressings. The competition
// liveries share the same surfaces, without any floating decals on the glass.
function racingKit(k,style) {
  const royal=style===6,rally=style===5
  const light=royal?0xffc448:0xfff1cc,ink=royal?0xb23b20:rally?0xfffcf0:0x26232a
  for(const s of sides) {
    for(const profile of [bonnetRidge,cabCrown]) {
      coachRibbon(k,profile,.048*s,(rally?.249:.338)*s,ink)
      coachRibbon(k,profile,.369*s,.407*s,royal?0xffcf52:rally?ink:light)
      if(rally)coachRibbon(k,profile,.285*s,.329*s,light)
    }
    if(royal) {
      for(let i=0;i<3;i++) {
        const x=1.342+i*.203
        const p=(x,z)=>[x,1.419-(x-1.335)*.047,z*s]
        k.face([p(x,.455),p(x+.149,.455),p(x+.26,.061)],light)
        k.face([[.15*i-.299,2.046,s*.716],[.15*i-.154,2.046,s*.716],
          [.15*i+.07,2.046,s*.106]],light)
      }
      for(let j=0;j<4;j++){
        const x=-1.746+j*.21
        k.face([[x,1.304,s*1.035],[x+.121,1.304,s*1.035],[x+.29,1.167,s*1.035]],light)
      }
    } else if(rally) {
      for(let j=0;j<14;j++)for(let i=0;i<2;i++) {
        const x=-2.457+j*.112,y=1.151+.073*i
        k.face([[x,y,1.035*s],[x+.112,y,1.035*s],[x+.112,y+.073,1.035*s],
          [x,y+.073,1.035*s]],(i+j)%2?0x102852:light)
      }
    } else {
      // Paired slits on the raised centre stamping catch a warm rim light.
      for(let i=0;i<3;i++){
        const x=1.492+i*.109, h=1.413-(x-1.335)*.047
        k.beam([x,h,.109*s],[x+.042,h-.002,.293*s],.056,.015,BLACK,Y)
        k.beam([x-.027,h+.005,.109*s],[x+.015,h+.003,.293*s],.016,.014,IRON,Y)
      }
    }
    if(royal||rally) {
      k.beam([-2.474,1.35,.951*s],[-.567,1.388,.951*s],.021,.137,light)
      k.beam([-2.439,1.223,1.039*s],[-.799,1.223,1.039*s],.017,.02,light)
    }
  }
}
// Goldsmith's pinstriping and a pair of stepped Art Deco wings on the
// tow bed. The diamonds follow the taper of the bonnet and the cab.
function midtownKit(k) {
  const brass=0xe09a26,sheen=0xffe4a0,rich=0xffc845
  for(const s of sides){
    for(const panel of [bonnetRidge,cabCrown]){
      coachRibbon(k,panel,.098*s,.186*s,brass)
      coachRibbon(k,panel,.162*s,.191*s,sheen,.009)
      coachRibbon(k,panel,.515*s,.538*s,rich)
    }
    for(let i=0;i<4;i++){
      const x=-2.547+i*.11,z=1.044*s,y=1.294-.071*i
      k.face([[x,y,z],[-1.08+.04*i,y,z],[-.894+.04*i,y+.092,z],[-.756+.04*i,y+.092,z],
        [-.99+.04*i,y-.038,z],[x+.045,y-.038,z]],i%2?brass:sheen)
    }
    for(const y of [1.119,1.201]){
      k.beam([-2.546,y,1.048*s],[-2.512,y+.022,1.048*s],.061,.038,rich)
    }
    k.beam([-2.472,1.364,.951*s],[-.563,1.403,.951*s],.057,.114,rich)
    k.beam([-2.389,1.396,.951*s],[-.712,1.433,.951*s],.016,.031,sheen)
    k.beam([-1.86,1.418,.568*s],[-.992,1.423,.568*s],.034,.08,brass)
    for(const [x,y,r,z] of [[1.742,1.411,.233,.376],[.021,2.049,.326,.411]]){
      const at=(dx,dz)=>[x+dx,y-(x>1?.047:.003)*dx,(z+dz)*s]
      k.face([at(-r,0),at(0,.098),at(r,0),at(0,-.098)],rich)
      k.face([at(-r,0),at(0,.098),at(r,0)],sheen)
    }
  }
}
function typhoonKit(k) {
  const pearl=0xfff6ce,copper=0xff7040,cyan=0x46eddc
  for(const s of sides){
    for(const panel of [bonnetRidge,cabCrown]){
      coachRibbon(k,panel,.052*s,.194*s,cyan)
      coachRibbon(k,panel,.219*s,.25*s,pearl)
      coachRibbon(k,panel,.323*s,.399*s,copper)
    }
    for(let i=0;i<5;i++){
      const x=-2.512+i*.32
      k.face([[x,1.313,s*1.038],[x+.188,1.313,s*1.038],[x+.417,1.048,s*1.038],
        [x+.229,1.048,s*1.038]],i===2?pearl:i<2?cyan:copper)
    }
    k.beam([-2.474,1.35,.951*s],[-.567,1.388,.951*s],.051,.114,cyan)
    k.beam([-2.439,1.223,1.039*s],[-.799,1.223,1.039*s],.021,.031,copper)
  }
}
function harbourKit(k) {
  const sea=0x107d81,deep=0x123e55,signal=0xf2542c
  for(const s of sides){
    for(const profile of [bonnetRidge,cabCrown]){
      coachRibbon(k,profile,.03*s,.215*s,deep)
      coachRibbon(k,profile,.216*s,.318*s,sea)
      coachRibbon(k,profile,.36*s,.427*s,signal)
    }
    for(let i=0;i<3;i++){
      const x=-2.46+i*.44
      k.face([[x,1.313,s*1.036],[x+.22,1.313,s*1.036],[x+.51,1.048,s*1.036],
        [x+.29,1.048,s*1.036]],[deep,sea,signal][i])
    }
    k.beam([-2.474,1.35,.951*s],[-.567,1.388,.951*s],.048,.128,deep)
    k.beam([-2.439,1.223,1.039*s],[-.799,1.223,1.039*s],.021,.031,signal)
  }
}
function plough(k) {
  // Two swept panels meet at a proud centre rib. The cutting edge and
  // painted safety chevrons follow the changing rake of the same blade.
  for(const s of sides) {
    const section=[[2.734,.251],[2.913,.147],[3.054,.147],[3.067,.233],
      [2.932,.397],[2.908,.575],[2.97,.701],[2.968,.744],[2.81,.743],[2.718,.57]]
    const shift=z=>.166*z
    const p=(x,y,z)=>[x-shift(z),y,s*z]
    k.loft([0,1.172].map(z=>section.map(([x,y])=>p(x,y,z))),
      j=>j===2?CHROME:j===3?IRON:j===4?0x332f38:j===5?0x524543:j===6||j===7?LEMON:COAL)
    for(let i=0;i<3;i++){
      const z=.191+i*.3
      k.face([p(2.948,.397,z),p(2.948,.397,z+.157),p(2.924,.575,z+.278),
        p(2.924,.575,z+.121)],0xffae21)
      k.face([p(2.949,.39,z),p(2.949,.39,z+.157),p(3.052,.263,z+.257),
        p(3.052,.263,z+.106)],0xe5841e)
      k.bolt(p(3.062,.182,z+.124),X,.022,COAL,.022)
    }
    k.slab([[2.573,.287],[2.853,.149],[2.8,.342],[2.846,.766],[2.673,.844],[2.568,.61]],
      s*1.137,s*1.236,0xa52a1e)
    k.slab([[2.62,.311],[2.745,.306],[2.794,.716],[2.685,.778],[2.602,.602]],
      s*1.23,s*1.247,0xf05b27)
    k.bolt([2.689,.551,s*1.242],mul(Z,s),.077,COAL,.024)
    k.bolt([2.689,.551,s*1.267],mul(Z,s),.042,CHROME,.026)
    k.cyl([2.621,.526,s*.677],[2.765,.526,s*.677],.196,lead,10)
    k.cyl([2.62,.526,s*.677],[2.656,.526,s*.677],.196,TIN,10)
  }
  k.slab([[2.816,.297],[2.999,.192],[3.084,.198],[2.972,.549],[3.017,.742],[2.824,.764]],
    -.055,.055,0xc43323)
}

function trainBlade(k) {
  // V-shaped locomotive pilot. The top rail drops below the headlamps and
  // rises at the outer corners. Riveted ribs follow the slope of the skirt.
  for(const s of sides) {
    const p=(z,h,offset=0)=>[3.324-z*.339-h*.206+offset,.149+h*(.657+.142*z),s*z]
    const section=z=>[p(z,0,-.182),p(z,0),p(z,.157),p(z,.879),p(z,1),
      p(z,1,-.192),p(z,.424,-.21)]
    k.loft([0,1.719].map(section),i=>i===1?TIN:i===2?0xa32c1d:i===3?0xe15021:lead)
    k.cyl(p(0,.993),p(1.72,.993),.045,LEMON,8)
    for(let i=0;i<5;i++){
      const z=.133+i*.324
      k.face([p(z-.073,.202,.012),p(z+.094,.202,.012),p(z+.058,.851,.012),
        p(z-.053,.851,.012)],0x332634)
      k.beam(p(z+.167,.111,.014),p(z+.167,.905,.012),.061,.074,0xf06526)
      k.bolt(p(z+.167,.777,.045),X,.026,CHROME,.02)
    }
    k.slab([[2.26,.348],[2.731,.196],[2.561,1.031],[2.389,1.142],[2.336,.681]],
      s*1.635,s*1.783,0x342d36)
    k.slab([[2.319,.397],[2.642,.291],[2.518,.975],[2.425,1.037]],
      s*1.782,s*1.806,red)
    k.bolt([2.476,.562,s*1.798],mul(Z,s),.073,IRON,.035)
    k.cyl([2.53,.538,s*.652],[2.862,.551,s*.671],.162,IRON,12)
    k.cyl([2.524,.537,s*.691],[2.468,.548,s*1.683],.097,IRON,8)
    k.box(2.564,1.016,s*1.681,.124,.101,.151,HEAD)
  }
  k.slab([[3.098,.133],[3.405,.148],[3.177,.844],[3.077,.869]],-.069,.069,COAL)
  k.beam([3.39,.187,0],[3.182,.832,0],.061,.098,TIN)
}

function coil(k) {
  // This assembly stretches axially, keeping the pitch uniform at every reach.
  for(const s of sides) {
    const z=.677*s
    k.cyl([0,.526,z],[1,.526,z],.074,CHROME,10)
    k.cyl([0,.526,z],[.441,.526,z],.111,red,10)
    for(const x of [.025,.381]) k.cyl([x,.526,z],[x+.043,.526,z],.123,COAL,10)
    let prev
    for(let i=0;i<=56;i++) {
      const a=tau*i/8
      const ring=Array.from({length:5},(_,j)=>{
        const b=tau*j/5,r=.153+.033*Math.sin(b)
        return [i/56+.031*Math.cos(b),.526+r*Math.cos(a),z+r*Math.sin(a)]
      })
      if(prev) k.bridge(prev,ring,i%8<5?LEMON:YELLOW)
      prev=ring
    }
  }
}
function tusks(k) {
  // Replaceable hardened teeth clamp to the folding lip, staggered clear
  // of both headlights at rest.
  for(let i=-2;i<=2;i++){
    const z=i*.408, x=2.966-Math.abs(z)*.166
    k.slab([[x-.19,.604],[x-.018,.415],[x+.121,.876],[x+.033,.82],[x-.052,.7]],
      z-.069,z+.069,lead)
    k.slab([[x-.017,.744],[x+.148,.927],[x+.091,.712]],
      z-.072,z+.072,CHROME)
    k.bolt([x+.036,.581,z],X,.037,TIN,.027)
    k.slab([[x-.012,.35],[x+.089,.441],[x+.183,.151],[x+.054,.155]],z-.074,z+.074,COAL)
  }
}
function outriggers(k) {
  for(const s of sides) {
    k.slab([[2.348,.316],[2.893,.14],[2.824,.549],[2.933,1.171],[2.637,1.076],
      [2.489,.691]],s*1.162,s*1.307,lead)
    k.slab([[2.486,.333],[2.766,.227],[2.728,.546],[2.839,1.042],[2.668,.966],
      [2.526,.641]],s*1.307,s*1.334,red)
    k.slab([[2.739,.63],[2.841,.637],[2.933,1.171],[2.822,1.118]],s*1.169,s*1.342,CHROME)
    k.bolt([2.655,.531,s*1.331],mul(Z,s),.105,BLACK,.033)
    k.bolt([2.655,.531,s*1.364],mul(Z,s),.061,TIN,.022)
    k.beam([2.371,.471,s*.867],[2.638,.513,s*1.233],.126,.14,IRON)
  }
}
function wideBlade(k) {
  for(const s of sides) {
    const section=[[2.455,.406],[2.742,.162],[2.848,.162],[2.865,.231],
      [2.738,.48],[2.797,.722],[2.809,.777],[2.598,.777]]
    k.loft([0,.634].map(t=>section.map(([x,y])=>[x-t*.41,y+t*.1,s*(1.283+t)])),
      j=>j===2?CHROME:j===3?IRON:j===4?0x282733:j===5||j===6?LEMON:lead)
    for(let i=0;i<2;i++) {
      const p=(t,h)=>[2.754-.41*t+.059*h,.48+.1*t+.24*h,s*(1.283+t)],t=.067+i*.256
      k.face([p(t,0),p(t+.135,0),p(t+.24,1),p(t+.101,1)],YELLOW)
    }
    k.slab([[2.165,.369],[2.608,.185],[2.491,.563],[2.566,.962],[2.299,.81]],
      s*1.867,s*1.984,COAL)
    k.slab([[2.239,.417],[2.534,.29],[2.409,.57],[2.478,.858],[2.354,.796]],
      s*1.98,s*2.001,red)
    k.bolt([2.348,.545,s*1.996],mul(Z,s),.061,TIN,.029)
    k.cyl([2.39,.418,s*1.189],[2.337,.423,s*1.876],.082,TIN,8)
  }
}
function skirts(k) {
  for(const s of sides) {
    const n=mul(Z,s)
    k.slab([[-.92,.373],[.962,.373],[.88,.643],[-.83,.643]],1.026*s,1.142*s,lead)
    k.cyl([-.874,.397,s*1.151],[.923,.397,s*1.151],.071,TIN,8)
    for(const x of [-.592,.011,.613]) {
      k.slab([[x-.204,.466],[x+.173,.466],[x+.242,.613],[x-.239,.613]],s*1.142,s*1.167,IRON)
      k.bolt([x-.142,.548,1.169*s],n,.022,CHROME,.011)
    }
    for(const x of [-1.57,1.695]) {
      const ring=(r,z)=>Array.from({length:11},(_,i)=>{
        const a=Math.PI*i/10
        return [x+r*Math.cos(a),.506+r*Math.sin(a),s*(z-.063*Math.pow(Math.cos(a),6))]
      })
      const lip=ring(.564,1.226),band=ring(.643,1.198),root=ring(.667,1.015)
      for(let i=1;i<lip.length;i++){
        k.face([lip[i-1],lip[i],band[i],band[i-1]],i%2?COAL:lead)
        k.face([band[i-1],band[i],root[i],root[i-1]],IRON)
        if(i%2)k.bolt(add(lip[i],[0,.024,0]),n,.02,CHROME,.013)
      }
    }
    k.cyl([-2.44,.683,1.033*s],[-2.687,.612,1.036*s],.064,IRON,8)
  }
}
function cage(k) {
  for(const s of sides) {
    const back=[-.596,2.088,s*.866],top=[.622,2.062,s*.867]
    k.cyl(back,top,.061,TIN,8)
    k.cyl([-.551,.759,s*1.067],back,.056,COAL,8)
    k.cyl(top,[1.176,1.239,s*1.019],.07,IRON,8)
    k.cyl([-.61,2.071,s*.871],[-1.348,1.346,s*1.021],.069,TIN,8)
    for(const p of [back,top])k.box(...p,.147,.145,.156,COAL,.031)
    k.box(-.624,2.09,.944*s,.073,.073,.037,0xf35829)
    k.beam([-.574,1.701,.961*s],[.774,1.683,.948*s],.056,.039,lead)
    k.beam([-.527,1.521,.999*s],[.922,1.539,.994*s],.048,.037,lead)
    k.cyl([2.338,.74,s*1.042],[2.532,1.239,s*1.02],.053,IRON,8)
    k.cyl([2.532,1.239,s*1.02],[2.483,1.264,s*.466],.047,TIN,8)
    k.box(-2.481,.726,s*1.077,.212,.367,.131,lead,.032)
    k.cyl([-2.522,.812,1.089*s],[-2.562,1.229,1.039*s],.051,IRON,8)
  }
  k.cyl([.636,2.028,-.864],[.636,2.028,.864],.049,TIN,8)
  k.cyl([-.596,2.088,-.867],[-.596,2.088,.867],.061,IRON,8)
}
function armorVisor(k) {
  // A shallow visor with four recessed rally lamps. The launcher well stays
  // open and the glass is still visible between the A-pillars.
  k.slab([[.331,2.017],[.721,1.892],[.921,1.913],[.733,2.067],[.411,2.11]],
    -.919,.919,lead)
  k.beam([.919,1.928,-.923],[.919,1.928,.923],.027,.045,0xff6334,Y)
  for(const s of sides) {
    for(const z of [.221,.569]) {
      const p=[.623,2.113,s*z]
      k.cyl(add(p,[-.112,0,0]),add(p,[.092,0,0]),.147,COAL,12,.156)
      k.lathe(p,X,[[.092,.151],[.117,.122,TIN],[.117,.099,0xf4a842]],12)
      k.cyl(add(p,[.115,0,0]),add(p,[.121,0,0]),.099,HEAD,12)
    }
    k.slab([[-.67,1.161],[-.483,1.179],[-.402,2.068],[-.653,2.144],[-.788,1.899]],
      .907*s,1.035*s,0x29303d)
    for(const y of [1.545,1.69,1.836])
      k.beam([-.681,y,s*1.042],[-.482,y+.052,s*1.042],.047,.022,0xfa7239)
    k.cyl([2.102,1.249,s*1.001],[1.061,1.342,s*1.035],.061,TIN,8)
    k.cyl([-2.412,1.374,s*1.038],[-.881,1.413,s*1.056],.059,TIN,8)
  }
}
function pipes(k) {
  for(const s of sides) {
    const z=.633*s
    k.lathe([-2.445,.351,z],X,[
      [-.345,.061],[-.345,.097,CHROME],[-.3,.097,TIN],[-.1,.125,lead],[.372,.122,IRON]
    ],10)
    k.cyl([-2.765,.351,z],[-2.728,.351,z],.083,BLACK,10)
  }
}
function boost(k) {
  for(const s of sides) {
    const z=.698*s
    k.cyl([-2.588,1.478,z],[-1.789,1.478,z],.158,blue,12)
    k.cyl([-1.789,1.478,z],[-1.668,1.478,z],.158,0x48b0cd,12,.068)
    for(const x of [-2.414,-1.881]) {
      k.cyl([x,1.478,z],[x+.065,1.478,z],.172,TIN,12)
      k.box(x,1.297,z,.102,.236,.176,lead)
    }
    k.cyl([-1.714,1.478,z],[-1.616,1.478,z],.079,LEMON,8)
    k.lathe([-2.588,1.478,z],X,[[-.23,.081],[-.23,.139,CHROME],[-.123,.159,TIN],
      [-.096,.177,BLACK],[.032,.179,lead],[.04,.143,COAL]],12)
    k.cyl([-2.773,1.478,z],[-2.721,1.478,z],.112,BLACK,12)
    k.cyl([-1.619,1.477,z],[-1.328,1.136,s*.69],.029,red,6)
  }
}
function blower(k) {
  k.box(1.851,1.388,0,.78,.186,.791,lead,.052)
  k.box(1.851,1.55,0,.672,.191,.598,TIN,.062)
  k.box(1.873,1.699,0,.722,.235,.806,IRON,.069)
  k.box(1.915,1.809,0,.573,.035,.714,lead,.01)
  for(let i=0;i<4;i++)k.box(1.69+i*.136,1.834,0,.058,.021,.657,TIN)
  for(const s of sides) {
    // Larger heat shields on the rear outlets show the upgrade in chase view.
    const p=[-2.588,1.478,s*.698]
    k.lathe(p,X,[[-.282,.126],[-.282,.197,CHROME],[-.212,.203,IRON],
      [-.178,.199,red],[-.143,.198,lead],[-.045,.199,lead],[-.013,.189,CHROME]],10)
    for(const z of [-.133,0,.133])k.box(-2.692,1.631,.698*s+z,.157,.087,.039,TIN)
  }
  for(let j=-1;j<=1;j++) {
    const z=j*.244
    k.cyl([2.213,1.699,z],[2.324,1.699,z],.106,CHROME,10,.122)
    k.cyl([2.324,1.699,z],[2.335,1.699,z],.096,BLACK,10)
    k.cyl([2.335,1.699,z],[2.345,1.699,z],.074,red,10)
  }
  for(const s of sides) for(let j=0;j<4;j++) {
    const x=1.627+.138*j
    k.cyl([x,1.57,s*.191],[x,1.476,s*.438],.048,IRON,8)
    k.cyl([x,1.476,s*.438],[x,1.244,s*.565],.048,TIN,8)
  }
}
// The rear foil is carried by swept uprights outside the nitro nozzles.
// The two cargo trays end at x=-2.106. Leave clearance behind both lids.
function speedWing(k) {
  k.slab([[-2.678,1.972],[-2.314,1.86],[-2.193,1.899],[-2.251,1.952],[-2.675,2.037]],
    -1.211,1.211,0x22242c)
  k.beam([-2.668,2.036,-1.219],[-2.668,2.036,1.219],.044,.042,0xf04b22,X)
  for(const s of sides) {
    k.slab([[-2.438,1.31],[-2.248,1.31],[-2.316,1.611],[-2.385,1.969],[-2.54,1.975]],
      s*.916,s*1.004,IRON)
    k.slab([[-2.716,1.836],[-2.278,1.799],[-2.125,1.931],[-2.592,2.098],[-2.746,2.104]],
      s*1.155,s*1.221,0x272634)
    k.slab([[-2.734,1.903],[-2.318,1.856],[-2.192,1.932],[-2.699,2.056]],
      s*1.221,s*1.236,0xe34726)
    k.bolt([-2.615,1.955,s*1.234],mul(Z,s),.033,TIN,.025)
    k.face([[-2.677,2.048,s*.891],[-2.677,2.048,s*1.099],
      [-2.231,1.951,s*1.099],[-2.23,1.951,s*.956]],0xffc244)
    k.box(-2.695,2.006,s*.764,.036,.05,.531,[0xfa3d22,'lit'])
  }
  // A ram-air intake over the blower, tapered into the original casting.
  k.loft([[1.43,1.652,1.747,.246],[1.695,1.723,1.876,.357],
    [2.156,1.771,1.891,.401],[2.253,1.796,1.904,.398]].map(([x,lo,hi,w])=>[
      [x,lo,-w],[x,hi-.033,-w],[x,hi,.066-w],[x,hi,w-.066],[x,hi-.033,w],[x,lo,w]]),
    i=>i===1||i===3?TIN:0x343341)
  k.box(2.253,1.857,0,.026,.091,.752,BLACK)
  for(const s of sides) {
    k.box(2.269,1.857,s*.159,.023,.053,.054,red)
    k.beam([1.735,1.881,s*.182],[2.25,1.907,s*.182],.028,.043,TIN)
  }
}

function jets(parent,x,y,z) {
  const g=assembly(parent,'氮气尾焰',k=>{
    for(const s of sides) {
      k.lathe([0,0,s*z],X,[[.022,.062],[-.242,.137,[0xfdffe2,'lit']],[-.436,.112,[0x99f6ff,'lit']],
        [-.708,.074,[0x2dcdff,'lit']],[-1.266,.005,[0x278bff,'lit']]],8)
      for(const t of sides) k.cyl([-.206,.073*t,s*z],[-.888,.179*t,s*z],.071,[0x75e9ff,'lit'],5,.002)
    }
  })
  g.position.set(x,y,0)
  return g
}
function magneticGuide(k) {
  // Free centre channel for the game's live cable. The bright poles frame the
  // original roller fairlead on the rear of the winch.
  for(const s of sides) {
    const z=.319*s
    k.box(-2.542,1.07,z,.281,.416,.198,lead,.029)
    k.box(-2.628,1.062,z,.246,.381,.169,red,.024)
    k.box(-2.771,1.068,z,.102,.312,.166,TIN,.021)
    k.box(-2.826,1.068,z,.028,.217,.113,0x6feafb)
    k.box(-2.685,1.248,z,.067,.016,.146,0xffc335)
  }
  k.box(-2.538,1.231,0,.197,.121,.642,red,.027)
  k.box(-2.658,1.243,0,.064,.071,.338,COAL,.018)
  k.box(-2.688,1.244,0,.025,.038,.267,0x6feafb)
}

// A four-roller fairlead replaces the two stock guides. The opening stays
// centred on the live cable at y=1.08, including with twin exhausts fitted.
function rollerGuide(k) {
  for(const s of sides) {
    const z=s*.306,y=1.08+s*.229
    k.box(-2.633,1.08,s*.402,.32,.606,.126,lead,.026)
    k.box(-2.71,1.08,s*.433,.214,.433,.065,red,.018)
    k.cyl([-2.831,.863,z],[-2.831,1.297,z],.087,CHROME,10)
    k.cyl([-2.702,y,-.325],[-2.702,y,.325],.077,TIN,10)
    for(const t of sides) {
      const h=1.08+t*.266
      k.box(-2.749,h,z,.369,.102,.248,lead,.024)
      k.box(-2.833,h,z,.204,.108,.198,red,.018)
      k.bolt([-2.933,h,z],[-1,0,0],.037,TIN)
    }
    k.bolt([-2.831,1.4,z],Y,.062,CHROME,.024)
  }
}

function pressureLines(k) {
  for(const s of sides) {
    const z=.603*s
    k.cyl([-1.53,1.311,z],[-1.112,1.643,z],.07,COAL,8)
    k.cyl([-1.477,1.355,z],[-1.207,1.564,z],.079,0xd63f22,8)
    k.cyl([-1.293,1.507,z],[-1.224,1.56,z],.086,TIN,8)
    k.beam([-1.08,1.779,.444*s],[-2.366,1.303,.155*s],.053,.09,0xd64021)
    k.cyl([-2.766,1.345,s*.321],[-2.715,1.345,s*.161],.041,IRON,8)
  }
}
function winchMotor(k) {
  // The guide sits below the rear wing so that all three engine tiers
  // leave the cable route open.
  for(const s of sides) {
    const z=s*.431
    k.slab([[-1.478,1.572],[-1.217,1.591],[-.915,1.765],[-.984,1.914],[-1.266,1.917]],
      z-.138,z+.138,0x322d3a)
    k.beam([-1.274,1.913,z],[-1.006,1.913,z],.042,.271,red)
    k.cyl([-1.397,1.72,z],[-1.512,1.758,z],.122,IRON,10)
    k.cyl([-1.504,1.757,z],[-1.542,1.768,z],.092,0xffc13f,10)
    k.cyl([-1.538,1.768,z],[-1.559,1.776,z],.071,COAL,10)
    k.cyl([-1.557,1.774,z],[-1.576,1.781,z],.043,[0xffd760,'lit'],10)
    const p=[-2.716,1.437,s*.326]
    k.bolt(p,Y,.067,LEMON,.022)
    k.cyl([-2.746,1.43,.343*s],[-2.746,1.486,.343*s],.096,COAL,8)
  }
  k.cyl([-2.735,1.471,-.374],[-2.735,1.471,.374],.056,red,8)
  k.box(-2.79,1.472,0,.045,.066,.491,[0xffae31,'lit'])
}

// The launcher hinges above the existing rear roof rail. Its fairlead clears
// the beacon bar when folded, leaving both saddles and the main drum free.
function roofMount(k) {
  for(const s of sides){
    k.slab([[-.792,2.013],[-.359,2.041],[-.47,2.535],[-.645,2.627],[-.797,2.404]],
      .285*s,.369*s,0x202331)
    k.slab([[-.772,2.152],[-.441,2.152],[-.491,2.47],[-.696,2.475]],.369*s,.383*s,red)
    k.cyl([-.619,2.51,.291*s],[-.619,2.51,.416*s],.168,COAL,12)
    k.bolt([-.619,2.51,.416*s],mul(Z,s),.112,TIN,.029)
    k.bolt([-.619,2.51,.445*s],mul(Z,s),.061,0xffb72d,.026)
    k.cyl([-.784,2.081,.406*s],[-.756,2.413,.399*s],.033,TIN,8)
  }
  k.box(-.611,2.106,0,.252,.107,1.113,COAL,.023)
  k.box(-.753,2.115,0,.043,.047,.579,[0xff3b1f,'lit'])
}
function roofSpool(k) {
  k.cyl([0,0,-.326],[0,0,.326],.149,IRON,12)
  for(const s of sides){
    k.cyl([0,0,.213*s],[0,0,.281*s],.201,0xf39020,10)
    for(let i=1;i<=3;i++)k.cyl([0,0,.061*i*s],[0,0,(.061*i-.04)*s],.164,TIN,10)
    k.slab([[.042,-.105],[.625,-.088],[.732,.063],[.189,.103]],
      s*.103,s*.154,0x27313b)
    k.slab([[.121,-.027],[.601,-.041],[.687,.036],[.188,.046]],s*.154,s*.161,0xf6ab2d)
    // Swept hooks folded back along the guide tube.
    k.slab([[.63,.051],[.702,.088],[.535,.199],[.358,.183],[.465,.119],[.487,.157]],
      s*.079,s*.133,CHROME)
  }
  k.lathe([0,0,0],X,[[.062,.162],[.254,.154,COAL],[.305,.145,CHROME],[.531,.123,red],
    [.623,.123,0xee5a20],[.656,.157,COAL],[.747,.157,0xffba2e],[.782,.131,CHROME],
    [.786,.103,0x13151a]],12)
  k.cyl([.751,0,0],[.788,0,0],.108,BLACK,12)
}

// Each saddle clips onto a bed rail above the nitro bottle. A narrow channel
// down the middle leaves the drum, boom and working rope exposed.
function cashCase(k,s) {
  const z=.745*s, shell=s<0?0x287566:0xb78036, lid=s<0?0x549d87:0xdba94b
  const web=0x373932
  for(const t of sides) {
    const x=.302*t
    k.box(x,.014,.935*s,.113,.085,.164,lead)
    k.beam([x,.027,.936*s],[x,.339,.936*s],.076,.065,IRON)
    k.beam([x,.18,.936*s],[x,.328,.721*s],.049,.051,IRON,X)
  }
  k.box(0,.348,z,.806,.056,.566,lead,.019)
  k.box(0,.493,z,.73,.231,.486,shell,.037)
  k.box(0,.6,z,.731,.025,.487,COAL)
  k.box(0,.655,z,.733,.097,.49,lid,.026)
  // Recessed carry handle, paired catches and webbing looped under the tray.
  k.box(-.366,.534,z,.02,.097,.212,COAL)
  k.box(-.387,.551,z,.037,.033,.166,IRON)
  for(const t of sides) {
    const x=.199*t
    k.box(-.369,.594,z+.163*t,.023,.081,.053,TIN)
    k.box(x,.711,z,.083,.02,.486,web)
    for(const side of sides) {
      const edge=z+side*.256
      k.box(x,.516,edge,.083,.372,.021,web)
      k.beam([x,.712,z+side*.231],[x,.682,edge],.023,.083,web,X)
    }
    k.box(x,.725,z+.124*s,.106,.025,.078,TIN)
    k.box(x,.739,z+.124*s,.064,.008,.039,web)
  }
}

export function makeHero() {
  const root=makeTruck(),drive=root.userData.update, body=root.getObjectByName('coachwork')
  const originalParts=[...body.children,root.getObjectByName('车轮')]
  const repaint=paintShop(body),metal=body.getObjectByName('paint').material
  const blade=assembly(body,'弹簧铲',plough),spring=assembly(body,'双回位簧',coil)
  const stockPlough=blade.children.slice()
  spring.position.x=2.523
  const train=assembly(body,'连撞机头',trainBlade)
  train.visible=false
  const racks=[
    [assembly(body,'增压瓶',boost),assembly(body,'机械增压',blower),assembly(body,'飞翼套件',speedWing)],
    [assembly(body,'轮眉护板',skirts),assembly(body,'防撞笼',cage),assembly(body,'重甲灯罩',armorVisor)],
    [assembly(blade,'排齿',tusks),assembly(blade,'破墙角',outriggers),assembly(blade,'宽铲臂',wideBlade)]
  ]
  assembly(body,'排气管',pipes)
  const hydraulic=assembly(body,'液压助力',pressureLines)
  const motor=assembly(body,'双绞盘电机',winchMotor)
  const guide=assembly(body,'磁力拖钩',magneticGuide)
  const rollers=assembly(body,'重型导轮',rollerGuide)
  const launcher=assembly(body,'捕空索',roofMount)
  const spool=assembly(launcher,'抛索筒',roofSpool)
  spool.position.set(-.619,2.51,0)
  const cargo=sides.map(s=>{
    const box=assembly(body,s<0?'现金箱':'金条箱',k=>cashCase(k,s))
    box.position.set(-1.703,1.355,0)
    box.children[0].material.specular.setHex(0x131515)
    return box
  })
  const standard=assembly(body,'双线机盖',k=>racingKit(k,0))
  const rally=assembly(body,'飞跃蓝',k=>racingKit(k,5))
  const royal=assembly(body,'赤金虎',k=>racingKit(k,6))
  const harbour=assembly(body,'夜航白',harbourKit)
  const typhoon=assembly(body,'风暴眼',typhoonKit)
  const midtown=assembly(body,'金街夜行',midtownKit)
  const hot=jets(body,-2.79,.351,.633),extra=jets(body,-2.818,1.478,.698)
  const names=['南湾拖车','赤狐','铁犀'],defaultPaint=[0,1,4]
  const variants=[]
  root.userData.update=(options={})=>{
    const hero=options.hero===1||options.hero===2?options.hero:0
    const variant=hero&&(variants[hero]??=makeCharacter(root,body,blade,hero,assembly,paintShop))
    if(root.userData.hero!==hero){
      root.name=names[hero]
      root.userData.hero=hero
      for(const a of originalParts)a.visible=!variant
      for(const a of stockPlough)a.visible=!variant
      launcher.position.y=hero===1?-.59:hero===2?.22:0
      hydraulic.position.y=hero===1?-.1:0
      motor.position.y=hero===1?-.087:0
      // The sports car has a shallower cutting edge and lower tooth sockets.
      for(let j=0;j<3;j++)racks[2][j].scale.y=hero===1?.681:1
      for(const v of variants)if(v)v.show(v===variant)
    }
    const {time=0,punch=0,nitro=0,engine=0,armor=0,ram=0,paint=defaultPaint[hero],damage=0,tow=false,heavyWinch=false,hauls=0}=options
    drive(options)
    if(!variant)repaint(paint)
    standard.visible=!variant&&paint<5
    rally.visible=!variant&&paint===5
    royal.visible=!variant&&paint===6
    harbour.visible=!variant&&paint===7
    typhoon.visible=!variant&&paint===8
    midtown.visible=!variant&&paint===9
    const winch=options.winchLevel??(heavyWinch?1:0)
    guide.visible=!!tow&&!winch
    rollers.visible=!!tow&&winch>0
    hydraulic.visible=!!tow&&winch>=2
    motor.visible=!!tow&&winch>=3
    launcher.visible=!!options.skyhook
    spool.rotation.z=.31+.637*clamp(options.skyPull||0)
    for(let i=0;i<cargo.length;i++){
      const box=cargo[i]
      if(!box.visible)box.userData.arrived=time
      box.visible=hauls>i
      if(!box.visible)continue
      const age=time-box.userData.arrived
      box.scale.y=age>=0&&age<.36&&!options.steady&&!options.showroom
        ? 1+.17*Math.cos(age*31)*Math.exp(-age*15) : 1
    }
    for(let i=0;i<3;i++){
      racks[0][i].visible=engine>i&&(!variant||i===0)
      racks[1][i].visible=!variant&&armor>i
      racks[2][i].visible=ram>i&&!train.visible
    }
    blade.position.x=1.65*clamp(punch)
    const reach=.15+blade.position.x
    blade.position.y=.194*clamp(punch)
    blade.visible=!train.visible
    train.position.copy(blade.position)
    spring.rotation.z=Math.atan2(blade.position.y,reach)
    spring.scale.x=Math.hypot(reach,blade.position.y)
    spring.position.x=2.523+.526*Math.sin(spring.rotation.z)
    spring.position.y=.526*(1-Math.cos(spring.rotation.z))-(hero===1&&!train.visible?.126:0)
    hot.visible=nitro>.01
    extra.visible=hot.visible && engine>=2
    hot.scale.x=hot.visible ? clamp(nitro)*(1.21+.231*Math.sin(time*61)) : 1
    extra.scale.x=extra.visible ? clamp(nitro)*(1.264+.298*Math.sin(time*76)) : 1
    metal.color.setScalar(1-clamp(damage)*.37)
    if(variant)variant.update(options,paint)
  }
  root.userData.update()
  return root
}
