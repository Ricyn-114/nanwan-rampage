import {T,Model,canvas,tex,PI,tau,tint,v} from './kit.mjs';
import {randomStream} from './drive.mjs';
import {SceneryModel} from './city-atlas.mjs';

const dark='#333b3b',blue='#245065',green='#205e5d',red='#ae4225';
const yellow='#df9b38',cream='#e4d5af',steel='#687370',ochre='#cf9043';
const pick=(r,items)=>items[Math.floor(r()*items.length)];

// Local +z points out to sea. Tyres, bollards and ropes sit behind the rail.
function quay(m,length){
  const n=Math.round(length/2.53),step=length/n;
  m.box(0,-.84,.37,length,1.672,1.29,'#756b5d');
  m.box(0,.046,.007,length,.117,.387,'#b1a895');
  m.box(0,.475,0,length,.078,.086,steel);
  m.box(0,.861,0,length,.098,.103,cream);
  for(let i=0;i<n;i++){
    const x=-length/2+i*step;
    m.box(x,.51,0,.089,.952,.116,dark);
    if(i%3===0){
      m.box(x,.65,0,.119,.18,.148,red);
      m.box(x,.086,.524,.895,.162,.79,'#685f52');
      m.cylinder(x,.321,.528,.207,.46,dark,7);
      m.cylinder(x,.591,.528,.266,.127,steel,7);
      m.cylinder(x,.362,.528,.213,.166,yellow,7);
      m.cylinder(x,-.489,1.181,.443,.346,'#262e37',9,[PI/2,0,0]);
    }
  }
}

