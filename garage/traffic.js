import * as T from '../vendor/three.module.js'
import {Shop, X, Y, Z, sides, mix, mul, clamp, tau, opening, panel, windowPane, scrape, COAL, BLACK,
  RUBBER, TIN, IRON, MILK, axles} from './vehicles.js'

const plate=0x274f83, chrome=0xbac0bb, amber=0xff9d3a, stop=0xe53923
const catalogue=[
  ['南湾红的',0xcb3726,0xf1e5c5,0x973826],
  ['城南绿的',0x177e70,0xffd261,0x25493d],
  ['四门轿车',0x304a6a,0x304a6a,0x182738],
  ['双门跑车',0x913243,0x962f42,0x581c2e],
  ['海丰鲜鱼',0xb9dada,0xece5d3,0x297b8e],
  ['客运面包车',0xe3d0a4,0xe7d3aa,0xb7462b],
  ['城南电器',0x386da0,0x315679,0x204970],
  ['南湾汽水',0xd85234,0xf4eac9,0xac3525],
  ['南湾银行',0x0c5144,0xffbc29,0x0c3634],
  ['南湾金库',0x902421,0xf4a72d,0x262931]
]
function tyre() {
  const k=new Shop(true), group=new T.Group()
  k.lathe([0,0,0],Z,[[-.128,.041],[-.128,.298,BLACK],[-.091,.337,RUBBER],
    [.093,.337,RUBBER],[.128,.298,BLACK],[.128,.221,COAL],[.132,.202,chrome],
    [.128,.154,0x727c7d],[.119,.141,COAL],[.143,.082,chrome]],12)
  k.cyl([0,0,-.13],[0,0,.146],.082,0x9ea7a3,8)
  for(let j=0;j<5;j++) {
    const a=tau*j/5
    k.face([[.08,-.193],[.129,-.121],[.129,.121],[.08,.193]].map(([r,d])=>
      [Math.cos(a+d)*r,Math.sin(a+d)*r,.143]),chrome)
  }
  k.bake(group)
  return group
}

