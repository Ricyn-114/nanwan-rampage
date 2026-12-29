import * as T from '../vendor/three.module.js'
import {Shop, X,Y,Z,sides,mul,add,mix,tau,clamp,windowPane,panel,
  MILK, INK, COAL, BLACK, TIN, IRON, HEAD, YELLOW} from './vehicles.js'

const navy=0x1d344f, white=0xf0ead8, scarlet=0xbf3526, sky=0x37698b
function nose(k) {
  // A split bubble windscreen, built in three sections along the cowl.
  const front=(s,v)=>[2.574-.79*v,1.223+1.093*v,s*(.788+.039*v)]
  const jamb=(s,v)=>[1.854-.361*v,1.236+1.097*v,s*(1.048-.129*v)]
  const aft=(s,v)=>[-1.377+.216*v,1.263+1.074*v,s*(1.053-.133*v)]
  const chin=(s,u)=>[2.163+.335*u,.694+.514*u,s*(.69+.091*u)]
  for(const s of sides) {
    const a=front(s,0),b=front(s,1)
    const center=v=>[2.73-.903*v,1.223+1.099*v,s*.024]
    windowPane(k,[center(0),a,b,center(1)],.042,s===1)
    windowPane(k,[a,jamb(s,0),jamb(s,1),b],.062)
    k.face([a,center(0),chin(0,1),chin(s,1)],white)
    windowPane(k,[chin(0,0),chin(s,0),chin(s,1),chin(0,1)],.093)
    k.face([chin(s,0),chin(s,1),jamb(s,0),[1.851,.576,s*.758]],white)
    k.face([chin(s,1),jamb(s,0),a],navy)
    k.beam(a,b,.059,.061,navy)
    const at=(u,v)=>mix(aft(s,v),jamb(s,v),u)
    const pane=(l,r,b,t)=>[at(l,b),at(r,b),at(r,t),at(l,t)]
    k.face(pane(0,.073,0,1),navy)
    k.face(pane(.073,1,.924,1),navy)
    k.face(pane(.073,1,0,.119),navy)
    k.face(pane(.073,1,.017,.062),white)
    windowPane(k,pane(.073,.541,.119,.924),.038,true)
    windowPane(k,pane(.573,.976,.119,.924),.039)
    k.face(pane(.541,.573,.119,.924),white)
    k.face(pane(.976,1,.119,.924),navy)
    k.beam(at(.558,0),at(.558,1),.045,.078,navy)
    k.beam(at(.029,.956),at(.966,.956),.043,.062,white)
    k.box(.455,.967,1.057*s,.038,.619,.027,navy)
    k.box(-1.226,.967,1.057*s,.038,.617,.027,navy)
    for(const x of [-1.017,.669])k.box(x,1.157,s*1.073,.221,.053,.046,COAL)
    k.box(.239,1.237,1.051*s,3.184,.099,.044,scarlet)
    k.print(1,[-.292,.948,1.062*s],mul(X,s*1.067),mul(Y,.398))
    k.box(1.118,.956,1.06*s,.575,.273,.028,navy)
    k.print(16,[1.118,.967,1.076*s],mul(X,s*.44),mul(Y,.272))
    const rear=[[-1.386,1.233],[-1.15,2.328],[-1.666,2.274],[-2.41,1.987],[-2.526,1.453],[-2.17,1.173]]
    k.face(rear.map(([x,y])=>[x,y,s*(1.051+(x+1.376)*.264)]),navy)
    k.beam([-1.818,1.403,.944*s],[-2.342,1.536,.781*s],.063,.076,white)
  }
  k.beam([2.732,1.216,0],[1.828,2.339,0],.054,.074,navy)
  k.beam([2.244,.677,0],[2.544,1.204,0],.09,.079,white)
  k.slab([[-.8,1.206],[0,1.217],[.8,1.206],[.718,1.147],[-.718,1.147]],2.423,2.545,navy,0)
  panel(k,[[-2.627,1.145,1.928,.597,.093],[-2.029,.671,2.159,.77,.092],
    [-1.378,.532,2.259,.852,.141],[1.58,.519,2.286,.764,.141],[1.899,.598,2.246,.708,.062]],navy)
  panel(k,[[-2.512,1.097,1.29,.63,.065],[-1.414,.443,1.295,.87,.183],[1.626,.438,1.286,.883,.169],
    [1.886,.511,1.26,.779,.127],[2.197,.666,1.207,.637,.072]],white)
  panel(k,[[-2.059,2.017,2.217,.591,.079],[-1.167,2.253,2.441,.842,.081],
    [1.464,2.261,2.429,.853,.073],[1.865,2.284,2.381,.765,.044]],navy)
  k.box(1.456,.414,0,.219,.193,.335,navy,.043)
  k.cyl([1.357,.453,0],[1.761,.255,0],.217,COAL,12,.241)
  k.cyl([1.749,.26,0],[1.802,.226,0],.187,HEAD,12)
}
function skids(k) {
  for(const s of sides) {
    const low=[-1.926,.067,1.112*s],high=[1.912,.067,1.112*s]
    k.cyl(low,high,.064,COAL,8)
    k.cyl(high,add(high,[.354,.137,0]),.064,COAL,8)
    for(const x of [-1.202,1.239]) {
      k.cyl([x,.736,s*.673],[x,.087,s*1.101],.069,IRON,8)
      k.cyl([x-.125,.07,s*1.112],[x+.125,.07,s*1.112],.077,navy,8)
    }
    k.cyl([-.916,.622,1.161*s],[.826,.622,1.161*s],.052,COAL,7)
    for(const x of [-.832,.741])k.cyl([x,.666,.887*s],[x,.622,1.161*s],.039,IRON,7)
    k.box(.168,.679,s*1.168,.461,.114,.123,COAL,.022)
    k.box(.17,.748,s*1.183,.394,.11,.131,[s===1?0xff3727:0x3d7bff,s===1?'red':'blue'],.033)
  }
}
function engines(k) {
  panel(k,[[-1.977,2.134,2.545,.614,.084],[-1.154,2.299,2.873,.694,.114],
    [.332,2.294,2.874,.694,.099],[.889,2.288,2.597,.638,.091]],white)
  for(const s of sides) {
    k.box(-.547,2.61,s*.807,1.504,.293,.059,navy,.037)
    for(let j=0;j<8;j++)k.box(-1.172+.148*j,2.61,.843*s,.052,.222,.021,sky)
    const p=[-1.458,2.604,s*.478], end=[-2.149,2.683,s*.51]
    k.cyl(p,end,.23,IRON,10,.214)
    k.cyl(end,add(end,[-.041,.003,0]),.19,BLACK,10)
    k.box(-.874,2.878,s*.421,.683,.022,.366,navy)
    for(let i=0;i<5;i++)k.box(-1.141+i*.128,2.899,s*.421,.044,.026,.331,IRON)
    k.box(-.492,2.43,.841*s,1.667,.067,.019,scarlet)
  }
  k.cyl([0,2.799,0],[0,2.961,0],.417,COAL,12,.344)
  k.cyl([0,2.953,0],[0,3.255,0],.101,TIN,10)
  for(const s of sides)k.cyl([0,2.957,s*.29],[.112*s,3.149,s*.184],.027,IRON,7)
}
function tail(k) {
  const boom=(x,y,r)=>[[x,y-r*.966,-r*.45],[x,y-.41*r,-r],[x,y+.521*r,-r],
    [x,y+r,-r*.459],[x,y+r,r*.459],[x,y+.521*r,r],[x,y-.41*r,r],[x,y-.966*r,r*.45]]
  k.loft([boom(-6.035,2.34,.138),boom(-5.51,2.293,.19),
    boom(-2.516,1.905,.388),boom(-1.924,1.699,.532)],navy)
  k.slab([[-6.307,1.462],[-5.879,1.52],[-5.289,2.265],[-5.999,3.611],
    [-6.512,3.617],[-6.144,2.293]],-.088,.088,white)
  k.slab([[-6.411,3.268],[-5.82,3.268],[-6.002,3.631],[-6.513,3.631]],-.091,.091,scarlet)
  k.box(-6.289,3.656,0,.151,.079,.098,[0xff3934,'red'],.02)
  k.box(-4.998,2.287,0,.478,.1,2.166,white,.027)
  for(const s of sides){
    k.box(-5,2.299,s*1.046,.483,.252,.081,scarlet,.026)
    k.beam([-2.45,1.941,s*.403],[-5.513,2.325,s*.199],.091,.029,white)
    k.beam([-2.45,1.841,s*.405],[-5.513,2.239,s*.198],.05,.03,scarlet)
  }
  k.cyl([-5.962,2.455,-.153],[-5.962,2.455,.271],.097,IRON,9)
}
function rotor(tailRotor) {
  const g=new T.Group(),k=new Shop(true)
  const radius=tailRotor?1.011:4.503, count=tailRotor?2:4
  for(let i=0;i<count;i++){
    const a=tau*i/count
    const at=(r,t)=> {
      const u=Math.cos(a)*r-Math.sin(a)*t,v=Math.sin(a)*r+Math.cos(a)*t
      return tailRotor?[u,v,0]:[u,0,v]
    }
    const blade=(a,b,w,color)=>k.beam(at(radius*a,0),at(radius*b,0),w,tailRotor?.032:.042,color,tailRotor?Z:Y)
    blade(0,.19,tailRotor?.073:.124,IRON)
    blade(.153,.878,tailRotor?.136:.219,COAL)
    blade(.878,.938,tailRotor?.136:.219,tailRotor?white:YELLOW)
    blade(.938,1,tailRotor?.136:.219,tailRotor?scarlet:COAL)
    if(!tailRotor)k.bolt(at(.323,0),Y,.073,TIN,.058)
  }
  if(tailRotor)k.cyl([0,0,-.083],[0,0,.081],.111,navy,8)
  else k.cyl([0,-.055,0],[0,.119,0],.247,navy,10,.171)
  k.bake(g)
  g.name=tailRotor?'尾桨':'主旋翼'
  if(tailRotor)g.position.set(-5.962,2.455,.253)
  else g.position.set(0,3.253,0)
  // Short translucent arcs soften the blade sampling at mobile frame rates.
  const blur=new T.BufferGeometry(),pts=[],cols=[]
  for(let i=0;i<count;i++) {
    const reach=tailRotor?.87:.487, a=tau*i/count
    for(let j=0;j<7;j++){
      for(const [side,r] of [[0,.191],[0,1],[1,1],[0,.191],[1,1],[1,.191]]) {
        const alpha=(j+side)/7,theta=a+reach*alpha
        const x=radius*r*Math.cos(theta),y=radius*r*Math.sin(theta)
        pts.push(x,tailRotor?y:0,tailRotor?0:y)
        cols.push(.031,.038,.044,.18*(1-alpha))
      }
    }
  }
  blur.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  blur.setAttribute('color',new T.Float32BufferAttribute(cols,4))
  g.add(new T.Mesh(blur,new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,
    side:T.DoubleSide,forceSinglePass:true})))
  return g
}

export function makeHeli(){
  const root=new T.Group(),body=new T.Group(),k=new Shop(true)
  root.name='南湾空巡'
  nose(k);skids(k);engines(k);tail(k)
  k.bake(body)
  const main=rotor(false),tailRotor=rotor(true)
  const blue=body.getObjectByName('blue'),red=body.getObjectByName('red')
  const metal=body.getObjectByName('paint')
  body.add(main,tailRotor)
  root.add(body)
  root.userData.update=({time=0,roll=0,pitch=0,damage=0}={})=>{
    body.rotation.set(roll,0,pitch,'ZXY')
    main.rotation.y=time*29.36%tau
    tailRotor.rotation.z=-time*91.51%tau
    const flash=Math.cos(time*18)
    red.material.color.setScalar(flash>0?2.4:.431)
    blue.material.color.setScalar(flash<0?2.4:.431)
    metal.material.color.setScalar(1-clamp(damage)*.55)
  }
  return root
}