// The rounded stern and raked bow are a closed, tapered deck and a band
// of hull planks; most of the cabin sits below eye level from the road.
function hull(m,w,d,h,color){
  const points=[[-.5,-.31],[-.429,-.5],[.32,-.5],[.52,-.24],[.59,0],[.52,.24],[.32,.5],[-.429,.5],[-.5,.31]];
  const at=(i,y,k=1)=>[points[i][0]*w*k,y,points[i][1]*d*k];
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length;
    m.face([at(i,-.39,.85),at(i,h),at(j,h),at(j,-.39,.85)],color,true);
    m.face([at(i,h),at(i,h+.125,1.014),at(j,h+.125,1.014),at(j,h)],cream,true);
  }
  m.face(points.map((_,i)=>at(i,h+.125)).reverse(),'#ad8157',true);
  for(let i=-2;i<=2;i++)m.box(i*w*.148,h+.133,0,.069,.015,d*.86,'#816545');
  // A hand-painted reflection just below each hull.
  m.face(points.map((_,i)=>at(i,.024,1.123)).reverse(),'#265e65');
  m.face(points.map((_,i)=>at(i,.031,1.038)).reverse(),'#224b55');
}
function launch(m,color){
  hull(m,8.76,3.29,.639,color);
  m.box(-1.41,1.561,0,3.01,1.6,2.49,cream);
  m.box(-1.41,1.913,0,3.035,.638,2.529,'#2c4850');
  m.box(-1.41,2.417,0,3.31,.218,2.81,color);
  for(let k of [-1,1])for(let x of [-2.823,-1.41,-.049])m.box(x,1.891,k*1.273,.11,.714,.092,cream);
  m.box(-.412,3.15,0,.09,1.319,.099,steel);
  m.box(-.412,3.48,0,.11,.071,1.04,cream);
  for(let k of [-1,1])m.wire([-.41,3.764,0],[3.07,.781,k],.195,.024,dark,6);
  m.box(-3.48,1.09,0,1.096,.598,1.377,red);
  m.box(1.143,1.046,-.57,1.081,.53,1.084,'#8e572d');
  m.cylinder(2.14,1.082,.62,.281,.595,yellow,8);
}
function freighter(m,r){
  hull(m,37,8.5,2.23,blue);
  m.box(-13,3.716,0,6.049,2.805,7.03,cream);
  m.box(-13,5.822,0,5.201,1.781,7.38,cream);
  m.box(-13,6.208,0,5.287,.81,7.46,'#294551');
  m.box(-13,6.817,0,5.521,.278,7.81,green);
  m.box(-14.75,7.864,.24,1.61,2.3,2.305,red);
  m.box(-14.75,8.989,.24,1.63,.63,2.35,dark);
  m.cylinder(-11.42,8.7,-1.29,.124,3.83,dark,5);
  for(let a of [-1,1])m.pipe([-11.41,10.28,-1.29],[-13,6.88,a*3.1],.053,steel,4);
  for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
    const n=r()>.5?2:1;
    for(let k=0;k<n;k++){
      const c=pick(r,[red,'#345969','#3a7164','#926348','#cb8d36']);
      m.box(-6.37+5.606*i,3.667+2.54*k,j*2.52,5.455,2.482,2.41,c,0,.37);
      if(j===-1)for(let g=-2;g<=2;g++)m.box(-6.37+5.606*i+g,3.667+2.54*k,-3.737,.15,2.39,.068,tint(c,.77));
    }
  }
  m.box(14.63,4.639,0,.199,4.71,.225,ochre);
  m.box(14.63,6.271,0,.212,.185,2.71,ochre);
}
function portCrane(m){
  const paint='#b58268',cable='#647682';
  for(let s of [-1,1]){
    m.pipe([s*4.2,0,0],[s*1.74,17.43,0],.49,paint,4);
    m.pipe([s*4.2,0,4],[s*1.74,17.43,4],.49,paint,4);
    m.pipe([s*1.74,17.43,0],[12*s,11.27,-.48],.121,cable,4);
    m.pipe([s*1.74,17.43,0],[s*1.74,17.43,4],.285,paint,4);
  }
  m.box(-3.6,10.82,1.61,34.48,.74,2.18,paint);
  m.pipe([-20.68,11.12,1],[1.74,17.43,.28],.124,cable,4);
  m.box(-11.88,9.98,1.62,2.17,1.66,2.55,cable);
  m.box(9.87,10.926,1.67,4.54,2.52,3.29,'#9d8b7c');
  m.box(-11.88,6.29,1.62,.134,6.68,.149,cable);
}
function clockTower(m){
  m.m.scale(v(.8,.76,.8));
  const brick='#a65537',stone='#f6d8a5',roof='#2e6665',ink='#273844';
  m.box(0,2,0,12.3,4,11.9,brick);
  m.box(0,11,0,7.74,17.32,7.74,brick);
  for(let y of [4.21,13.38,19.72])m.box(0,y,0,8.76,.58,8.76,stone);
  for(let s of [-1,1])for(let t of [-1,1])m.box(s*3.6,12,t*3.6,.77,15.14,.77,stone);
  for(let a of [PI,PI*.5,-PI*.5])m.at(0,0,0,a,()=>{
    for(let s of [-1,0,1])m.box(s*1.557,9.06,3.956,.776,5.776,.218,ink);
    m.cylinder(0,16.58,3.92,2.76,.38,ink,16,[PI/2,0,0]);
    m.cylinder(0,16.58,4.16,2.342,.23,'#ffebbc',16,[PI/2,0,0]);
    m.box(-.318,17.22,4.357,.325,1.84,.161,ink,[0,0,.48]);
    m.box(.798,16.716,4.367,1.94,.283,.149,ink,[0,0,.16]);
  });
  m.box(0,20.5,0,6.88,1.114,6.88,ink);
  m.cylinder(0,22.829,0,6.24,3.72,roof,4,PI*.25,.29);
  m.cylinder(0,26.2,0,.234,4.9,ink,6);
  m.rock(0,25.032,0,.704,.738,.704,ochre,0,1);
}
function skyline(m,r,length,side){
  // Layer two continuous blue ridgelines behind the opposing waterfront.
  // They have their own haze so distant silhouettes retain some colour.
  const end=length/2+115;
  for(let j=0;j<2;j++){
    const z=j?85:105;
    let last=12;
    for(let x=-end;x<end;x+=7){
      const height=(j?12:18)+Math.sin(x*.072+3*j+side)*5.16+Math.cos(x*.13+j)*2.83+r()*2.68;
      m.face([[x,-1,z],[x,last,z],[x+7,height,z],[x+7,-1,z]],j?'#71959d':'#91b1bc',true);
      last=height;
    }
  }
  // A cluster of older housing estates behind the cargo wharves. The
  // window bands, concrete spines and lift shafts share the coast draw.
  for(let j=-5;j<=5;j++){
    const x=j*17+8,z=79+Math.sin(j*2.61)*4;
    const h=13+Math.cos(j*1.16+side)*7+Math.sin(j*5.31)*4;
    const c=['#a3a6a4','#cdba96','#91a1a1'][(j+6)%3];
    m.box(x,h*.5,z,13.9,h,9.81,c);
    m.box(x,h+1.04,z,6.21,2.21,5.41,'#848f8b');
    for(let y=3;y<h-1;y+=2.83)m.face([[x-6.38,y,z-5.01],[x-6.38,y+.89,z-5.01],[x+6.38,y+.89,z-5.01],[x+6.38,y,z-5.01]],'#546d78');
    for(let s of [-1,1]){
      const u=x+s*2.98;
      m.face([[u-.54,0,z-5.28],[u-.54,h,z-5.28],[u+.54,h,z-5.28],[u+.54,0,z-5.28]],c);
    }
  }
  m.box(0,-.11,74,length+120,1.4,40,'#70898b');
  for(let x=-length/2-42;x<length/2+40;){
    const w=5+r()*8,h=3+r()**2*13,z=64+r()*10;
    const color=pick(r,['#a8afa8','#879da2','#b8b4a4','#afb7b8','#a49d92']);
    if(Math.sin(x*.069+side)>.04){
      m.box(x,h*.5,z,w,h,8,color,0,.22);
      for(let y=2;y<h-1;y+=3.01)m.box(x,y,z-4.017,w*.88,1.106,.101,'#74888e');
      m.box(x,h+.55,z,w*.55,1.12,5.79,'#98a6a5');
    }
    x+=w+1.36;
  }
  for(let i=0;i<10;i++){
    const x=(i-4.5)*length*.103;
    m.box(x,2.24,59,19,4.49,6.53,pick(r,['#aca08d','#9ea9a4','#bfb395']));
    m.box(x,4.689,59,19.58,.347,7.09,pick(r,['#637e80','#73858a','#a27b6e']));
  }
  for(let i of [-71,side===1?-34:-27,side===1?21:16,67])m.at(i+r()*4,0,52,.26,()=>{
    m.box(0,-.457,1.84,12.34,1.373,7.78,'#72888e');
    portCrane(m);
  });
  if(side===1)m.at(-8,0,54,.28,()=>clockTower(m));
}