function underbody(k,color,trim,rear,front) {
  k.box(0,.383,0,4.262,.283,1.321,COAL)
  k.slab([[-2.196,.32],...opening(rear,.336,.389,.304),...opening(front,.336,.389,.304),
    [2.185,.308],[2.183,.752],[-2.196,.757]],-.906,.906,color)
  for(const s of sides) {
    k.box((rear+front)*.5,.366,.904*s,front-rear-.813,.115,.042,trim)
    for(const x of [rear,front]) {
      const arch=opening(x,.336,.385,.299)
      k.slab([...arch,...opening(x,.336,.42,.299).reverse()],.894*s,.939*s,color)
      k.slab([...arch,...opening(x,.336,.364,.299).reverse()],.663*s,.909*s,COAL)
    }
    k.box(2.013,.649,.91*s,.139,.06,.026,amber)
    k.box(-2.111,.62,.91*s,.121,.091,.025,stop)
    k.box(s*2.183,.374,0,.151,.189,1.913,COAL,.035)
    k.box(s*2.212,.436,0,.11,.04,1.861,chrome)
    k.box(s*2.263,.377,0,.025,.152,.441,plate)
    k.box(s*2.278,.379,0,.005,.049,.327,0xadc1c0)
  }
}
function faces(k,tall,round) {
  const y=tall?.781:.673
  k.box(2.184,y,0,.043,.249,1.796,BLACK)
  for(let i=-1;i<=1;i++)k.box(2.214,y+i*.064,0,.023,.017,.894,IRON)
  k.box(2.229,y,0,.012,.092,.104,chrome)
  for(const s of sides) {
    if(round) {
      for(const z of [.546,.777]){
        k.cyl([2.183,y,z*s],[2.23,y,z*s],.111,TIN,9)
        k.cyl([2.231,y,z*s],[2.24,y,z*s],.092,0xffeabb,9)
      }
    } else {
      k.box(2.222,y,.609*s,.054,.16,.28,0xffecbc)
      k.box(2.222,y,.814*s,.052,.16,.095,amber)
      k.box(2.253,y+.043,.614*s,.013,.025,.272,MILK)
    }
    k.box(-2.196,.699,.628*s,.056,.194,.518,COAL)
    k.box(-2.227,.707,.566*s,.028,.131,.342,stop)
    k.box(-2.227,.707,.8*s,.028,.131,.087,amber)
    k.box(-2.241,.731,.546*s,.005,.027,.317,0xf98960)
  }
}
function mirror(k,x,y,s) {
  k.box(x,y-.039,s*.904,.052,.033,.226,BLACK)
  k.box(x-.031,y,s*.995,.093,.112,.133,COAL)
  k.box(x-.079,y,s*.995,.014,.084,.105,0x86a0a9)
}
function windowStrip(k,at,s,frames,color) {
  const side=(l,r,b,t)=>[at(l,b,s),at(r,b,s),at(r,t,s),at(l,t,s)]
  k.face(side(0,1,0,.039),color)
  k.face(side(0,1,.95,1),color)
  let left=0
  for(let i=0;i<frames.length;i+=2){
    const l=frames[i],r=frames[i+1]
    k.face(side(left,l,.039,.95),i===0?color:COAL)
    windowPane(k,side(l,r,.039,.95),.038,i%4===0)
    left=r
  }
  k.face(side(left,1,.039,.95),color)
}
function sedan(k,index,color,roof,trim) {
  const taxi=index<2,coupe=index===3, height=coupe?1.318:1.424
  underbody(k,color,trim,-1.376,1.421)
  panel(k,[[-2.206,.68,.921,.801,.062],[-1.985,.69,.974,.857,.059],
    [-1.493,.703,.986,.869,.056],[.913,.697,.986,.864,.055],
    [1.977,.681,.867,.843,.067],[2.196,.607,.823,.829,.051]],color)
  const aft=coupe?-1.824:-1.5
  const at=(u,v,s)=>mix([aft-(.875+aft)*v,.983+(height-.983)*v,s*(.873-.156*v)],
    [1.033-.699*v,.983+(height-.983)*v,s*(.873-.156*v)],u)
  windowPane(k,[at(1,0,-1),at(1,0,1),at(1,1,1),at(1,1,-1)],.057,true)
  windowPane(k,[at(0,0,-1),at(0,0,1),at(0,1,1),at(0,1,-1)],.071)
  faces(k,false,coupe)
  for(const s of sides) {
    windowStrip(k,at,s,coupe?[.207,.409,.431,.934]:[.107,.468,.49,.947],roof)
    k.box(-.191,.959,s*.925,2.524,.03,.027,chrome)
    k.box(-.204,.822,s*.93,3.853,.052,.024,taxi?roof:trim)
    k.box(-.184,.498,s*.914,1.885,.048,.027,COAL)
    for(const x of coupe?[-.677,.891]:[-.933,-.21,.916])k.box(x,.725,s*.924,.017,.445,.012,trim)
    for(const x of coupe?[-.501]:[-.762,-.049])k.box(x,.883,s*.941,.168,.034,.026,chrome)
    mirror(k,.819,1.036,s)
    k.beam([1.048,.975,s*.612],[1.965,.869,s*.569],.008,.016,trim)
    if(taxi) {
      k.print(19,[.435,.67,.924*s],mul(X,s*.826),mul(Y,.214))
      k.box(-.594,.692,.918*s,.253,.155,.019,roof)
      k.box(-.589,.692,.93*s,.167,.088,.018,trim)
    }
  }
  panel(k,[[-.894,height-.018,height+.059,.699,.031],[-.636,height-.027,height+.097,.703,.036],
    [.216,height-.022,height+.085,.701,.036],[.352,height-.027,height+.047,.694,.029]],roof)
  if(taxi){
    k.box(-.164,1.531,0,.301,.053,.816,BLACK)
    k.box(-.165,1.643,0,.256,.188,.763,0xffdb8a,.023)
    for(const s of sides)k.print(12,[s*.131-.165,1.636,0],mul(Z,-s*.542),mul(Y,.178))
    k.print(13,[-.165,1.739,0],mul(Z,.511),mul(X,.224))
  }
  if(coupe) {
    k.box(-2.083,.966,0,.083,.121,1.113,trim)
    k.box(-2.081,1.043,0,.216,.064,1.72,color,.021)
  }
}
function crates(k){
  for(const x of [-1.694,-.894,-.094]) for(const s of sides) {
    const z=s*.396, high=(s===1 && x<-.9)||(s===-1&&x>-.2)
    for(let layer=0;layer<=(high?1:0);layer++) {
      const y=1.061+layer*.443
      k.box(x,y,z,.717,.42,.723,layer?0x97663b:0xba864e,.021)
      for(const t of sides) {
        k.box(x+.237*t,y+.217,z,.061,.021,.718,0x66492d)
        k.box(x+.237*t,y,z+s*.362,.061,.413,.018,0x704d30)
      }
      k.box(x,y+.222,z,.263,.011,.224,0xe5c896)
    }
  }
}
function cabover(k,index,color,roof,trim) {
  const van=index<6,fish=index===4
  underbody(k,color,trim,van?-1.343:-1.279,1.493)
  const aft=van?-2.193:.368, width=2.186-aft
  panel(k,[[aft,.693,1.26,.854,.054],[aft+.162,.694,1.268,.868,.06],
    [2.085,.681,1.262,.867,.061],[2.185,.643,1.191,.834,.076]],color)
  const at=(u,v,s)=>mix([aft+.067*v,1.254+.691*v,s*(.894-.089*v)],
    [2.137-.347*v,1.246+.699*v,s*(.894-.089*v)],u)
  windowPane(k,[at(1,0,-1),at(1,0,1),at(1,1,1),at(1,1,-1)],.057,true)
  windowPane(k,[at(0,0,-1),at(0,0,1),at(0,1,1),at(0,1,-1)],.094)
  for(const s of sides) {
    windowStrip(k,at,s,van?[.035,.301,.322,.61,.633,.87,.882,.965]:[.061,.688,.713,.94],color)
    k.box((aft+2.098)*.5,.98,s*.929,width-.093,.219,.028,trim)
    k.box((aft+2.098)*.5,.837,s*.929,width-.093,.04,.028,trim)
    k.box((aft+2.098)*.5,1.226,s*.925,width-.094,.039,.028,COAL)
    k.box(.632,.941,s*.945,.017,.557,.014,COAL)
    k.box(.847,1.146,s*.939,.177,.056,.037,COAL)
    mirror(k,1.985,1.36,s)
    if(van) {
      k.box(-.857,.858,s*.939,.017,.717,.016,COAL)
      k.box(-.647,1.142,s*.947,.183,.038,.028,chrome)
      if(fish){
        k.box(-1.461,1.528,s*.887,1.414,.723,.103,MILK)
        k.print(17,[-1.461,1.531,s*.943],mul(X,1.284*s),mul(Y,.34))
      }
      for(let i=0;i<3;i++) k.box(-1.984,.827+i*.061,s*.939,.244,.033,.037,trim)
      scrape(k,[-.184,.563,s*.91],[.414,0,0],[0,.043,0],0x985c3f,MILK)
    }
  }
  panel(k,[[aft+.049,1.914,2.024,.797,.035],[aft+.214,1.911,2.079,.814,.047],
    [1.593,1.918,2.073,.821,.047],[1.826,1.919,2.006,.777,.041]],roof)
  faces(k,true,false)
  k.box(2.186,1.031,0,.022,.064,1.667,trim)
  if(van){
    for(let i=-2;i<=2;i++)k.box(-.243,2.077,i*.268,3.399,.019,.039,roof)
    k.box(-2.195,1.003,0,.032,.199,1.783,trim)
    k.box(-2.222,1.097,0,.052,.064,.338,COAL)
  }else{
    k.box(-.941,.785,0,2.521,.131,1.864,trim)
    if(index===6) {
      crates(k)
      for(const s of sides) {
        k.box(-.946,1.087,s*.922,2.489,.497,.068,color)
        k.print(18,[-.945,1.117,s*.958],mul(X,s*1.295),mul(Y,.327))
        for(const y of [.86,1.317]) k.box(-.942,y,.952*s,2.537,.059,.046,roof)
        for(const x of [-2.159,-1.924,.044,.273]) k.box(x,1.086,s*.952,.072,.514,.072,trim)
      }
      k.box(-2.169,1.085,0,.069,.489,1.881,color)
      k.box(-2.214,1.084,0,.033,.054,1.821,roof)
    } else {
      k.box(-.941,1.567,0,2.523,1.482,1.93,color,.052)
      k.box(-.942,2.316,0,2.526,.095,1.932,roof,.04)
      const bullion=index>=8
      if(index===9){
        k.box(-.942,2.468,0,1.98,.154,1.49,trim,.04)
        for(let i=-2;i<=2;i++)k.box(-.942+i*.34,2.576,0,.212,.111,1.271,roof,.013)
        for(const s of sides){
          k.box(-.939,.872,s*.979,2.526,.172,.094,trim,.023)
          k.box(-2.322,1.474,s*.463,.151,.905,.789,trim,.023)
          for(let j=0;j<3;j++)k.box(-2.413,1.25+.198*j,s*.465,.064,.071,.635,roof,.011)
          k.box(1.801,1.029,s*.952,.589,.373,.083,trim,.036)
        }
        for(let j=0;j<4;j++)k.box(2.192-.081*j,1.267+j*.152,0,.081,.053,1.659,trim)
      }
      if(bullion) {
        k.box(-.942,2.375,0,1.842,.051,1.323,trim)
        k.print(2,[-.942,2.41,0],mul(X,1.626),mul(Z,-.55))
        k.box(1.084,2.072,0,.261,.08,1.39,COAL)
        k.box(2.227,1.102,0,.047,.11,1.71,roof)
        k.box(2.22,.635,0,.181,.113,1.96,IRON)
        for(const s of sides){
          k.box(1.077,2.166,s*.49,.222,.152,.355,amber,.034)
          k.box(2.26,.792,s*.476,.094,.576,.071,COAL)
          k.box(-1.977,1.558,s*.981,.157,1.423,.041,roof)
          k.box(.095,1.558,s*.981,.157,1.423,.041,roof)
          k.box(-2.25,1.863,s*.463,.03,.198,.823,roof)
        }
      }
      for(const s of sides) {
        k.box(-.942,1.135,s*.966,2.484,.141,.019,roof)
        k.print(bullion?2:14,[-.957,1.748,s*.968],mul(X,s*(bullion?1.7:2.075)),mul(Y,.601))
        k.box(-2.212,1.59,s*.463,.042,1.383,.869,trim)
        k.box(-2.235,1.59,s*.463,.021,1.322,.825,color)
        k.box(-2.256,1.58,s*.153,.046,1.439,.041,chrome)
        k.box(-2.282,1.429,s*.232,.036,.044,.214,IRON)
      }
    }
  }
}

