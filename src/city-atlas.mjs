import {T,Model,canvas,tex,words,age,PI,tau} from './kit.mjs';
import {randomStream} from './drive.mjs';

const brush='"STKaiti","KaiTi","Microsoft YaHei",sans-serif';
const print='"SimHei","Microsoft YaHei",sans-serif';
const serif='"STLiti","LiSu","SimSun",serif';
const iron='#3e4746',ivory='#e8d8b6';
const choose=(r,list)=>list[Math.floor(r()*list.length)];
const heroSigns=new Set(['南華冰室','廣發照相館','陳記燒臘','南記茶樓','福安藥房','順記涼茶','星海戲院','今日放映　潮汐　雙劍記']);

// Rectangles in each shelf have a common height. Gutters are baked into
// the artwork, then cropped by the UVs to avoid seams in the mip chain.
export class CityAtlas {
  constructor(size=2048){
    this.size=size;
    this.ctx=canvas(size,size);
    this.ctx.fillStyle='#efe4cf';this.ctx.fillRect(0,0,size,size);
    this.shelves=new Map();this.used=0;this.tiles=new Map();
    this.mat=new T.MeshLambertMaterial({map:tex(this.ctx.canvas),vertexColors:true});
    this.mat.name='南湾店面与屋顶';
    // Ease the last row of shops into the harbour haze. The same material
    // is shared by all 25 near and distant building meshes.
    this.mat.onBeforeCompile=shader=>{
      // The opaque facade atlas keeps lamp coverage in its spare alpha
      // channel. At night only signs, shop interiors and selected panes glow.
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        #ifdef USE_FOG
          float lampMask = (1.0 - diffuseColor.a) * (1.0 - smoothstep(.38, .77, fogColor.r));
          totalEmissiveRadiance += lampMask * (diffuseColor.rgb * vec3(1.04,.92,.66) + vec3(.18,.074,.016));
        #endif
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
        #ifdef USE_FOG
          float haze = smoothstep(fogNear+3.0, fogFar+18.0, vFogDepth);
          vec3 horizon = mix(fogColor, vec3(.780,.794,.775), haze*smoothstep(.40,.78,fogColor.r));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, horizon, haze);
        #endif
      `);
    };
    this.add('white',128,128,g=>{g.fillStyle='#fff';g.fillRect(0,0,128,128)});
  }
  add(key,w,h,draw){
    const {size}=this;
    if(this.tiles.has(key))return key;
    let row=this.shelves.get(h);
    if(!row||row.x+w>size){
      if(this.used+h>size)throw new Error('City atlas full at '+key);
      row={x:0,y:this.used};this.shelves.set(h,row);this.used+=h;
    }
    const g=this.ctx;
    g.save();g.translate(row.x,row.y);
    g.beginPath();g.rect(0,0,w,h);g.clip();
    draw(g,w,h);g.restore();
    if(key.includes('/')||key.startsWith('store')||key.startsWith('film')){
      g.save();g.globalCompositeOperation='destination-out';
      g.fillStyle=key.includes('/')?'rgba(0,0,0,.63)':'rgba(0,0,0,.34)';
      g.fillRect(row.x,row.y,w,h);g.restore();
    }
    this.tiles.set(key,[(row.x+2)/size,1-(row.y+h-2)/size,(w-4)/size,(h-4)/size]);
    row.x+=w;
    return key;
  }
  sign(label,bg,fg,sub='',style=0){
    const vertical=style===-1;
    const scale=!vertical&&heroSigns.has(label)?2:1;
    return this.add([label,bg,fg,sub,style].join('/'),vertical?64:256*scale,vertical?256:64*scale,(g,w,h)=>{
      if(scale>1){g.scale(scale,scale);w/=scale;h/=scale}
      const font=style===1||vertical?brush:style===2?serif:print;
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      if(style!==3){
        g.strokeStyle=fg;g.lineWidth=1.7;g.strokeRect(5,5,w-10,h-10);
        if(style===1){
          g.lineWidth=1;g.strokeRect(8,8,w-16,h-16);
          for(const x of [9,w-9])for(const y of [9,h-9]){g.fillStyle=fg;g.fillRect(x-2,y-2,4,4)}
        }
      }else{
        g.fillStyle=fg;g.fillRect(0,5,w,2);g.fillRect(0,h-7,w,2);
      }
      if(vertical){
        const n=label.length,step=Math.min(64,230/n);
        for(let j=0;j<n;j++)words(g,label[j],32,127+(j-(n-1)*.5)*step,45,step*.84,fg,font,900,.09,3);
      }else{
        const textWidth=Math.min(w-37,51*label.length);
        const y=sub?24:31, textHeight=sub?29:39;
        words(g,label,129,y+1,textWidth,textHeight,'#230f14a8',font,900,.18,4);
        words(g,label,128,y,textWidth,textHeight,fg,font,900,.18,3.4);
        if(sub)words(g,sub,128,49,Math.min(sub.length*14,193),10.5,fg,print,800,.26,1.5);
      }
      age(g,w,h,.65);
    });
  }
  patterns(){
    const r=randomStream(797);
    // Roller shutters and painted, salt-streaked corrugated iron.
    this.add('shutter',256,128,(g,w,h)=>{
      for(let i=0;i<128;i+=5){
        g.fillStyle='#aaa9a6';g.fillRect(0,i,w,5);
        g.fillStyle='#e5e5e1';g.fillRect(0,i,w,1);
        g.fillStyle='#686863';g.fillRect(0,i+4,w,1);
      }
      for(let i of [7,116,130,244]){g.fillStyle='#616466';g.fillRect(i,0,2,h)}
      g.fillStyle='#393b3d';g.fillRect(0,116,w,12);
      g.fillStyle='#b8b7af';g.fillRect(108,91,38,5);
      g.fillStyle='#51514c';g.fillRect(108,96,38,3);
      age(g,w,h);
    });
    this.add('tin',256,128,(g,w,h)=>{
      for(let i=0;i<256;i+=10){
        g.fillStyle='#cbcdcf';g.fillRect(i,0,10,h);
        g.fillStyle='#ecebea';g.fillRect(i+2,0,2,h);
        g.fillStyle='#919398';g.fillRect(i+6,0,2,h);
      }
      for(let i=0;i<128;i+=28){
        g.fillStyle='#53473d56';g.fillRect(0,i,w,1);
        for(let j=6;j<w;j+=30)g.fillRect(j,i-1,2,3);
      }
      age(g,w,h,1.3);
    });
    this.add('tiles',256,256,(g,w,h)=>{
      g.fillStyle='#a69f90';g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=26)for(let x=0;x<w;x+=26){
        g.fillStyle=choose(r,['#d2ccc2','#c9c4b8','#c6c0b5','#d3cdc0']);g.fillRect(x,y,25,25);
        g.fillStyle='#e9e4df';g.fillRect(x,y,r()*17,1);
      }
      for(let k=0;k<100;k++){
        const x=r()*w;
        g.fillStyle='#3c38311b';g.fillRect(x,0,8*r(),r()**2*h);
      }
      age(g,w,h);
    });
    // A fan grille is visible even from the low opening camera.
    this.add('air',128,64,(g,w,h)=>{
      g.fillStyle='#e5dcc1';g.fillRect(0,0,w,h);
      g.fillStyle='#3e4644';g.beginPath();g.arc(39,31,25,0,tau);g.fill();
      g.strokeStyle='#cbc7ae';g.lineWidth=1.3;
      for(let a=7;a<=25;a+=4){g.beginPath();g.arc(39,31,a,0,tau);g.stroke()}
      for(let j=0;j<12;j++){
        g.beginPath();g.moveTo(39,31);g.lineTo(39+24*Math.cos(j*PI/6),31+24*Math.sin(j*PI/6));g.stroke();
      }
      g.fillStyle='#978f7e';g.fillRect(78,5,2,53);g.fillRect(91,12,28,8);
      g.fillStyle='#9d4731';g.fillRect(92,13,20,6);
      for(let j=0;j<7;j++){g.fillStyle='#8a877b';g.fillRect(89,28+j*3,28,1.5)}
      age(g,w,h);
    });
    for(let type=0;type<6;type++)this.add('window'+type,128,128,(g,w,h)=>{
      const glass=g.createLinearGradient(0,0,0,h);
      glass.addColorStop(0,'#17252c');glass.addColorStop(.58,'#354754');glass.addColorStop(1,'#49646d');
      g.fillStyle=glass;g.fillRect(0,0,w,h);
      const curtain=['#ccaf7f','#978b72','#7f968e','#e2c798','#bc8060','#735c4c'][type];
      if(type%3!==2)for(let j=0;j<2;j++){
        g.fillStyle=curtain;g.fillRect(6+j*58,4,56,(r()*.5+.15)*h);
        for(let k=0;k<8;k++){g.fillStyle='#00000025';g.fillRect(8+j*58+k*7,4,2,h)}
      }
      g.fillStyle='#bed6d626';g.beginPath();g.moveTo(0,82);g.lineTo(128,37);g.lineTo(128,64);g.lineTo(0,109);g.fill();
      if(type===0||type===3||type===4){
        g.save();g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.64)';
        g.fillRect(type===4?66:9,7,type===4?53:110,113);g.restore();
      }
      g.strokeStyle='#5d605a';g.lineWidth=10;g.strokeRect(2,2,w-4,h-4);
      g.strokeStyle='#cebe9d';g.lineWidth=5;g.strokeRect(7,7,w-14,h-14);
      g.fillStyle='#c9bda2';g.fillRect(61,6,5,h-10);g.fillRect(6,40,w-12,5);
      if(type%2===1){
        g.fillStyle=iron;
        for(let j=0;j<10;j++)g.fillRect(9+j*12,53,2.7,71);
        for(let y of [52,89,109])g.fillRect(5,y,w-10,4);
      }
      age(g,w,h,.6);
    });
    for(let type=0;type<5;type++)this.add('store'+type,256,128,(g,w,h)=>{
      g.fillStyle=['#31291f','#273942','#47382b','#1f3839','#312522'][type];g.fillRect(0,0,w,h);
      // Trays and coloured bottles, darkened behind a reflected sky.
      if(type!==1)for(let side of [4,172]){
        for(let k=0;k<4;k++){
          for(let x=side+2;x<side+75;x+=7+r()*5){
            const height=5+r()*11;
            g.fillStyle=choose(r,['#b37c31','#9d4632','#4d7069','#cdb784','#cac19a','#835544']);
            g.fillRect(x,49+k*20-height,7,height);
            if(type===2)g.fillRect(x+2,45+k*20-height,3,7);
            g.fillStyle='#eedbbe74';g.fillRect(x,45+k*20,7,2);
          }
          g.fillStyle='#846345';g.fillRect(side,49+k*20,79,3);
        }
      }
      for(let x of [7,87,167]){g.fillStyle='#f5da99';g.fillRect(x+8,17,55,2)}
      g.fillStyle='#b6dbe729';
      g.beginPath();g.moveTo(0,80);g.lineTo(w,29);g.lineTo(w,53);g.lineTo(0,104);g.fill();
      g.fillStyle='#b8b19a';
      for(let x of [4,43,83,126,168,208,249])g.fillRect(x,3,3,h);
      g.fillRect(0,0,w,7);g.fillRect(0,26,w,4);g.fillRect(0,116,w,5);
      g.fillStyle='#e9ce8d';g.fillRect(0,77,w,1.7);g.fillRect(132,65,2,20);g.fillRect(121,65,2,20);
      if(type!==1){
        g.fillStyle=type%2?'#d4a34d':'#b0452d';g.fillRect(15,34,20,37);
        const s=['招工','冷氣','有售','冰飲','特價'][type];
        for(let k=0;k<2;k++)words(g,s[k],25,43+k*17,14,14,'#fcf2c8',print);
      }
      age(g,w,h);
    });
    for(const c of ['#247765','#b94730','#c98a34','#36718c'])this.add('blind'+c,256,64,(g,w,h)=>{
      g.fillStyle=c;g.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=48){
        g.fillStyle=ivory;g.fillRect(i+7,0,17,h);
        g.fillStyle='#1d1a2040';g.fillRect(i+21,0,3,h);g.fillRect(i+5,0,2,h);
      }
      g.fillStyle='#f7e8bf99';g.fillRect(0,h-6,w,1.5);age(g,w,h);
    });
    this.add('notices',64,128,(g,w,h)=>{
      g.fillStyle='#aca08a';g.fillRect(0,0,w,h);
      ['招租','急聘','散工'].forEach((name,i)=>{
        g.save();g.translate(31,21+i*41);g.rotate((r()-.5)*.3);
        g.fillStyle=['#e6c47e','#ebdbba','#d3a23f'][i];g.fillRect(-26,-16,52,35);
        words(g,name,0,-4,39,18,i===1?'#9c3425':'#2c2927',print,900,.13,2);
        for(let k=0;k<3;k++){g.fillStyle='#302927a0';g.fillRect(-16,7+k*3,24+r()*12,1)}
        g.restore();
      });
      age(g,w,h);
    });
    // Painted shop-window displays along the first stretch of the arcade.
    this.add('photo',256,128,(g,w,h)=>{
      g.fillStyle='#18313d';g.fillRect(0,0,w,h);
      for(let y of [8,66])for(let x=8;x<w-14;x+=47){
        g.fillStyle='#e5d7b6';g.fillRect(x,y,42,55);
        g.fillStyle=choose(r,['#988b79','#9f6650','#779094','#484949']);
        g.fillRect(x+3,y+3,36,46);
        g.fillStyle='#423531';g.beginPath();g.arc(x+20,y+20,10,0,tau);g.fill();
        g.fillStyle='#d9b48b';g.beginPath();g.ellipse(x+21,y+23,7,9,0,0,tau);g.fill();
        g.fillStyle=choose(r,['#493029','#d6c5ab','#455967','#962f28']);
        g.beginPath();g.arc(x+21,y+49,16,PI,tau);g.fill();
      }
      age(g,w,h);
    });
    this.add('roast',256,128,(g,w,h)=>{
      g.fillStyle='#33211d';g.fillRect(0,0,w,h);
      g.fillStyle='#b9976d';g.fillRect(0,15,w,4);
      for(let j=0;j<7;j++){
        const x=24+j*35,y=62+r()*15;
        g.strokeStyle='#af9974';g.lineWidth=2;g.beginPath();g.moveTo(x,17);g.lineTo(x,51);g.stroke();
        g.strokeStyle='#a3411e';g.lineWidth=7;
        g.beginPath();g.moveTo(x-7,y-16);g.lineTo(x,y-34);g.lineTo(x+6,y-37);g.stroke();
        g.fillStyle=choose(r,['#b44a1e','#883819','#b55a24']);
        g.beginPath();g.ellipse(x,y,13,23,-.18,0,tau);g.fill();
        g.fillStyle='#da8742';g.beginPath();g.ellipse(x+4,y-6,4,12,-.1,0,tau);g.fill();
        for(let s of [-1,1])g.fillRect(x+s*6-2,y+16,5,15);
      }
      g.fillStyle='#ab8868';g.fillRect(0,108,w,8);age(g,w,h);
    });
    this.add('soda',192,256,(g,w,h)=>{
      g.fillStyle='#aa3623';g.fillRect(0,0,w,h);
      g.fillStyle='#e9c562';g.beginPath();g.arc(84,135,69,0,tau);g.fill();
      g.strokeStyle='#f4d9ab';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);
      g.save();g.translate(87,137);g.rotate(.39);
      g.fillStyle='#185443';g.fillRect(-9,-80,18,55);
      g.beginPath();g.roundRect(-21,-41,42,113,9);g.fill();
      g.fillStyle='#e9d5a8';g.fillRect(-12,-79,24,6);g.fillRect(-21,-14,42,47);
      g.fillStyle='#e1c685';g.fillRect(-13,-35,4,19);
      words(g,'南',0,-4,27,19,'#a83221',brush,900,.1,4);
      words(g,'灣',0,18,27,19,'#a83221',brush,900,.1,4);
      g.restore();
      words(g,'南灣汽水',w/2,31,143,32,'#f6e1b7',brush,900,.13,4);
      words(g,'冰 鎮 更 好 飲',w/2,226,144,17,'#f6e1b7',print);
      age(g,w,h,2.7);
    });
    // Screen-printed artwork for the double bill at the Star Cinema.
    for(let i=0;i<2;i++)this.add('film'+i,192,256,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,w/2,h);
      grad.addColorStop(0,i?'#211e35':'#144357');grad.addColorStop(.65,i?'#b44729':'#da7d3c');grad.addColorStop(1,'#39212c');
      g.fillStyle=grad;g.fillRect(0,0,w,h);
      g.fillStyle=i?'#e59c3e':'#ffe6a2';g.beginPath();g.arc(i?120:72,112,55,0,tau);g.fill();
      for(let j=0;j<9;j++){g.fillStyle='#ffd99744';g.fillRect(r()*132,80+r()*80,81,3)}
      g.fillStyle='#1d2430';
      for(let x=0;x<193;x+=12)g.fillRect(x,143-r()*37,12,76);
      g.fillRect(0,159,w,97);
      if(i){
        g.save();g.translate(56,85);g.rotate(-.34);g.fillRect(-7,-6,14,152);g.fillRect(-23,25,52,10);g.restore();
        g.beginPath();g.arc(94,110,18,0,tau);g.fill();
        g.beginPath();g.moveTo(80,124);g.lineTo(109,124);g.lineTo(152,180);g.lineTo(43,180);g.fill();
      }else{
        g.fillRect(70,54,4,127);
        g.beginPath();g.moveTo(78,52);g.lineTo(114,126);g.lineTo(78,132);g.fill();
        g.beginPath();g.moveTo(66,76);g.lineTo(28,131);g.lineTo(66,131);g.fill();
      }
      words(g,i?'雙 劍 記':'潮 汐',w*.5,189,w*.82,39,i?'#f3b747':'#ffeac7',brush,900,.06,4);
      words(g,i?'武 俠 巨 片':'南 灣 製 片 廠',96,224,112,10,'#e0bd8e',print);
      g.strokeStyle='#e6cf9f';g.lineWidth=3;g.strokeRect(7,7,w-14,h-14);
      age(g,w,h,1.9);
    });
    return this;
  }
}

// Remove the smallest fittings in the distant mesh. Its index buffer refers
// to the same vertex buffers as the original so a detail switch stays cheap.
export class SceneryModel extends Model {
  distant=[];
  draw(g,p,rot,scale,...rest){
    const {x,y,z}=scale;
    super.draw(g,p,rot,scale,...rest);
    if(Math.max(x*y,y*z,x*z)>.75||Math.max(x,y,z)>9)this.retain(g.attributes.position.count);
  }
  face(points,c,both){
    super.face(points,c,both);
    this.retain(3*(points.length-2)*(both?2:1));
  }
  retain(count){
    const end=this.surfaces.values().next().value.pos.length/3;
    for(let j=end-count;j<end;j++)this.distant.push(j);
  }
  pack(cast=true,receive=true,range=68,limit=162){
    const group=super.pack(false,receive),mesh=group.children[0];
    mesh.castShadow=cast;
    const distantGeometry=new T.BufferGeometry();
    for(const [key,a] of Object.entries(mesh.geometry.attributes))distantGeometry.setAttribute(key,a);
    distantGeometry.setIndex(this.distant);
    const lod=new T.LOD();
    lod.addLevel(group,0);
    lod.addLevel(new T.Mesh(distantGeometry,mesh.material),range,.074);
    lod.addLevel(new T.Group(),limit,.02);
    return lod;
  }
}

// The white swatch lets untextured geometry share a draw with the decals.
// Model writes UVs only for mapped faces, so pad the gaps before each stamp.
export class StreetModel extends SceneryModel {
  constructor(sheet){super();this.sheet=sheet}
  get(){return super.get(this.sheet.mat)}
  pad(){
    const b=this.get();
    const end=b.pos.length/3*2;
    const white=64/this.sheet.size;
    while(b.uv.length<end)b.uv.push(white,1-white);
    return b.uv;
  }
  // Loose street props are instanced at short range and need no LOD.
  prop(){
    this.pad();
    return Model.prototype.pack.call(this).children[0];
  }
  stamp(key,x,y,z,w,h,rot=0,c=0xffffff){
    const [a,b,u,v]=this.sheet.tiles.get(key);
    const uv=this.pad(),start=uv.length;
    this.decal(x,y,z,w,h,this.sheet.mat,rot,c);
    for(let j=start;j<uv.length;j+=2){uv[j]=a+uv[j]*u;uv[j+1]=b+uv[j+1]*v}
  }
  pack(cast=true){
    this.pad();
    return super.pack(cast,true);
  }
}
