import {T} from './kit.mjs'
import {Shop, X,Y,Z,sides,mul,add,COAL,IRON,TIN,CHROME,BLACK} from '../garage/vehicles.js'

const steel=0x343946, red=0xc42c21, amber=0xffb31b, blue=0x22569c
const glow=hex=>[hex,'lit'],rear=[-1,0,0]
const rail=1.231, height=1.421

// Split saddles leave the central fairlead, both cases, and the optional
// upper row of engine nozzles free. All anchors ride the sprung coachwork.
function pair(parent,name,build){
  const g=new T.Group(),k=new Shop(true)
  g.name=name
  for(const s of sides)build(k,s,rail*s)
  k.bake(g)
  parent.add(g)
  return g
}
function brackets(k,s,z){
  for(const x of [-2.396,-2.141]){
    k.beam([x,1.182,.91*s],[x,1.247,z],.107,.114,steel,X)
    k.cyl([x,1.18,.974*s],[x,1.419,z],.047,IRON,8)
    k.bolt([x,1.23,z+.045*s],mul(Z,s),.038,TIN)
  }
}
function releaseTray(k,s,z){
  k.box(-2.268,1.287,z,.833,.125,.409,steel,.023)
  k.box(-2.248,1.352,z,.716,.026,.311,BLACK)
  for(const t of sides)k.box(-2.258,1.399,z+t*.167,.741,.081,.041,TIN)
  k.box(-1.926,1.447,z,.149,.338,.41,COAL,.032)
  k.box(-1.916,1.612,z,.117,.042,.337,amber)
  k.cyl([-1.914,1.474,z],[-2.194,1.474,z],.065,IRON,8)
  k.box(-2.645,1.331,z,.158,.182,.438,COAL,.025)
  k.box(-2.72,1.335,z,.045,.123,.36,BLACK)
}
function charge(k,s,z){
  // Rounded red canisters held by dark webbing in the ejection tray.
  for(const t of sides){
    const offset=z+.084*t
    k.cyl([-2.699,1.498,offset],[-2.004,1.498,offset],.106,red,10)
    k.cyl([-2.714,1.498,offset],[-2.678,1.498,offset],.085,0xff6733,10)
    k.bolt([-2.716,1.498,offset],rear,.042,BLACK,.024)
  }
  for(const x of [-2.52,-2.2]){
    k.box(x,1.509,z,.082,.241,.394,BLACK,.018)
    k.box(x,1.637,z,.083,.023,.372,amber)
    k.box(x,1.513,s*(rail+.203),.059,.157,.018,TIN)
  }
  k.box(-2.367,1.574,z,.248,.134,.236,steel,.031)
  k.box(-2.367,1.652,z,.165,.035,.117,glow(0xff4e2e))
}
function coil(k,s,z){
  // Each yoke has a copper secondary winding and a pair of ceramic poles.
  k.box(-2.205,1.369,z,.705,.236,.214,steel,.047)
  k.cyl([-2.241,height,z],[-1.821,height,z],.183,blue,12,.134)
  k.cyl([-1.827,height,z],[-1.774,height,z],.147,TIN,12)
  for(let j=0;j<4;j++){
    const x=-2.188+j*.091
    k.cyl([x,height,z],[x+.052,height,z],.193,0xd77634,10)
  }
  k.box(-2.292,height,z,.192,.536,.333,blue,.052)
  for(const t of sides){
    const y=height+.164*t
    k.box(-2.503,y,z,.498,.173,.32,t>0?red:blue,.036)
    k.box(-2.677,y,z,.079,.191,.333,COAL,.021)
    k.box(-2.748,y,z,.103,.175,.302,CHROME,.019)
    k.box(-2.804,y,z,.028,.111,.259,glow(0x4cc8f8))
  }
  k.bolt([-2.289,height,z+.166*s],mul(Z,s),.082,TIN,.029)
}
function rocket(k,s,z){
  // Tapered combustion chamber, expansion bell and slotted exhaust shields.
  const p=[-2.34,height,z]
  k.lathe(p,X,[[-.539,.146],[-.539,.229,CHROME],[-.491,.233,IRON],
    [-.322,.17,steel],[-.236,.206,0xed5021],[-.171,.21,TIN],
    [.312,.202,red],[.351,.209,COAL],[.433,.193,amber],[.676,.097,0xea4822],
    [.741,.021,CHROME]],12)
  k.cyl([-2.855,height,z],[-2.699,height,z],.165,BLACK,12)
  for(const x of [-2.427,-2.103]){
    k.cyl([x,height,z],[x+.049,height,z],.222,0x39404d,12)
    k.box(x+.024,1.649,z,.058,.027,.101,TIN)
  }
  k.slab([[-2.62,1.557],[-2.29,1.565],[-2.474,1.755],[-2.706,1.766]],
    z-.031,z+.031,0xfaab1e)
  k.bolt([-2.288,height,s*1.434],mul(Z,s),.061,amber,.018)
}
function spool(k,s,z){
  k.box(-2.21,1.36,z,.77,.28,.26,steel,.039)
  k.cyl([-2.23,1.466,z-.237],[-2.23,1.466,z+.237],.31,COAL,12)
  for(let i=-2;i<=2;i++){
    const v=z+i*.069
    k.cyl([-2.23,1.466,v-.028],[-2.23,1.466,v+.028],.328,i%2?TIN:IRON,12)
  }
  for(const t of sides){
    k.cyl([-2.23,1.466,z+.181*t],[-2.23,1.466,z+.223*t],.365,amber,10)
    k.cyl([-2.23,1.466,z+.23*t],[-2.23,1.466,z+.266*t],.13,CHROME,6)
  }
  k.box(-2.671,1.394,z,.251,.423,.361,COAL,.051)
  for(const dy of [-1,0,1])k.box(-2.801,1.394+dy*.101,z,.021,.052,.28,glow(amber))
}
function plume(k,s,z){
  k.lathe([0,height,z],X,[[.051,.121],[-.244,.205,glow(0xfff7ce)],
    [-.586,.159,glow(0xffea70)],[-.914,.178,glow(0xffaf23)],
    [-1.414,.104,glow(0xff6b14)],[-2.734,.006,glow(0xff3b12)]],9)
  for(const t of sides){
    k.cyl([-.034,height+.12*t,z],[-1.653,height+.224*t,z-.083*s],
      .084,glow(0xffc442),6,.001)
    k.cyl([-.142,height,z+.129*t],[-1.432,height,z+.253*t],
      .091,glow(0xff751b),5,.002)
  }
}