const bodies=[],wheels=[]
export function makeCivilian(i=0) {
  const index=i===8||i===9?i:i&7, [name,color,roof,trim]=catalogue[index]
  if(!bodies[index]) {
    const k=new Shop(true), node=new T.Group()
    if(index<4) sedan(k,index,color,roof,trim)
    else cabover(k,index,color,roof,trim)
    k.bake(node,true)
    bodies[index]=node
  }
  const style=index<4?0:index<6?1:2
  if(!wheels[style]) wheels[style]=axles(tyre(),style?1.493:1.421,[-1.376,-1.343,-1.279][style],.337,.82,.82)
  const root=new T.Group(),body=bodies[index].clone(),spin=wheels[style](root)
  root.name=name
  for(const part of body.children) part.material=part.material.clone()
  root.add(body)
  let last,angle=0,wear=-1
  root.userData.update=({time=0,speed=0,steer=0,roll=0,pitch=0,damage=0}={})=>{
    const dt=last===undefined?0:Math.max(0,time-last)
    last=time
    angle=(angle-speed*dt/.337)%tau
    spin(steer,angle)
    body.rotation.set(roll,0,pitch,'ZXY')
    const d=clamp(damage)
    if(d!==wear) {
      body.position.y=-.038*d
      for(const part of body.children) {
        part.morphTargetInfluences[0]=d
        part.material.color.setScalar(1-d*.54)
      }
      wear=d
    }
  }
  return root
}
