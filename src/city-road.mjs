import {T, canvas, tex, PI, tau, words} from './kit.mjs';
import {randomStream} from './drive.mjs';
import {solids, districts} from './layout.mjs';

// One continuous chart is also the contact plane for tyres and skid decals.
// Keep kerbs in the chart so a wheel never floats above or sinks into them.
export function layRoad(scene){
  const scale=13, width=216, depth=186;
  const chart=document.createElement('canvas');
  chart.width=width*scale;chart.height=depth*scale;
  const g=chart.getContext('2d',{alpha:false,willReadFrequently:true}),r=randomStream(9832);
  const pick=a=>a[Math.floor(r()*a.length)];
  const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(x,z,w,d)};
  function stroke(x,z,w,d,c,thickness){
    g.strokeStyle=c;g.lineWidth=thickness;g.strokeRect(x,z,w,d);
  }
  function line(x,z,u,v,c,t){
    g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=t;g.stroke();
  }
  function blob(x,z,w,d,c,a=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,z,w,d,a,0,tau);g.fill();
  }
  function at(x,z,a,fn){
    g.save();g.translate(x,z);g.rotate(a);fn();g.restore();
  }
  const paper='#faefced0', gold='#fbb53de0';
  g.scale(scale,scale);g.translate(width/2,depth/2);
  rect(-108,-93,216,186,'#62676c');
  const xs=[-96,-32,32,96], zs=[-81,-27,27,81];
  // Patches in different stages of wear. Fine grain is added after painting.
  for(let i=0;i<950;i++){
    const x=r()*218-115,z=r()*188-98;
    const w=1+r()*10,d=.8+r()*5;
    rect(x,z,w,d,pick(['#2f30401b','#ad9b7d17','#3a30321a','#e2ded407']));
    if(r()>.81)stroke(x,z,w,d,'#1c222832',.058);
  }
  for(let i=0;i<540;i++){
    let x=r()*216-108,z=r()*186-93;
    const a=r()*tau;
    for(let j=0;j<9;j++){
      const u=x+.42*Math.cos(a)+r()*.7-.35,v=z+.42*Math.sin(a)+r()*.7-.35;
      line(x,z,u,v,'#241e2988',.046);
      if(j%4===1)line(x,z,x+r()*.69,z+r()*.84,'#2d273377',.039);
      x=u;z=v;
    }
  }
  function manhole(x,z){
    for(const [s,c] of [[.53,'#3a3939'],[.49,'#868179'],[.43,'#313130'],[.39,'#575756']])blob(x,z,s,s,c);
    for(let k=-3;k<=3;k++){
      const a=Math.sqrt(.14-(k*.106)**2);
      line(x-a,z+.106*k,x+a,z+.106*k,'#292727',.045);
    }
  }
  function arrow(x,z){
    g.fillStyle=paper;
    g.beginPath();
    g.moveTo(x-1.69,z-.15);g.lineTo(x+.39,z-.15);g.lineTo(x+.14,z-.62);
    g.lineTo(x+1.63,z);g.lineTo(x+.14,z+.62);g.lineTo(x+.39,z+.15);g.lineTo(x-1.69,z+.15);g.fill();
  }
  function segment(length,code){
    const end=length/2-8;
    for(let angle of [0,PI])at(0,0,angle,()=>{
      // Darken the paths polished by tyres as well as the drainage
      // channel. These are baked once, underneath the painted lines.
      const fade=g.createLinearGradient(0,.02,0,7.79);
      for(const [p,c] of [[0,'#cfbda80b'],[.14,'#151f2c23'],[.25,'#dfbf890d'],[.36,'#161c2928'],[.52,'#dacab00d'],[.63,'#0e182221'],[.73,'#dfbf890d'],[.86,'#151b2925'],[.91,'#52473c14'],[1,'#211e287e']])fade.addColorStop(p,c);
      rect(-end,.02,end*2,7.77,fade);
      for(let z of [1.1,2.75,4.95,6.7]){
        for(let i=0;i<18;i++)rect(r()*length-length*.6,z+r()*.29,4+r()*15,r()*.34,'#2827300d');
      }
      rect(-end,7.73,end*2,.19,'#3c3b3e');
      rect(-end,7.02,end*2,.09,gold);
      rect(-end,7.26,end*2,.12,gold);
      for(let x=-end+4;x<end-1;x+=8.36){
        rect(x-.11,7.12,1.16,.57,'#878179');
        rect(x,7.18,.93,.51,'#45464a');
        for(let k=0;k<7;k++)rect(x+.05+.128*k,7.22,.073,.43,'#17181c');
      }
      for(let x=-end+3.9;x<end-4.41;x+=4.06)rect(x,3.87,2.17,.12,paper);
      rect(-end+3.7,.09,2*end-7.4,.119,gold);
      arrow(end-7.32,1.99);
      if(code%2)arrow(end-7.32,5.71);
      else at(end-7.68,5.71,PI/2,()=>{
        words(g,'慢',0,-1.08,1.72,1.76,paper,'SimHei,sans-serif',900,.12,4);
        words(g,'駛',0,1.08,1.72,1.76,paper,'SimHei,sans-serif',900,.12,4);
      });
      // Give-way line is only on the approach side.
      rect(end-3.68,.04,.33,7.44,paper);
      for(let z=-7.1;z<7.4;z+=.99)rect(end-2.72,z,2.37,.51,paper);
    });
    manhole((r()-.5)*end,4.41);manhole((r()-.5)*end,-3.43);
  }
  for(const z of zs)for(const x of [-64,0,64])at(x,z,0,()=>segment(64,x/64+z/27));
  for(const x of xs)for(const z of [-54,0,54])at(x,z,PI/2,()=>segment(54,x/32+z/54));
  for(const x of [-32,32])for(const z of [-27,27])at(x,z,0,()=>{
    g.save();g.beginPath();g.rect(-7.49,-7.49,14.98,14.98);g.clip();
    for(let n=-15;n<=15;n+=3.75){
      line(n-7.5,-7.5,n+7.5,7.5,gold,.119);
      line(n-7.5,7.5,n+7.5,-7.5,gold,.119);
    }
    g.restore();stroke(-7.49,-7.49,14.98,14.98,gold,.164);
    // Thin, broken arcs of rubber at the turns, below the dynamic skids.
    for(let turn of [0,PI])at(0,0,turn,()=>{
      for(let offset of [0,1.73]){
        const radius=10.86+offset;
        for(const [c,w] of [['#201a2416',.39],['#1c1e2463',.175]]){
          g.strokeStyle=c;g.lineWidth=w;g.beginPath();
          g.arc(-10,10,radius,-1.74,-.28);g.stroke();
        }
      }
    });
  });
  for(const a of [0,PI]){
    at(0,0,a,()=>{
      rect(-108,89,216,4,'#a99c88');
      rect(-108,88.38,216,.14,gold);
      rect(-108,88.62,216,.11,gold);
      rect(104,-89,4,178,'#a89c88');
      rect(103.39,-89,.14,178,gold);
      rect(103.66,-89,.11,178,gold);
      for(let j=-106;j<107;j+=1.5){
        rect(j,89,.055,3.31,'#655d4f');
        rect(j,91.69,.74,.53,'#e4af40');rect(j+.74,91.69,.76,.53,'#423f39');
      }
      for(let j=-89;j<89;j+=1.5){
        rect(104,j,3.14,.055,'#655d4f');
        rect(106.69,j,.53,.74,'#e4af40');rect(106.69,j+.74,.53,.76,'#423f39');
      }
    });
  }
  function paving(index){
    const dock=index===0||index===8,work=index===2;
    const step=dock||work?3.06:index===4?1.28:.78;
    const base=work?'#a5805d':dock?'#8d8376':'#998e79';
    // Rounded corners, joints and recessed gutter.
    g.save();g.beginPath();g.roundRect(-24.25,-19.25,48.5,38.5,1.09);g.fillStyle=base;g.fill();g.clip();
    const colors=work?['#ae8666','#b59370','#bc9676']:dock?['#b4a695','#ab9c8f','#a4998b']:
      index===4?['#bca48b','#b3957b','#b5a590']:['#c7bca3','#bfb5a2','#cec1ac','#c5b7a3'];
    for(let z=-19.25;z<19.25;z+=step)for(let x=-24.25;x<24.25;x+=step){
      rect(x,z,step-.042,step-.043,pick(colors));
      if(r()<.32)rect(x,z,step*r(),.043,'#f7e7bf88');
    }
    for(let angle of [0,PI/2,PI,PI*1.5])at(0,0,angle,()=>{
      const half=angle%PI===0?24.25:19.25,edge=43.5-half;
      for(let j=-half;j<half;j+=1.04){
        const color=work||dock?(Math.floor(j)%2?'#d3a536':'#574b40'):(index===4&&j<17&&j>5?'#b34936':pick(['#d9cab2','#ded1b6','#e4d7bc']));
        rect(j,edge-.41,1.015,.41,color);
      }
      rect(-half,edge-.51,2*half,.064,'#706a5d');
    });
    if(dock){
      stroke(-20,-4.77,40,9.54,'#f2d395',.15);
      for(let sign of [0,PI])at(0,0,sign,()=>{
        for(let j=0;j<3;j++){
          line(13+j*2,-1.42,14.17+j*2,0,'#efd37f',.47);
          line(14.17+j*2,0,13+j*2,1.42,'#efd37f',.47);
        }
        for(let j=-17;j<17;j+=2.06)rect(j,5.23,1.22,.29,'#3e3c37');
      });
      words(g,index===0?'西平三倉':'東堤貨場',index===0?6.35:0,0,10.3,2.75,'#f7e2b2b0','SimHei,sans-serif',900,.1,5);
    }else if(work){
      for(let i=0;i<340;i++)blob(r()*48-24,r()*38-19,.2+r()*1.5,.2+r()*.6,pick(['#513c2b25','#ebc69c38']),r()*tau);
      for(let a of [0,PI/2])at(0,0,a,()=>{
        for(let j=-23;j<24;j+=.37)for(let z of [-1.38,1.38]){
          line(j,z-.42,j+.125,z,'#3d352d45',.198);
          line(j+.125,z,j,z+.42,'#3d352d45',.198);
        }
      });
    }else if(index===5){
      for(let j=-20;j<4;j+=3.23)stroke(j,10,3.23,6,paper,.132);
      arrow(-9,5);arrow(-15,5);
      for(let j=0;j<24;j++)blob(-20+r()*24,1+r()*13,.18+r()*.8,.12+r()*.42,'#211c2252',r()*PI);
    }else if(index===4){
      for(let i=-19;i<20;i+=3.85)for(let s of [-1,1])stroke(i,s*5.46-1.6,3.66,3.2,'#e7d9b488',.094);
      for(let j=-21;j<=21;j+=7)manhole(j,1.67);
    }
    g.restore();
    // Dropped kerbs line up with the actual gaps in the collision model.
    // Keep the long lanes readable when the alley itself is behind a roof.
    const entry=(a,centre,w)=>{
      const edge=a%PI===0?19.25:24.25;
      at(0,0,a,()=>{
        const x=centre-w*.5;
        rect(x,edge-.54,w,1.45,work?'#a98b70':dock?'#9e9588':'#a69c8e');
        rect(x,edge+.91,w,.104,'#493e3899');
        for(let i=0;i<=w;i+=1.16)rect(x+i,edge-.51,.048,1.38,'#40393666');
        for(let s of [-1,1]){
          const u=centre+s*1.118;
          rect(u-.26,edge-2.18,.52,3.37,'#42382e1b');
          rect(centre+s*(w*.5-.11),edge-.53,.14,1.47,paper);
        }
      });
    };
    for(const s of [-1,1]){
      if(dock||work||index===4)entry(s*PI/2,0,index===4?12:9.7);
      if(index===6)entry(s*PI/2,s*3,5.92);
      if([1,2,4,7].includes(index))entry(s>0?0:PI,s*(index===1?10.5:index===7?5:0),index===4?5.92:7.85);
    }
    if(index===5){entry(0,-8,13);entry(PI/2,5.7,9.8)}
  }
  districts.forEach(({x,z},i)=>at(x,z,0,()=>paving(i)));
  // Freight patches, discarded handbills and grit collect where the
  // kerb meets the market street. Leave the centre lane free of clutter.
  const weather=randomStream(4419);
  for(const z of [-27,27])for(const x of [-64,0,64])at(x,z,0,()=>{
    for(let a of [0,PI])at(0,0,a,()=>{
      for(let j=0;j<12;j++){
        const u=weather()*44-22,v=7.64-weather()*.94;
        blob(u,v,.44+weather()*1.47,.094+weather()*.32,'#191c2029');
        for(let k=0;k<6;k++){
          const dx=u+weather()*2-1;
          blob(dx,v-weather()*.7,.042+weather()*.074,.043,k%3?'#664a2fa6':'#dd993fb1',weather()*PI);
        }
        if(j%4===0)at(u,v-.74,.21+weather()*1.4,()=>{
          rect(0,0,.323,.428,'#352e2c65');rect(.02,.02,.281,.376,'#dfcc9bda');
          rect(.039,.046,.235,.113,'#952b1fbb');rect(.044,.213,.168,.058,'#53423b99');
        });
      }
      for(let j=0;j<110;j++){
        const u=weather()*44-22,v=weather()*7.7;
        rect(u,v,.035+weather()*.31,.051+weather()*.078,'#322f3577');
      }
      for(let j=-19;j<20;j+=4.08){
        rect(j-.084,.06,.176,.155,'#272b3399');
        rect(j-.061,.071,.104,.098,'#ffe7aa');
      }
    });
  });
  // Repainted loading zone, just outside the ice house.
  at(-63,20.47,0,()=>{
    rect(-7,-.44,13.6,.146,'#f5c154c4');
    rect(-7,-.19,13.6,.089,'#f5c154c4');
    for(let j=0;j<7;j++)rect(-6.87+2*j,-1.14,1.15,.241,'#ac3f28cd');
  });
  // A utility repair in the outside lane gives the start some scale.
  at(-61.9,32.19,-.07,()=>{
    rect(-2.51,-.956,5.02,1.912,'#312c3370');
    rect(-2.47,-.918,4.94,1.836,'#444b55da');
    for(let i=0;i<37;i++)rect(weather()*4.54-2.38,weather()*1.76-.9,.28+weather()*.48,.03+weather()*.11,'#d6ccaa12');
    manhole(-.28,.024);
  });
  // The footprint remains visible beneath a cut-away building.
  for(const {x,z,w,d} of solids){
    for(let j=7;j>=1;j--){
      const k=j*.18; rect(x-w*.5-k,z-d*.5-k,w+2*k,d+2*k,'#221c2413');
    }
    rect(x-w*.5,z-d*.5,w,d,'#756957');
    stroke(x-w*.5+.19,z-d*.5+.19,w-.38,d-.38,'#a49884',.17);
  }
  for(let i=0;i<6400;i++){
    const x=r()*216-108,z=r()*186-93;
    blob(x,z,.16+r()*.56,.08+r()*.28,pick(['#15111f11','#f2dbad11','#1b171a0e']),tau*r());
    if(i%3===1)rect(x+.4,z,.13,.21,'#e6d6b229');
  }
  // Crumbled paint and aggregate at different scales. Repeating a small
  // tile avoids a synchronous GPU readback of the entire district map.
  const grain=canvas(256,256),tile=grain.createImageData(256,256);
  for(let i=0;i<tile.data.length;i+=4){
    const a=r();
    tile.data[i]=tile.data[i+1]=tile.data[i+2]=a<.5?27:200;
    tile.data[i+3]=a<.038?58:Math.abs(a-.5)*38;
  }
  grain.putImageData(tile,0,0);
  g.setTransform(1,0,0,1,0,0);
  rect(0,0,chart.width,chart.height,g.createPattern(grain.canvas,'repeat'));
  const detail=new Uint8Array(256*256);
  for(let i=0;i<detail.length;i++)detail[i]=255*r();
  const aoMap=new T.DataTexture(detail,256,256,T.RedFormat);
  aoMap.wrapS=aoMap.wrapT=T.RepeatWrapping;
  aoMap.repeat.set(width/6.8,depth/6.8);
  aoMap.magFilter=T.LinearFilter;aoMap.minFilter=T.LinearMipmapLinearFilter;
  aoMap.generateMipmaps=true;aoMap.needsUpdate=true;
  const surface=new T.MeshLambertMaterial({map:tex(g.canvas),aoMap,aoMapIntensity:.57});
  surface.color.multiplyScalar(1.12);
  const ground=new T.Mesh(new T.PlaneGeometry(width,depth),surface);
  ground.name='南湾街道';ground.rotation.x=-PI/2;ground.receiveShadow=true;
  scene.add(ground);
}