// Keep the sea and the last few piers from disappearing into the warm
// street fog before they meet the cooler colours on the opposite shore.
function seaHaze(material){
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #ifdef USE_FOG
        float haze = smoothstep(fogNear+4.0, fogFar+12.0, vFogDepth);
        vec3 mist = mix(fogColor,vec3(.767,.783,.772),smoothstep(.40,.78,fogColor.r));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mist, .92*haze);
      #endif
    `);
  };
  return material;
}

function harbourWater(scene,r){
  const g=canvas(512,512);
  g.fillStyle='#34767b';g.fillRect(0,0,512,512);
  for(let i=0;i<3800;i++){
    const x=r()*512,z=r()*512,s=r()*22+2;
    g.fillStyle=pick(r,['#204f6177','#93bbb34d','#26696daa','#65aaa175','#b4cdb658']);
    g.beginPath();g.moveTo(x,z);g.lineTo(x+s,z-1);g.lineTo(x+s*1.27,z+1);g.lineTo(x+s*.4,z+1+r()*1.92);g.fill();
  }
  const map=tex(g.canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(13,13);
  const sea=new T.Mesh(new T.PlaneGeometry(560,560),seaHaze(new T.MeshLambertMaterial({map})));
  sea.rotation.x=-PI/2;sea.position.y=-1.171;sea.name='海面';
  scene.add(sea);
}
export function makeHarbour(scene){
  const r=randomStream(452);
  harbourWater(scene,r);
  const distant=new Model();
  const quayPaint=seaHaze(new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  for(let side=0;side<4;side++){
    const angle=side*PI/2,edge=side%2?107:92,length=side%2?184:214;
    for(let s of [-1,1]){
      const m=new SceneryModel(),offset=s*length/4;
      // West berth. Local x is world z + 46 on this section of the quay.
      // Keep the concrete apron continuous, but cut a 12 m opening in the rail.
      const berth=side===3&&s===-1;
      if(berth){
        m.at(-16.5,0,0,0,()=>quay(m,59));
        m.at(35.5,0,0,0,()=>quay(m,21));
        m.box(19,-.84,.37,12,1.672,1.29,'#756b5d');
      }else quay(m,length/2);
      for(let k of [-1,1]){
        const slip=k*length*.124+(r()-.5)*8,z=5+r()*2;
        const x=berth&&k===1?36:slip;
        m.at(x,-1.171,z,r()*.12-.06,()=>launch(m,pick(r,[red,green,blue])));
        m.wire([x-2.8,-.359,z-1.29],[x-4,.47,.54],.392,.034,dark,5);
        m.wire([x+2.8,-.359,z-1.29],[x+3,.47,.54],.354,.034,dark,5);
      }
      m.at(berth?-17:0,-1.171,24+r()*13,s*.147,()=>freighter(m,r));
      const quayGroup=m.pack(false,false,78,190);
      quayGroup.traverse(o=>{if(o.isMesh)o.material=quayPaint});
      quayGroup.rotation.y=angle;
      quayGroup.position.set(offset*Math.cos(angle)+edge*Math.sin(angle),0,-offset*Math.sin(angle)+edge*Math.cos(angle));
      quayGroup.name='岸堤 '+side;scene.add(quayGroup);
    }
    const shore=edge+(side===3?25:0);
    distant.at(shore*Math.sin(angle),0,shore*Math.cos(angle),angle,()=>skyline(distant,r,length,side));
  }
  const coast=distant.pack(false,false);
  const material=new T.MeshBasicMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      #ifdef USE_FOG
        float haze = smoothstep(36.0, 235.0, vFogDepth);
        float sun = smoothstep(.40,.78,fogColor.r);
        vec3 coast = mix(gl_FragColor.rgb, vec3(.73,.798,.814), .44*haze);
        vec3 dark = mix(gl_FragColor.rgb*vec3(.14,.23,.35),fogColor,.70*haze);
        gl_FragColor.rgb = mix(dark,coast,sun);
      #endif
    `);
    // Keep the backdrop behind the harbour even when the camera looks
    // diagonally across the island and its far plane intersects a hill.
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      gl_Position.z = min(gl_Position.z,gl_Position.w*.999999);
    `);
  };
  coast.children[0].material=material;
  coast.name='對岸';scene.add(coast);
}