export class PowerMount {
  constructor(hero){
    this.root=pair(hero.getObjectByName('coachwork')||hero,'主动件支架',brackets)
    this.bay=pair(this.root,'炸包滑轨',releaseTray)
    this.load=pair(this.bay,'待投炸包',charge)
    this.led=pair(this.bay,'引爆指示灯',(k,s,z)=>{
      k.box(-2.746,1.337,z,.039,.081,.284,glow(0xffffff))
      k.box(-1.918,1.644,z,.082,.021,.209,glow(0xffffff))
    }).children[0].material
    this.coil=pair(this.root,'电磁弹弓',coil)
    this.field=pair(this.coil,'聚能环',(k,s,z)=>{
      k.lathe([-.01,height,z],rear,[[0,.047],[0,.092,glow(0x97ffff)],
        [.064,.114,glow(0x2cb8ff)],[.112,.056,glow(0xc8ffff)]],12)
      for(const t of sides){
        k.cyl([0,height,z],[.168,height+.117*t,z+.064*t],.031,glow(0xe0ffff),5,.018)
        k.cyl([.168,height+.117*t,z+.064*t],[.271,height+.164*t,z],.022,glow(0x63ebff),5,.008)
      }
    })
    this.field.position.x=-2.817
    this.bars=[0,1,2].map(i=>pair(this.coil,'吸附灯 '+(i+1),(k,s,z)=>{
      const x=-2.162+.091*i
      k.cyl([x,height,z],[x+.052,height,z],.201,glow(0x65faff),12)
    }))
    this.rocket=pair(this.root,'火箭喷管',rocket)
    this.spool=pair(this.root,'破城锤链盘',spool)
    this.chambers=pair(this.rocket,'火箭燃烧室',(k,s,z)=>{
      k.cyl([-2.866,height,z],[-2.836,height,z],.127,glow(0xffffff),12)
    }).children[0].material
    this.flame=pair(this.rocket,'双尾焰',plume)
    this.flame.position.x=-2.874
    this.root.visible=false
  }
  set(profile,power,t=0){
    const slot=profile.power
    this.root.visible=slot>=1&&slot<=4
    if(!this.root.visible)return
    this.bay.visible=slot===1
    this.coil.visible=slot===2
    this.rocket.visible=slot===3
    this.spool.visible=slot===4
    // The train's side indicators and the Fox's low deck require different
    // saddle heights. Keep the active hardware under the performance wing.
    this.root.position.y=profile.special===4?.107:profile.hero===1?-.067:0
    const quiet=profile.steady||profile.flash===false
    const ready=!power||!(power.ready>t)
    if(slot===1){
      const armed=!!power?.anchor
      this.load.visible=!armed&&ready
      this.led.color.setHex(armed?0xff2712:ready?0x86ff8a:0xcd792f)
      if(armed&&!quiet)this.led.color.multiplyScalar(.62+.38*Math.cos(10*t))
    }else if(slot===2){
      const n=power?.cargo?.length||0
      this.field.visible=n>0
      this.field.scale.x=quiet?1:1+.18*Math.sin(t*19)
      for(let i=0;i<this.bars.length;i++)this.bars[i].visible=i<n
    }else if(slot===3){
      const active=!!power?.thrust
      this.flame.visible=active
      this.chambers.color.setHex(active?0xfffadc:ready?0xff6222:0x853320)
      if(active)this.flame.scale.x=quiet?1:1+.097*Math.sin(t*38)+.064*Math.cos(t*51)
    }
  }
}
