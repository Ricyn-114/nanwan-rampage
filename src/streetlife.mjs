import {T,Model,v,shadow,sign,tex,canvas,tint,words} from './kit.mjs';
import {PI,tau,clamp,mix,randomStream,spot} from './drive.mjs';
import {objects,jumps,pads,rampSize} from './objects.mjs';
import {StreetModel} from './city-atlas.mjs';
import {handcartSheet} from './city-lettering.mjs';
const c={black:'#262825',iron:'#3a4748',metal:'#b5b8ad',white:'#fff3d6',paper:'#dbcfad',wood:'#9f6635',board:'#cb9252',gold:'#f9b526',red:'#d63924',teal:'#137d76'};
function prototype(type,index){
 const painted=['cart','melon','stand','ice','board','box'].includes(type);
 const m=painted?new StreetModel(handcartSheet()):new Model(),rand=randomStream(9721+index*8),sides=[1,-1];
 const b=(...a)=>m.box(...a),p=(...a)=>m.pipe(...a),cy=(...a)=>m.cylinder(...a),ro=(...a)=>m.rock(...a);
 const trim=['#d85130','#20867c','#ed9822','#2873a1'][index%4];
 if(type==='stand'||type==='cart'||type==='melon'){
    const cart=type==='cart',melon=type==='melon';
    const enamel=cart?'#166557':melon?'#395b36':trim;
    b(0,.64,0,2.52,.55,1.24,cart?'#236657':'#815035',0,.4);
    b(0,.95,0,2.76,.146,1.38,cart?c.metal:c.board,0,.34);
    b(0,.361,0,2.44,.13,1.201,c.iron);
    for(let s of sides){
      for(let t of sides){
        if(!melon)cy(1.15*s,1.7,.538*t,.042,1.69,c.iron,5);
        cy(1.01*s,.266,.615*t,.27,.124,c.black,9,[PI/2,0,0]);
        cy(1.01*s,.266,.687*t,.145,.035,c.metal,7,[PI/2,0,0]);
      }
      b(0,.668,.626*s,2.43,.378,.033,enamel);
      m.at(0,.668,.655*s,s===1?0:PI,()=>m.stamp(cart?'cart1':melon?'cart2':'cart0',0,0,0,1.67,.376));
      // A horizontal tow bar, corner straps and exposed timber ends.
      for(let t of sides)m.stamp('white',t*1.16,.688,s*.66,.075,.51,s>0?0:PI,c.metal);
      m.at(1.27*s,.679,0,s*PI/2,()=>{
        for(let t of sides)b(0,.09*t,0,1.18,.157,.047,cart?enamel:c.board);
        m.stamp(cart?'cart1':melon?'cart2':'cart0',0,0,.036,1.09,.296);
      });
      p([1.24,.83,s*.445],[1.59,.9,s*.445],.034,c.iron,5);
    }
    b(1.59,.9,0,.068,.068,.95,c.iron);
    if(cart){
      // Open stainless-steel boiler, stacked bamboo steamers and sauces.
      b(-.648,1.178,.077,.944,.303,.78,'#839390',0,.45);
      cy(-.65,1.544,.064,.368,.456,'#cb8238',9);
      for(let j=0;j<3;j++)cy(-.65,1.44+j*.152,.064,.379,.044,'#f0c37c',9);
      cy(-.65,1.79,.064,.349,.062,'#a66b33',10,0,.81);
      b(-.65,1.842,.064,.185,.072,.065,'#5e3926');
      for(let j=0;j<3;j++){
        const x=-.96+j*.223;
        cy(x,1.213,-.449,.089,.369,[c.red,c.gold,'#6e3418'][j],6,0,.86);
        cy(x,1.459,-.449,.057,.132,c.white,6,0,.28);
      }
      cy(.393,1.062,.01,.436,.09,c.black,12);
      cy(.393,1.124,.01,.397,.073,'#9c552e',11);
      for(let j=-1;j<=1;j++){
        const x=.39+j*.17;
        p([x,1.15,.53],[x,1.25,-.21],.019,c.board,4);
        for(let k=0;k<3;k++)ro(x,1.209,.14-k*.142,.086,.089,.086,j%2?'#f9cd74':'#eb9934',j,1);
      }
      b(0,2.124,.539,2.4,.371,.062,'#be3823');
      m.stamp('cart1',0,2.124,.582,1.78,.371);
      for(let j=0;j<6;j++)b(-.97+j*.393,1.91,.546,.346,.12,.06,'#af341f');
      for(let s of sides){
        cy(s*1.23,1.95,.71,.17,.422,'#dc3825',9);
        cy(s*1.23,1.89,.71,.173,.052,c.gold,9);
        for(let t of sides)cy(s*1.23,1.95+.25*t,.71,.17,.088,t>0?'#f45626':'#a92317',8,0,t>0?.64:1.48);
        cy(s*1.23,1.593,.71,.04,.166,c.gold,5);
      }
    }else{
     for(let j=0;j<3;j++){
       const x=(j-1)*.84;
       b(x,1.047,0,.81,.142,1.25,'#714532');
       for(let s of sides)b(x+s*.403,1.124,0,.048,.19,1.28,'#cf9455');
       for(let k=0;k<8;k++){
        const i=x+(k%2?-.176:.176),z=Math.floor(k/2)*.286-.44;
        const col=melon||!j?['#568129','#3f6a2b'][k%2]:j===1?'#ff9c1f':'#c22f26';
        const y=1.212+rand()*.067;
        ro(i,y,z,.19,.181,.171,k%3===1?tint(col,1.32):col,k*.41,1);
        if(melon&&k%3!==1)ro(i,y+.026,z,.19,.175,.051,'#84a944',k*.79,1);
       }
     }
     for(let s of sides)b(0,1.121,s*.62,2.64,.16,.044,c.board);
     // Cut slice and price flags face the driver on the opening stretch.
     if(melon)m.at(-.85,1.337,.15,-1.88,()=>{
       for(let [r,z,c] of [[.31,0,'#214b27'],[.289,.017,'#f2df9a'],[.261,.031,'#f03729']]){
         const pts=[];
         for(let j=0;j<=8;j++)pts.push([r*Math.cos(-PI*j/8),.235+r*Math.sin(-PI*j/8),z]);
         m.face(pts.reverse(),c);
       }
       for(let i=-1;i<=1;i++)b(i*.132,.117,.043,.024,.043,.015,c.iron);
     });
     m.at(melon?.59:-.86,1.514,-.295,melon?-1.6:-.72,()=>{
       b(0,-.115,-.021,.038,.435,.041,c.board);
       b(0,.083,0,.406,.388,.037,c.paper);
       m.stamp(melon?'rate0':'rate1',0,.083,.023,.407,.384);
     });
    }
    if(!melon){
      for(let j=0;j<9;j++){
        const x=(j-4)*.33,col=j%2?c.white:trim;
        for(let s of sides){
          m.face([[x-.165,2.701,0],[x+.165,2.701,0],[x+.165,2.38,s*.967],[x-.165,2.38,s*.967]],col,true);
          m.face([[x-.165,2.38,s*.967],[x-.165,2.23,s*.967],[x-.104,2.164,s*.967],[x+.104,2.164,s*.967],[x+.165,2.23,s*.967],[x+.165,2.38,s*.967]],col,true);
        }
      }
      for(let s of sides){
        m.face([[s*1.481,2.698,0],[s*1.481,2.331,-.964],[s*1.481,2.331,.964]],trim,true);
        b(s*1.476,2.289,0,.054,.145,1.92,trim);
        m.stamp(cart?'cart1':'cart0',s*1.514,2.343,0,1.319,.283,s*PI/2);
      }
    }
 }
 if(type==='cone'){
   b(0,.045,0,.6,.094,.59,c.black);cy(0,.416,0,.24,.693,'#f96519',8,0,.23);
   cy(0,.478,0,.147,.144,c.white,8,0,.77);
 }
 if(type==='box'){
   b(0,.667,0,1.27,1.32,1.28,c.wood,0,.3);
   for(let s of sides){
     for(let t of sides){b(.586*s,.67,.59*t,.142,1.35,.154,c.board)}
     for(let y of [.087,1.23]){
       b(0,y,.648*s,1.29,.148,.052,c.board);b(.658*s,y,0,.055,.148,1.29,c.board)
     }
     b(0,.67,.64*s,1.486,.11,.058,c.board,[0,0,.73]);
     b(.647*s,.67,0,.057,.122,1.484,c.board,[.73,0,0]);
   }
   for(let s of sides){
     m.stamp('delivery',.18,.78,.681*s,.52,.317,s>0?0:PI);
     m.stamp('delivery',.683*s,.821,-.14,.59,.313,s*PI/2);
     for(let j=-1;j<=1;j++){
       m.stamp('white',.31*j,.66,.646*s,.014,1.03,s>0?0:PI,'#694128');
       m.stamp('white',.641*s,.66,.31*j,.014,1.03,s*PI/2,'#694128');
     }
   }
   for(let j=-2;j<=2;j++)b(0,1.345,j*.243,1.3,.045,.222,c.board);
 }
 if(type==='pole'){
   cy(0,.39,0,.224,.76,c.iron,8,0,.84);cy(0,3,0,.131,5.42,'#545f59',7,0,.6);
   for(let j=0;j<7;j++)cy(0,.735+j*.224,0,.139,.226,j%2?c.gold:c.black,8);
   p([0,5.51,0],[0,6.26,.747],.084,c.iron);p([0,6.26,.747],[0,6.26,1.69],.074,c.iron);
   b(0,6.234,1.906,.425,.217,.92,c.iron);m.glow(0,6.122,1.906,.364,.081,.841,c.white);
   b(.412,3.21,0,.8,.38,.093,'#285a48');b(.413,3.2,.05,.64,.1,.018,c.paper);
 }
 if(type==='bollard'||type==='hydrant'){
   const fire=type==='hydrant';
   cy(0,.08,0,.279,.167,c.iron,8);
   cy(0,.512,0,.19,.972,fire?c.red:c.iron,8);
   cy(0,.778,0,.2,.18,fire?'#af281b':c.gold,8);
   if(fire){
    cy(0,.933,0,.248,.134,c.red,9);
    ro(0,1.01,0,.216,.18,.215,c.red,0,2);
    p([-.374,.6,0],[.374,.6,0],.13,c.red);
    for(let s of sides)cy(s*.358,.6,0,.151,.094,'#94402e',7,[0,0,PI/2]);
   }
 }
 if(type==='tree'||type==='pot'){
   const tree=type==='tree',h=tree?3.1:.62;
   if(tree)b(0,.125,0,1.57,.245,1.45,'#806c53');
   else cy(0,.326,0,.362,.643,'#a24826',9,0,1.37);
   if(tree){
     b(0,.256,0,1.31,.039,1.17,'#594734');
     p([0,.19,0],[.172,h,0],.264,'#715137',7,.58);
     for(let i=0;i<6;i++){
       const a=i*2.39,dx=Math.cos(a)*1.21,dz=Math.sin(a)*1.13,y=h+.39+rand()*.57;
       p([dx*.449,.27,dz*.44],[.01,.803,0],.066,'#614732',4,1.93);
       p([.1,1.74,0],[dx,y,dz],.135,'#79583b',5,.44);
       // Irregular stepped clusters keep gaps of sky between the limbs.
       ro(dx,y,dz,1.25,.689,1.18,['#415f34','#486b3c','#628845'][i%3],a,1);
       ro(dx*.66,y+.525,dz*.66,1.03,.681,.964,i%2?'#89a348':'#769746',a,1);
       ro(dx*1.49,y+.221,dz*1.49,.674,.434,.614,i%2?'#708c43':'#688744',a,1);
       ro(dx*.86,y+.907,dz*.86,.68,.39,.625,i%2?'#adbb5d':'#98ac54',a,1);
       if(i%2===0)p([dx*.9,y-.17,dz*.9],[dx*.899,y-1.096,dz*.884],.036,'#615038',4,.42);
     }
     ro(.09,h+1.285,.05,1.123,.619,1.22,'#8eab51',0,1);
   }else for(let j=0;j<9;j++)m.at(0,h,0,j*2.39,()=>ro(.3,.321,0,.618,.168,.184,j%2?'#497139':'#7f9946',[0,0,.56+rand()*.54],1));
 }
 if(type==='barrel'){
   cy(0,.594,0,.475,1.18,'#cf3021',12);
   cy(0,.581,0,.482,.41,'#fff3cf',12);
   for(let y of [.05,.37,.79,1.165])cy(0,y,0,.489,.064,c.iron,12);
   cy(.21,1.223,0,.107,.084,c.iron,8);
   for(let i=0;i<4;i++)m.at(0,.57,0,i*PI/2,()=>b(0,0,.481,.258,.255,.02,c.red,[0,0,.785]));
 }
 if(type==='bottle'){
   for(let j=0;j<3;j++){
    let y=.177+j*.354;
    b(0,y,0,.79,.34,.714,j%2?'#145a52':trim);
    b(0,y,.361,.32,.088,.018,c.iron);
   }
   for(let i=0;i<3;i++)for(let j=0;j<3;j++)cy((i-1)*.24,1.16,(j-1)*.224,.076,.25,'#296645',6,0,.46);
 }
 if(type==='bench'){
    for(let i=-2;i<3;i++)b(0,.52,i*.156,2.03,.072,.138,c.board);
    for(let s of sides){b(.76*s,.256,0,.135,.5,.56,c.iron);b(.76*s,.76,-.36,.116,.61,.08,c.iron)}
    for(let y of [.794,1])b(0,y,-.36,2.04,.173,.086,c.board);
 }
 if(type==='ice'){
   b(0,1,0,1.24,2,.99,trim);b(0,.23,.51,1.22,.406,.134,c.iron);
   for(let s of sides)m.stamp('cart3',s*.629,1.13,0,1.55,.446,[0,s*PI/2,-PI/2]);
   b(-.165,1.19,.506,.795,1.407,.05,c.iron);
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
     b(-.453+.19*i,.719+j*.317,.547,.127,.217,.06,[c.red,c.white,c.gold,'#6cb2b4'][(i+j)%4])
   }
   b(.394,1.26,.529,.192,.229,.071,c.black);b(0,1.942,.523,1.15,.099,.052,c.white);
 }
 if(type==='board'){
   for(let s of sides)b(0,.759,s*.211,.903,1.51,.086,c.wood,[s*-.27,0,0]);
   m.at(0,.844,.246,[-.27,0,0],()=>m.stamp('daily',0,0,.041,.762,1.213));
 }
 if(type==='barrier'||type==='fence'){
   for(let s of sides){b(.87*s,.623,0,.113,1.24,.153,c.iron);b(.87*s,.092,0,.377,.18,.886,c.iron)}
   b(0,.79,0,2.334,.55,.204,c.white);
   for(let j=-2;j<=2;j++)b(j*.435,.79,0,.24,.612,.219,type==='barrier'?c.red:'#242928',[0,0,-.47]);
   for(let s of sides)cy(s*.87,1.271,0,.139,.222,'#ec7328',9);
 }
 return painted?m.prop():m.pack().children[0];
}

