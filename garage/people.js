import * as T from '../vendor/three.module.js'
import {Shop, X,Y,Z, sides, mul, clamp, tau, MILK, BLACK, COAL} from './vehicles.js'

const ink=0x19232d, black=0x201817, work=0xffbd23, brick=0xc43929, straw=0xe0b760
const jobs=[
  ['码头师傅',0xea5d18,0xf5a721,0x2d465a,0xc7865d,0x25201e],
  ['茶餐厅伙计',0xf8ecda,0x66c1b6,0x354746,0xecaf7c,0x41281e],
  ['卖鱼大姐',0x239d9f,0x335f94,0x223b4d,0xce9064,0x221d1e],
  ['摄影爱好者',0xda4337,0x2788a2,0xbf9e73,0xeab682,0x32221c],
  ['保险经纪',0xc3d9de,0xffeccc,0x393c45,0xdca578,0x241b19],
  ['花店姑娘',0xffca3c,0xef7398,0x2c5990,0xf3b78e,0x4b2a23],
  ['田径队员',0xc62730,0x3a6bc1,0x263b6c,0xe8a06e,0x291c1d],
  ['晨运阿伯',0xf0eacb,0x92a69e,0x304859,0xbf8058,0x9a9686]
]
const trimOf=[0xf7e671,0xa9261f,0x1a5d7e,0xffdf71,0x92392f,0xe4f5ee,0xfdf8e3,0xc9ab5c]
const cache=[]
const skinMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const mix=(a,b,t)=>a+(b-a)*t

// Horizontal rings in the bind pose. The soft corners keep faces, jackets and shoes
// readable from overhead while the low facet count suits a whole street of people.
function contour(k,rings,color) {
  k.loft(rings.map(([y,x,z,a,b])=>[
    [x-a,y,z-b*.53],[x-a*.58,y,z-b],[x+a*.54,y,z-b],[x+a,y,z-b*.53],
    [x+a,y,z+b*.53],[x+a*.54,y,z+b],[x-a*.58,y,z+b],[x-a,y,z+b*.53]
  ]),color)
}