function makeRamp(m,o){
 m.at(o.x,.035,o.z,-o.a,()=>{
   const {half:edge,width:w,rise:y}=rampSize;
   const a=[-edge,0,-w],b=[edge,0,-w],c=[edge,y,-w];
   const d=[-edge,0,w],e=[edge,0,w],f=[edge,y,w];
   m.face([a,b,c],'#354540',true);m.face([d,f,e],'#354540',true);
   m.face([b,e,f,c],'#46342d',true);m.face([a,d,f,c],'#454a4b',true);
   for(let q=-2.52;q<=2.66;q+=.68)m.box(edge+.02,.684,q,.042,1.177,.337,'#f6ab25',[.22,0,0]);
   m.at(0,y/2+.01,0,[0,0,Math.atan2(y,edge*2)],()=>{
     for(let s of [1,-1]){
       m.box(0,.089,s*2.53,7.02,.144,.368,'#d34b2a');
       for(let i=-3;i<=3;i++)m.box(i,.163,s*2.53,.49,.03,.36,'#fff0bd');
       for(let i=-1;i<=1;i++){
         m.box(i*1.82-.38,.039,s*.97,.38,.051,2.34,'#1e2626',s*-.519);
         m.glow(i*1.82-.27,.088,s*.97,.41,.05,2.34,'#ffcf2c',s*-.519);
       }
     }
   });
 })
}
function makePad(m,o){
 const stamp=sign('快 修','#0a7653','#fbffe0','+   SERVICE   +',{ratio:2.8,outline:true});
 m.at(o.x,.019,o.z,0,()=>{
   m.box(0,0,0,6,.02,6,'#317356');
   for(let s of [1,-1]){
     m.box(s*2.98,.026,0,.139,.026,6.07,c.white);m.box(0,.028,s*2.98,6,.024,.138,c.white);
     for(let i=-2;i<=2;i++){
       m.glow(i,.03,s*2.43,.51,.02,.681,'#a2fc82',.25)
     }
   }
   m.decal(0,.066,0,5.76,2.86,stamp,[-PI/2,0,0]);
 })
}
const transform=new T.Matrix4(),rot=new T.Quaternion(),turn=new T.Euler(),pos=v(),sz=v(),WHITE=v(1,1,1);
const slant=Math.PI*.5;
function inst(scene,geo,mat,n,shadows=true){
 const mesh=new T.InstancedMesh(geo,mat,n);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.frustumCulled=false;
 mesh.castShadow=mesh.receiveShadow=shadows;scene.add(mesh);return mesh;
}
function place(mesh,x,y,z,rx,ry,rz,scale=WHITE){
 rot.setFromEuler(turn.set(rx,ry,rz,'YXZ'));
 transform.compose(pos.set(x,y,z),rot,scale);
 mesh.setMatrixAt(mesh.count++,transform);
}
function draw(mesh){mesh.instanceMatrix.needsUpdate=true;mesh.visible=mesh.count>0}
export class Streets{
 constructor(scene,map){
   let staticModel=new Model();
   const hinged=new Model();
   makeRamp(hinged,{x:0,z:0,a:0});
   const plate=hinged.pack();
   this.ramps=(map?.jumps||jumps).map(j=>{
     const mesh=plate.clone();mesh.position.set(j.x,0,j.z);mesh.rotation.y=-j.a;
     scene.add(mesh);return mesh;
   });
   (map?.pads||pads).forEach(p=>makePad(staticModel,p));
   scene.add(staticModel.pack());
   this.kinds=new Map();this.lookup=[];this.fall=new Map();
   const names=objects(map).map((p,i)=>p.type+':'+(['stand','cart','ice','bottle'].includes(p.type)?i%3:0));
   for(let name of new Set(names)){
     const [type,id]=name.split(':'),mesh=prototype(type,+id);
     const count=names.filter(n=>n===name).length;
     this.kinds.set(name,inst(scene,mesh.geometry,mesh.material,count));
   }
   this.lookup=names.map(a=>this.kinds.get(a));
   const s=shadow(1,1,.63);
   this.shade=inst(scene,s.geometry,s.material,names.length,false);this.shade.renderOrder=1;
   this.signals=(map?.pads||pads).map(o=>{
     let mesh=new T.Mesh(new T.RingGeometry(3.59,3.82,52),new T.MeshBasicMaterial({color:0x86ffa9,transparent:true,opacity:.61,depthWrite:false}));
     mesh.rotation.x=-PI/2;mesh.position.set(o.x,.089,o.z);scene.add(mesh);return mesh;
   })
 }
 reset(){this.fall.clear()}
 on(e){
   if(e.kind==='break'&&['pole','tree','barrier','cone','board','bench','fence','ice','bollard'].includes(e.type)){
     this.fall.set(e.index,{...e,ang:Math.atan2(e.vz,e.vx),s:Math.min(14,Math.hypot(e.vx,e.vz)*.48)})
   }
 }
 draw(g,focus,span,cam){
   const cut=cam&&g.mission.state==='sail'&&g.stage>1;
   const subject=g.stage===3?g.mission.target:g.car;
   const eye=cam?.position,dxView=cut?subject.x-eye.x:0,dzView=cut?subject.z-eye.z:0;
   const view2=dxView*dxView+dzView*dzView||1;
   for(const r of g.ramps){
     const m=this.ramps[r.id];
     const t=r.foldedAt===null?0:clamp((g.t-r.foldedAt)/(r.crushed?.115:.39));
     m.visible=t<1;
     if(!m.visible)continue;
     m.scale.y=r.crushed?(1-t)**3:1-t*t;
     m.position.y=-.06*t;
   }
   for(const mesh of this.kinds.values())mesh.count=0;
   const shade=this.shade;shade.count=0;
   for(let o of g.props){
     const dx=o.x-focus.x,dz=o.z-focus.z;
     if(dx*dx+dz*dz>span*span)continue;
     if(cut){
       const x=o.x-eye.x,z=o.z-eye.z,q=(x*dxView+z*dzView)/view2;
       if(q>0&&q<1.12&&Math.abs(x*dzView-z*dxView)<Math.sqrt(view2)*(o.type==='tree'?6.2:3.5)&&
          (o.h>1.4||o.type==='tree'||o.type==='pole'))continue;
     }
     const mesh=this.lookup[o.id];
     if(!o.broken){
       place(mesh,o.x,.01,o.z,0,-o.a,0);
       const w=o.r*3.45+.91;
       place(shade,o.x,.013,o.z,-slant,-o.a,0,sz.set(w,w*.86,1))
     }else if(this.fall.has(o.id)){
       const e=this.fall.get(o.id),t=g.t-e.t,k=clamp((5-t)*1.4);
       if(k<=0)continue;
       const tree=o.type==='tree'||o.type==='pole',dur=tree?.63:.43;
       const u=clamp(t/dur),d=(1-(1-u)**2)*e.s*(tree?.22:.43);
       const h=tree?0:Math.max(0,u*(1-u)*3.3);
       const a=e.ang,x=o.x+Math.cos(a)*d,z=o.z+Math.sin(a)*d;
       place(mesh,x,h+u*.17,z,0,-a,-(u*(2-u)*1.53+.14*Math.sin(u*7)),sz.setScalar(k));
     }
   }
   draw(shade);for(const m of this.kinds.values())draw(m);
   this.signals.forEach((mesh,i)=>{mesh.visible=!g.mission.stations[i].spent;mesh.scale.setScalar(.97+.058*Math.sin(g.t*4));mesh.material.opacity=.6+.29*Math.cos(g.t*4)})
 }
}