function haircut(k,job,skin,hair,trim) {
  contour(k,[[1.426,.036,0,.094,.087],[1.469,.025,0,.135,.126],
    [1.574,.026,0,.143,.135],[1.671,.012,0,.138,.126],[1.707,0,0,.098,.096]],skin)
  k.box(.171,1.524,0,.03,.042,.034,skin)
  k.box(.164,1.475,0,.006,.012,.057,0x8c4535)
  for(const s of sides) {
    k.box(-.004,1.525,s*.131,.062,.076,.038,skin)
    k.box(.169,1.558,.063*s,.016,.032,.019,black)
    k.box(.17,1.586,.059*s,.012,.013,.055,hair)
    if(job===3||job===4||job===7) {
      k.box(.178,1.561,s*.064,.028,.062,.108,ink)
      k.box(.194,1.579,s*.064,.008,.012,.082,0x567885)
      k.box(.079,1.566,s*.134,.181,.017,.018,ink)
    }
  }
  if(job===3||job===4||job===7)k.box(.179,1.567,0,.023,.014,.046,ink)
  const bob=job===2||job===5
  contour(k,[[bob?1.397:1.492,-.083,0,.061,.119],[1.569,-.058,0,.086,.144],
    [1.651,-.028,0,.128,.149]],hair)
  if(job===0||job===1||job===3) {
    contour(k,[[1.614,.01,0,.151,.131],[1.645,.009,0,.153,.14]],hair)
  } else contour(k,[[1.614,.01,0,.161,.141],[1.686,.009,0,.165,.153],
    [1.741,-.006,0,.109,.112]],hair)
  if(job===0) {
    k.cyl([.029,1.627,0],[.029,1.67,0],.212,work,10)
    k.cyl([0,1.653,0],[0,1.773,0],.186,work,10,.135)
    k.box(0,1.771,0,.271,.043,.056,work)
    k.box(.186,1.68,0,.024,.05,.067,MILK)
  } else if(job===1) {
    k.cyl([0,1.63,0],[0,1.737,0],.169,MILK,9,.182)
    k.cyl([0,1.724,0],[0,1.815,0],.205,MILK,8,.181)
    k.cyl([0,1.663,0],[0,1.688,0],.175,trim,9)
    for(const s of sides) k.box(.172,1.494,s*.043,.023,.033,.078,hair)
  } else if(job===2) {
    k.cyl([.006,1.65,0],[.006,1.675,0],.333,straw,12,.326)
    k.cyl([.006,1.675,0],[.006,1.798,0],.326,0xf2ca7c,12,.112)
    k.cyl([.006,1.694,0],[.006,1.727,0],.201,trim,12,.193)
  } else if(job===3) {
    k.cyl([.017,1.626,0],[.017,1.732,0],.188,0xe4ce98,9,.182)
    k.box(.189,1.626,0,.204,.029,.247,0xffe8b2)
    k.box(.203,1.667,0,.018,.065,.071,brick)
  } else if(job===5||job===6) {
    k.cyl([-.136,1.683,0],[-.213,1.702,0],.066,trim,7)
    k.cyl([-.179,1.695,0],[-.246,1.712,0],.082,hair,8,.107)
    if(job===5) {
      k.cyl([-.246,1.712,0],[-.284,1.719,0],.107,hair,8,.061)
      k.box(.134,1.652,.127,.062,.073,.083,brick)
    } else {
      k.cyl([-.221,1.715,0],[-.303,1.415,0],.101,hair,8,.059)
      k.cyl([.015,1.607,0],[.015,1.638,0],.172,trim,10)
    }
  } else if(job===7) {
    k.cyl([0,1.664,0],[0,1.752,0],.155,skin,10,.124)
  }
}
function clothes(k,job,skin,shirt,trim) {
  k.cyl([0,1.315,0],[0,1.49,0],.082,skin,8,.075)
  const stocky=job===0||job===3||job===7
  const deep=stocky?.153:.125
  contour(k,[[.921,0,0,.123,.175],[1.029,.014,0,deep,.18],
    [1.273,0,0,.138,.216],[1.338,-.005,0,.104,.213],[1.387,0,0,.081,.097]],shirt)
  const chest=(y,z,w,h,c)=>k.box(.148,y,z,.022,h,w,c)
  if(job===0){
    for(const s of sides) {
      k.box(.145,1.18,s*.097,.022,.347,.049,trim)
      k.box(-.133,1.183,s*.078,.018,.347,.049,trim)
    }
    k.box(.012,1.002,0,.322,.062,.371,trim)
    k.box(.151,1.175,0,.021,.351,.028,ink)
  } else if(job===1||job===2){
    k.box(.147,.986,0,.078,.332,.346,trim)
    k.box(.018,1.067,0,.284,.061,.386,trim)
    for(const s of sides)k.beam([.116,1.346,.091*s],[.178,1.092,.091*s],.036,.043,trim)
    k.box(.192,.962,0,.021,.094,.184,job===1?MILK:ink)
  } else if(job===3) {
    for(const s of sides) {
      k.beam([.079,1.389,.106*s],[.19,1.161,.081*s],.028,.03,ink)
      chest(1.012,.126*s,.073,.077,trim)
      k.box(-.137,1.134+.085*s,.059*s,.017,.076,.069,trim)
    }
    k.box(.19,1.142,0,.106,.138,.242,ink)
    k.cyl([.237,1.14,0],[.312,1.14,0],.068,COAL,8)
    k.cyl([.312,1.14,0],[.321,1.14,0],.051,0x627c93,8)
  } else if(job===4) {
    k.beam([.084,1.373,0],[.152,1.28,0],.04,.069,trim)
    k.beam([.151,1.302,0],[.159,.949,0],.027,.067,trim)
    chest(1.202,.112,.074,.091,MILK)
  } else if(job===5){
    for(const [y,z] of [[1.27,.065],[1.18,-.091],[1.063,.034],[.981,-.065]]) {
      chest(y,z,.076,.026,trim);chest(y,z,.026,.076,trim)
      k.box(-.123,y,z,.027,.048,.051,trim)
    }
  } else if(job===6) {
    k.box(.004,1.23,0,.273,.065,.432,trim)
    chest(1.159,0,.019,.35,ink)
    k.box(-.138,1.149,0,.018,.18,.201,trim)
    k.box(-.148,1.147,0,.014,.119,.044,brick)
  } else {
    k.box(.009,.982,0,.316,.051,.364,trim)
    k.box(.17,.98,0,.025,.064,.071,0x6a4b2d)
  }
}
function construct(index) {
  const job=index&7, [,base,other,pants,skin,hair]=jobs[job]
  const shirt=index&8?other:base,trim=trimOf[job]
  const rig=[],k=new Shop(true),indices=[],weights=[]
  // Each vertex has a single rigid influence. Joint surfaces overlap at the seams.
  function joint(parent,x,y,z,draw) {
    const id=rig.length
    rig.push({parent,x,y,z})
    draw()
    const size=k.parts.get('paint').pos.length/3
    while(indices.length<4*size) {
      indices.push(id,0,0,0)
      weights.push(1,0,0,0)
    }
    return id
  }
  const hips=joint(-1,0,.861,0,()=>{
    k.box(0,.859,0,.238,.16,.337,pants)
    k.box(0,.914,0,.271,.064,.391,ink)
  })
  const top=joint(hips,0,.899,0,()=>clothes(k,job,skin,shirt,trim))
  joint(top,0,1.424,0,()=>haircut(k,job,skin,hair,trim))
  const short=job===3||job===7
  for(const s of sides) {
    const legZ=s*.092, armZ=s*.228, shoe=job===4?0x422518:job===6?brick:ink
    const thigh=joint(hips,0,.861,legZ,()=>{
      k.cyl([0,.878,legZ],[0,.428,legZ],.105,pants,7,.085)
      if(short) k.cyl([0,.582,legZ],[0,.426,legZ],.091,skin,7,.087)
    })
    const knee=joint(thigh,0,.464,legZ,()=>{
      k.cyl([0,.489,legZ],[0,.074,legZ],.085,short?skin:pants,7,.068)
      if(job===6||short) k.cyl([0,.217,legZ],[0,.083,legZ],.075,MILK,7)
    })
    joint(knee,0,.067,legZ,()=>{
      k.box(.052,.061,legZ,.253,.109,.153,shoe)
      k.box(.049,.014,legZ,.261,.024,.156,job===4?BLACK:MILK)
    })
    const shoulder=joint(top,0,1.301,armZ,()=>{
      k.cyl([0,1.326,armZ],[0,1.017,armZ],.077,job===6?shirt:skin,7,.055)
      if(job!==7){
        k.cyl([0,1.332,armZ],[0,1.155,armZ],.091,shirt,7,.086)
        k.cyl([0,1.179,armZ],[0,1.143,armZ],.087,trim,7)
      }
    })
    joint(shoulder,0,1.043,armZ,()=>{
      k.cyl([0,1.066,armZ],[0,.784,armZ],.062,job===6?shirt:skin,7,.046)
      k.box(.013,.759,armZ,.111,.126,.1,job===0?ink:skin)
      if(job===4 && s===1) {
        k.box(.009,.674,armZ,.144,.067,.043,ink)
        k.box(.009,.526,armZ,.401,.264,.109,0x63391f)
        k.box(.009,.559,armZ,.405,.022,.123,0x342313)
        k.box(.009,.569,armZ+.059,.058,.043,.014,work)
      }
    })
  }
  const b=k.parts.get('paint'),g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4))
  g.setIndex(b.indices)
  g.computeVertexNormals()
  return {rig,g}
}

export function makePed(i=0) {
  const index=i&15,job=i&7
  if(!cache[index]) cache[index]=construct(index)
  const {rig,g}=cache[index]
  const root=new T.Group(),mesh=new T.SkinnedMesh(g,skinMaterial)
  const bones=rig.map(()=>new T.Bone())
  rig.forEach(({parent,x,y,z},j)=>{
    const p=rig[parent]
    bones[j].position.set(p?x-p.x:x,p?y-p.y:y,p?z-p.z:z)
    ;(p?bones[parent]:mesh).add(bones[j])
  })
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.37)
  mesh.castShadow=true
  mesh.receiveShadow=true
  root.name=jobs[job][0]
  root.userData.centerY=.95
  root.add(mesh)
  mesh.scale.setScalar(.957+.014*((i*5+2)%7))
  const [hips,top,head]=bones, seed=(i*.618034)%1
  let last,phase=seed
  root.userData.update=({time=0,speed=0,tumble=0}={})=>{
    const dt=last===undefined?0:Math.max(0,time-last)
    last=time
    speed=Math.abs(speed)
    const walk=clamp(speed/.67),run=clamp((speed-1.75)/2.6),air=clamp(tumble)
    const contact=.573-.188*run,reach=(.644+.216*run)*walk
    phase=(phase+dt*speed*contact/((.644+.216*run)*mesh.scale.x))%1
    const theta=phase*tau, t=time+seed*17
    const idle=Math.sin(t*2.273),buck=Math.sin(t*13)
    const gesture=(1-walk)*(1-air)*clamp(.65+Math.sin(t*1.48))
    const dip=.041+.068*run
    let height=.85+.006*idle-walk*(.012+dip*(1+Math.cos(2*theta+tau*(.5-contact)))*.5)+run*.009
    for(let j=0;j<2;j++) {
      const p=(phase+.5*j)%1
      if(p<=contact) {
        const x=reach*(.5-p/contact)
        height=Math.min(height,.067+Math.sqrt(.794*.794-x*x))
      }
    }
    hips.position.y=mix(height,.861,air)
    hips.position.z=.016*Math.sin(theta)*walk
    top.rotation.set(.028*idle,.14*walk*Math.sin(theta),-.037-.205*run+.014*idle)
    head.rotation.set(.054*Math.cos(t*2),.39*Math.sin(t*1.32)*(1-run*.71),.027+.123*run+.052*idle+air*.34)
    if(job===3||job===4)head.rotation.z-=.26*gesture
    if(job===2||job===7)head.rotation.y+=.51*gesture
    for(let j=0;j<2;j++) {
      const s=j?1:-1, p=(phase+.5*j)%1
      const thigh=bones[3+j*5],knee=bones[4+j*5],foot=bones[5+j*5]
      const shoulder=bones[6+j*5],elbow=bones[7+j*5]
      // Constant ground velocity in stance, bent-knee recovery on the way through.
      const swing=clamp((p-contact)/(1-contact))
      const x=reach*(p<contact?.5-p/contact:-.5*Math.cos(Math.PI*swing))
      const lift=walk*Math.sin(Math.PI*swing)*(.123+.183*run)*(1+.373*Math.cos(Math.PI*swing))
      const y=hips.position.y-.067-lift
      const bend=Math.acos(clamp(Math.hypot(x,y)/.794))
      const upper=Math.atan2(x,y)+bend
      const flutter=s*Math.sin(12*t+s)
      thigh.rotation.set(-s*mix(.019,.481+.214*flutter,air),0,mix(upper,s*.891+.387*buck,air))
      knee.rotation.z=mix(-2*bend,-.761+.479*flutter,air)
      foot.rotation.z=mix(2*bend-upper-lift*(1.4+.94*run),.375*flutter,air)
      const pump=-Math.cos(p*tau)*walk
      const hold=job===4&&j===1?.479:1
      shoulder.rotation.set(-s*mix(.117+.031*idle+run*.107,1.797+.673*flutter,air),0,
        mix((-.132-.387*run+pump*(.509+.456*run))*hold,.488+.963*flutter,air))
      elbow.rotation.set(0,0,mix((.288+.091*idle+run*.918+.197*pump)*hold,.674+.478*buck,air))
      if(gesture>0) {
        // Different waiting poses: checking the camera, waving a fare over,
        // looking at a watch, resting a hand on the waist or stretching.
        if(job===3||(job===4&&s===-1)) {
          shoulder.rotation.z+=gesture*.614
          shoulder.rotation.x+=gesture*s*.071
          elbow.rotation.z+=gesture*1.107
          elbow.rotation.y+=gesture*s*.723
        } else if((job===0||job===2)&&s===1) {
          shoulder.rotation.x-=gesture*.497
          shoulder.rotation.z+=gesture*1.855
          elbow.rotation.z+=gesture*(1.082+.35*Math.sin(t*9))
        } else if(job===6) {
          shoulder.rotation.x-=gesture*s*2.517
          elbow.rotation.z+=gesture*.284
        } else if(s===-1) {
          shoulder.rotation.z-=gesture*.549
          shoulder.rotation.x+=gesture*.402
          elbow.rotation.z+=gesture*1.121
          elbow.rotation.x-=gesture*.765
        }
      }
    }
  }
  root.userData.update()
  last=undefined
  return root
}
