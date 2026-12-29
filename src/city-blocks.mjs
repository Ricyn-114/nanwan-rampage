import {PI,tint} from './kit.mjs';
import {StreetModel} from './city-atlas.mjs';
import {marketArt} from './city-lettering.mjs';
import {randomStream} from './drive.mjs';

const ochre='#dda343', ivory='#f1dfb7',cream='#dac8a7', iron='#374443';
const red='#ac3925', bottle='#13574e',blue='#1e4e67',wine='#8b2f27';
const shade='#483f35',cement='#978e7f',jade='#247765',cinnabar='#b94730',gold='#c98a34',sea='#36718c';
const pick=(r,list)=>list[Math.floor(r()*list.length)];
const halfPi=PI/2;

// The shop order is intentional. For example, the first camera looks past
// an old ice house and its neighbour's sign towards the end of the arcade.
// label / board / lettering / small type / canvas / font / projecting blade
const shops=[
  ['裕祥餅家',wine,ivory,'嫁女餅　雞仔餅　杏仁酥',gold,1,'餅家'],
  ['永興布莊',bottle,ivory,'綢緞　布疋',null,2],
  ['源記鐘錶','#e5d19c','#353c3b','修 理　買 賣',null,0],
  ['南華冰室',red,'#ffe09a','凍奶茶　西多士　菠蘿油',jade,1,'南華冰室'],
  ['廣發照相館',blue,ivory,'彩 色 沖 印',null,0,'照相'],
  ['陳記燒臘','#edc868','#8f251e','燒鵝　叉燒　油雞',cinnabar,2,'燒臘'],
  ['萬通電器','#e5d69f',blue,'電視　音響　錄影機',null,3],
  ['紅棉理髮',blue,ivory,'男 女 髮 式',sea,0,'理髮'],
  ['大昌米行',wine,ivory,'泰國香米　絲苗米',null,2],
  ['恒豐五金',bottle,ivory,'水管　顏料　工具',jade,0],
  ['南記茶樓',wine,'#ffd283','早 茶　點 心　小 炒',null,1,'南記茶樓'],
  ['順記涼茶',ivory,red,'廿四味　五花茶',jade,2],
  ['福安藥房','#205341',ivory,'中藥　參茸',null,1,'藥房'],
  ['愛群士多',red,ivory,'汽水　煙酒　糖果',cinnabar,3],
  ['文昌書局',bottle,ivory,'書　報　文　具',gold,2],
  ['友聯郵局','#276151',ivory,'郵 政　電 報',null,0,'郵局'],
  ['龍鳳金行',wine,'#ffcd69','金銀　珠寶',null,1],
  ['吉祥百貨','#d8bd75','#244e44','日 用 雜 貨',jade,0],
  ['海濱旅社',bottle,ivory,'冷氣套房　代訂車票',null,1,'海濱旅社'],
  ['新順洗衣','#dfcca1',blue,'乾 洗　熨 衣',sea,0],
  ['華光音像',red,ivory,'錄 音 帶　影 碟',null,3,'音像'],
  ['海珠琴行',blue,ivory,'鋼琴　結他　電子琴',null,2],
  ['明記鎖匙',ochre,'#3b3429','配匙　開鎖',null,0],
  ['三益印刷',bottle,ivory,'名 片　信 封',null,3],
  ['雙喜花店',wine,ivory,'鮮 花　花 籃',jade,1],
  ['新城眼鏡',blue,ivory,'驗 光　配 鏡',null,0],
  ['華興皮鞋','#deb76f',wine,'真皮　訂造',gold,2],
  ['正記麵包',wine,ivory,'牛 油 包　蛋 撻',cinnabar,1],
  ['和平文具','#dccb9d',bottle,'紙張　簿冊',null,0],
  ['勝利車衣',blue,ivory,'度 身 訂 造',null,3],
  ['清記粥粉',red,'#ffe7a0','腸 粉　生 滾 粥',gold,1],
  ['嘉禾旅運',bottle,ivory,'代 訂 船 票',null,0],
  ['海記糖水',ivory,wine,'綠 豆 沙　芝 麻 糊',cinnabar,2],
  ['順景地產','#cb9b3e','#303933','樓 宇 租 售',null,0],
  ['利民藥材',bottle,ivory,'南 北 乾 貨',null,1],
  ['合記電訊',blue,ivory,'傳 呼 機　電 話',sea,3],
  ['金鳳酒家',wine,ochre,'海 鮮　酒 席',null,1,'酒家'],
  ['華興戲服',red,ivory,'粵 劇 戲 服',null,2],
  ['東風書社',bottle,ivory,'古 舊 書 籍',gold,1],
  ['金海票務',blue,ivory,'客 輪　長 途 車',null,3]
];
const homes={
  // street-level shop numbers in order on +z, +x, -z, -x. No shops on party walls.
  bakery:['#d5bd98',[0,1,2],[],[20,21,22],[24,23,25,26]],
  ice:['#c5ba9f',[3,4,5],[6,7,8,9],[27,28,29],[]],
  tea:['#d4b791',[14,22,19],[36,30],[10,11,12],[]],
  sundry:['#a2b09c',[26,24],[],[13,17],[32,21]],
  post:['#cab894',[33,15,16,31],[39],[28,29,23,24],[17]],
  hotel:['#b6b9a2',[18,19],[31,33,25,39],[16,34,17],[30,35,17,14]],
  radio:['#cfb495',[35,20],[26,27,28,29],[32,38],[21,6,7,22]],
  studio:['#b49e84',[37],[23,24,25,26],[38],[29,34,28,2]]
};

export function frontage(m,w,d,side,fn){
  const angle=side*halfPi,reach=(side%2?w:d)/2;
  m.at(Math.sin(angle)*reach,0,Math.cos(angle)*reach,angle,()=>fn(side%2?d:w));
}
function board(m,x,y,z,w,h,sign){
  const [name,bg,ink,sub,,type]=sign;
  m.box(x,y,z-.124,w+.046,h+.032,.245,tint(bg,.66));
  m.stamp(m.sheet.sign(name,bg,ink,sub,type),x,y,z+.014,w,h);
}
function blade(m,x,y,name,bg,ink){
  const h=Math.max(2.6,name.length*.93);
  const label=m.sheet.sign(name,bg,ink,'',-1);
  m.at(x,y,1.31,-halfPi,()=>{
    for(let s of [-1,1])m.box(-.85,s*h*.3,0,1.24,.085,.097,iron);
    m.pipe([-1.27,h*.47,0],[-.56,h*.1,0],.039,iron,4);
    m.box(0,0,0,1.19,h,.23,iron);
    for(let s of [-1,1])m.stamp(label,0,0,s*.131,1.12,h-.08,s<0?PI:0);
    for(let s of [-1,1])m.box(0,s*(h*.5+.014),0,1.28,.093,.31,ochre);
  });
}
function studioCamera(m,x){
  // Sheet-metal camera, projecting from the studio lintel. Both directions
  // see the same red shutter button and nested rings around the glass.
  m.at(x,5.41,2.11,-1.13,()=>{
    for(let y of [-.49,.45])m.box(-1.46,y,0,1.59,.094,.15,iron);
    m.box(0,0,0,2.32,1.52,.41,'#132b38');
    m.box(0,.774,0,2.36,.175,.45,'#e7be66');
    m.box(0,-.757,0,2.36,.135,.45,'#d19334');
    m.box(.064,.897,0,.809,.423,.402,ivory);
    m.box(-.792,.92,0,.383,.212,.29,'#ef4832');
    for(let s of [-1,1]){
      m.box(.064,.962,.214*s,.487,.178,.06,iron);
      m.box(-.854,.39,.226*s,.345,.251,.079,ivory);
      m.box(.815,.012,.217*s,.337,1.351,.059,'#347586');
      for(let [z,r,c] of [[.235,.704,ochre],[.302,.626,'#18252c'],[.38,.54,ivory],[.461,.469,'#132b38'],[.531,.34,'#298595'],[.589,.243,'#152832']]){
        m.cylinder(.044,-.031,s*z,r,.102,c,14,[halfPi,0,0]);
      }
      m.cylinder(-.133,.182,s*.647,.108,.054,'#fff4cc',8,[halfPi,0,0]);
    }
  });
}
function blind(m,x,y,w,c){
  const tilt=.28;
  m.box(x,y,1.02,w,.087,1.85,c,[tilt,0,0]);
  m.stamp('blind'+c,x,y+.063,1.04,w,1.85,[tilt-halfPi,0,0]);
  m.box(x,y-.41,1.895,w,.34,.055,tint(c,.7));
  m.stamp('blind'+c,x,y-.41,1.94,w,.34,0,'#d8d2c9');
  for(let s of [-1,1])m.pipe([x+s*(w*.5-.17),y-.92,.1],[x+s*(w*.5-.17),y-.29,1.89],.031,iron,4);
}
function lantern(m,x,y,z,s=1){
  m.cylinder(x,y,z,.29*s,.44*s,'#d94921',8);
  for(let v of [-1,1])m.cylinder(x,y+v*.278*s,z,.29*s,.129*s,'#b8341d',8,0,v>0?.58:1.08);
  m.cylinder(x,y-.46*s,z,.071*s,.29*s,'#e19a38',6);
  m.cylinder(x,y+.36*s,z,.132*s,.078*s,'#75442c',6);
  for(let i of [-1,1])m.cylinder(x,y+i*.175*s,z,.296*s,.032*s,'#ffb046',8);
}
function ac(m,x,y,z=0){
  m.box(x,y-.115,z+.086,1.38,.75,.098,'#766c59');
  m.box(x,y,z+.348,1.24,.674,.59,'#d6cab0',0,.32);
  m.stamp('air',x,y,z+.66,1.24,.665);
  for(let v of [-1,1])m.box(x+v*.45,y-.36,z+.32,.078,.08,.76,iron);
}
function pillars(m,x,wall){
  m.box(x,1.6,-.05,.49,3.2,.71,wall,0,.41);
  m.box(x,.48,-.03,.534,.96,.77,'#676658');
  m.box(x,1.04,-.016,.58,.092,.812,cream);
  m.box(x,2.73,.018,.604,.206,.738,cream);
}
function door(m,x,width,id,r){
  const def=shops[id], [,bg,ink,,awning,,hang]=def;
  const w=width-.61;
  m.box(x,1.46,-.188,w+.17,2.87,.28,shade);
  if([1,8,9,22,23,29,33].includes(id)){
    m.stamp('shutter',x,1.44,-.029,w,2.68,0,pick(r,['#7b887e','#92a1a0','#af9e7c']));
    if(id!==29)m.stamp(m.sheet.sign('送貨出入',wine,ivory),x,1.75,-.012,1.97,.52);
  }else{
    m.stamp('store'+(id%5),x,1.45,-.028,w,2.81);
    m.box(x,.113,.053,w,.19,.54,cement);
    if(id===4||id===5){
      for(let sign of [-1,1]){
        const u=x+sign*w*.327;
        m.box(u,1.362,.012,w*.29,1.517,.059,shade);
        m.stamp(id===4?'photo':'roast',u,1.36,.051,w*.278,1.426);
      }
    }
    if(id===3||id===13){
      m.box(x-w*.338,1.353,.013,1.41,1.87,.081,shade);
      m.stamp('soda',x-w*.338,1.353,.066,1.34,1.814);
    }
    if(id===10||id===36||id===5){
      for(let j of [-1,0,1])lantern(m,x+j*w*.32,2.41,.416,.8);
    }
  }
  if(awning)blind(m,x,2.67,w+.22,awning);
  board(m,x,3.53,.55,width-.166,1.342,def);
  m.box(x,4.235,.239,width,.102,.682,ivory);
  if(id===4)studioCamera(m,x+w*.215);
  else if(hang)blade(m,x+w*.407,6.18,hang,bg,ink);
  if([3,4,5,10,11,12].includes(id)){
    // Shopfronts on the first stretch have a brass transom, recessed
    // glazed doors, a tiled dado and a lit strip under the canopy.
    for(let s of [-1,1]){
      const u=x+s*w*.333;
      m.box(u,.397,.075,w*.306,.381,.24,bg);
      m.box(u,.614,.109,w*.316,.072,.332,'#e2cc98');
      m.box(x+s*w*.166,1.476,.038,.084,2.694,.144,'#ad966f');
      m.box(x+s*.134,1.358,.085,.045,.477,.092,ochre);
    }
    m.box(x,2.722,.154,w,.139,.53,iron);
    m.box(x,2.641,.319,w*.74,.053,.126,'#fff0ad');
    if(id===5||id===10){
      for(let s of [-1,1]){
        const u=x+s*w*.406;
        m.box(u,3.116,.928,.067,.071,1.541,iron);
        m.box(u,2.921,1.667,.037,.417,.037,iron);
        lantern(m,u,2.35,1.671,1.05);
      }
    }
  }
  if(id%3===0)m.stamp('notices',x-width/2+.235,1.66,.334,.39,.81,[0,0,.037]);
}
function laundry(m,x,y,r){
  // Shared balcony with projecting steel hooks and a line of drying shirts.
  for(let a of [-1,1])m.box(x+1.29*a,y,.66,.055,.062,1.19,iron);
  m.box(x,y,1.22,2.73,.039,.036,iron);
  for(let j=0;j<4;j++){
    const cx=x+(j-1.5)*.61,h=.47+r()*.46,c=pick(r,['#c76544','#e9dfbb','#cfaf71','#628c87','#5c6670']);
    const angle=[r()*.19,0,0];
    m.box(cx,y-h*.5,1.246,.428,h,.032,c,angle,.22);
    if(j%2===0)m.box(cx,y-.147,1.243,.575,.198,.047,c,angle);
  }
}
function windowRow(m,x,y,w,h,r,arcade){
  const count=Math.max(1,Math.round(w/3.1)),span=w/count;
  const top=y+h*.82,bottom=y+h*.197;
  for(let j=0;j<count;j++){
    const cx=x+(j-(count-1)*.5)*span,a=span*(arcade?.73:.62);
    m.box(cx,(top+bottom)/2,.048,a+.22,top-bottom+.25,.132,'#605949');
    m.stamp('window'+Math.floor(r()*6),cx,(top+bottom)/2,.13,a,top-bottom);
    m.box(cx,bottom-.116,.187,a+.36,.119,.47,'#aa9c85');
    if(arcade){
      // An opening cut into the stucco, with a darker keystone.
      const radius=a*.461, crown=top+.06;
      for(let j=0;j<7;j++){
        const p=j*PI/7,q=(j+1)*PI/7;
        const point=(a,s)=>[cx+Math.cos(a)*radius*s,crown+.34*Math.sin(a)*s,.17];
        m.face([point(p,1),point(p,1.26),point(q,1.26),point(q,1)],j===3?'#c3a67b':ivory);
      }
      for(let s of [-1,1])m.box(cx+s*(a*.5+.113),y+h*.51,.143,.122,h*.67,.189,cream);
    }else m.box(cx,top+.129,.148,a+.39,.147,.49,cream);
  }
  if(r()>.44){
    const width=w-.66,cx=x+.02;
    m.box(cx,y+.084,.484,width,.176,1.122,'#968571');
    const colour=r()>.5?'#6b8b83':'#92998e';
    if(arcade){
      m.box(cx,y+.318,.942,width,.339,.172,iron);
      m.stamp('tin',cx,y+.32,1.05,width,.333,0,colour);
      for(let i=0;i<=18;i++){
        const a=cx+width*(i/18-.5);
        m.face([[a-.033,y+.482,.939],[a+.033,y+.482,.939],[a+.033,y+.888,.939],[a-.033,y+.888,.939]],iron,true);
      }
      m.box(cx,y+.482,.943,width,.062,.158,iron);
    }else{
      m.box(cx,y+.494,.942,width,.739,.172,iron);
      m.stamp('tin',cx,y+.487,1.05,width,.734,0,colour);
    }
    m.box(cx,y+.898,.945,width+.15,.122,.28,cream);
    if(arcade){
      const a=x-width*.344;
      m.box(a,y+1.07,.864,1.239,.277,.361,'#b16644');
      for(let j=0;j<6;j++){
        const dx=(j-2.5)*.191;
        m.rock(a+dx,y+1.32+(j%3)*.068,.941,.172,.256,.174,['#487846','#6e8e41','#597332'][j%3],j,1);
      }
    }
    if(r()<.55)laundry(m,x-.4,y+2.32,r);
  }else if(r()>.35)ac(m,x+w*.28,y+.425);
}
function house(m,b,r){
  const {kind,w,d,h}=b,[wall,...sides]=homes[kind];
  const levels=Math.max(1,Math.round((h-4.36)/3.05)),floor=(h-4.36)/levels;
  const south=kind==='ice'||kind==='bakery'||kind==='tea';
  m.box(0,2.18,0,w-.79,4.36,d-.79,shade);
  m.box(0,(h+4.26)*.5,0,w-.075,h-4.26,d-.075,wall,0,.23);
  for(let side=0;side<4;side++)frontage(m,w,d,side,width=>{
    const entries=sides[side];
    if(!entries.length){
      m.box(0,2.17,-.24,width-.09,4.36,.425,cement);
      return;
    }
    const span=width/entries.length;
    const primary=south&&(kind==='tea'?side===2:side===0);
    m.box(0,4.32,.085,width-.044,.18,.57,'#ac9a82');
    for(let i=0;i<entries.length;i++){
      const x=(i-(entries.length-1)/2)*span;
      const facade=pick(r,[wall,wall,'#d6c6a7','#c1c3b2','#dbb48d']);
      m.stamp('tiles',x,(h+4.34)*.5,-.009,span-.015,h-4.34,0,facade);
      door(m,x,span,entries[i],r);
      if(i!==0)m.box(x-span/2,h*.5+2.15,.065,.23,h-4.3,.213,facade);
      for(let j=0;j<levels;j++)windowRow(m,x,4.36+j*floor,span,floor,r,primary);
      const p=x-span/2+.423;
      m.pipe([p,4.24,.212],[p,h,.212],.071,'#797269',5);
      if(i<entries.length-1&&r()>.46)m.wire([p,5.29,.18],[p+span,5.45,.18],.63,.023,iron,6);
      if(primary){
        m.box(p,4.71,.292,.442,.601,.324,'#877e69');
        m.box(p,4.84,.46,.31,.138,.032,iron);
        for(let z of [1.28,1.54]){
          m.wire([p,6.9,z],[p+span,6.86,z],z===1.28?.41:.66,.024,iron,6);
        }
        for(let u of [p,p+span])m.box(u,6.9,.843,.074,.067,1.55,iron);
      }
    }
    for(let u=0;u<=entries.length;u++){
      const x=u===0?.24-width/2:u===entries.length?width/2-.24:u*span-width/2;
      pillars(m,x,wall);
    }
    for(let j=1;j<levels;j++)m.box(0,4.36+j*floor,.103,width,.175,.355,cream);
    m.box(0,h+.29,-.11,width-.05,.61,.25,wall);
    m.box(0,h+.615,-.094,width+.027,.122,.392,ivory);
  });
  m.box(0,h+.023,0,w+.236,.205,d+.236,cream);
  m.stamp('tiles',0,h+.146,0,w-.404,d-.404,[-halfPi,0,0],'#ab9d86');
  m.box(0,h+.78,-1.16,w*.42,1.36,4.11,cement);
  m.box(0,h+1.51,-1.16,w*.42+.24,.123,4.43,cream);
  ac(m,w*.14,h+.59,.92);
  if(w>8){
    const x=-w*.29,z=d*.19;
    m.cylinder(x,h+1.12,z,1.05,1.89,'#7e9189',10);
    for(let dy of [.3,.88,1.59,2.02])m.cylinder(x,h+dy,z,1.094,.083,'#c2c8b9',10);
    m.cylinder(x,h+2.128,z,.38,.094,iron,8);
    m.pipe([x+1,h+1.58,z],[x+1.31,h+1.58,z],.077,iron,5);
    m.pipe([x+1.31,h+.167,z],[x+1.31,h+1.58,z],.077,iron,5);
  }
  if(south||kind==='post'){
    const x=w*.263,z=d*.245;
    m.box(x,h+1.37,z,.067,2.703,.069,iron);
    m.box(x,h+2.67,z,2.12,.053,.047,iron);
    for(let i=-2;i<3;i++)m.box(x+i*.465,h+2.706,z,.054,.042,.981+i*.106,iron);
    m.wire([x,h+2.21,z],[x-3,h+.649,z-5],1.15,.029,iron,6);
  }
  if(kind==='hotel'){
    m.box(0,h+1.679,d*.5-1,13.65,2.73,.49,bottle);
    for(let s of [-1,1])m.stamp(m.sheet.sign('海 濱 旅 社',bottle,ivory,'',2),0,h+1.679,d*.5-1+s*.271,13.56,2.69,s<0?PI:0);
  }
}

const stalls={
  supper:['榕樹夜市','煲仔飯','大排檔','糖水舖',wine,cinnabar],
  fish:['新記海鮮','花甲粥','鮮蝦雲吞','魚蛋粉',blue,sea],
  noodle:['大榕樹麵家','艇仔粥','牛腩麵','雲吞麵',bottle,jade],
  fruit:['榕樹夜市','鮮果行','涼茶舖','士多',wine,gold]
};
function noodleBowl(m,w,d){
  // The corner sign sits behind the eaves, above the existing roller door.
  // Keep the bowl, its supports and the chopsticks in this block's mesh.
  m.at(-w/2+1.66,4.93,d/2-1.04,-.94,()=>{
    for(let i of [-1,1])m.box(i*.73,-.164,0,.146,1.028,.209,iron);
    m.cylinder(0,.166,0,1.09,.279,bottle,16);
    m.cylinder(0,.901,0,1.01,1.264,'#c42d1d',16,0,1.98);
    m.cylinder(0,1.296,0,1.81,.107,ochre,16,0,1.052);
    m.cylinder(0,1.553,0,2.081,.181,ivory,16);
    m.cylinder(0,1.666,0,1.93,.09,'#8c421b',16);
    for(let i=-4;i<=4;i++){
      const a=i*2.37;
      m.rock(Math.sin(a)*1.39,1.769,Math.cos(a)*1.06,.459,.309,.402,i%2?ivory:'#4c8c3d',a,1);
    }
    for(let j=0;j<6;j++){
      const x=-.59+j*.17;
      m.pipe([x,1.72,.139],[x-.088,3.014+.063*j,.139],.096,j%2?'#ec9f26':'#ffd56b',6);
    }
    for(let j of [-1,1]){
      const a=[-.924,2.887,.183*j],b=[2.48,4.09+j*.36,.239*j];
      m.pipe(a,b,.076,'#693424',7,1.71);
      m.pipe([2.074,3.947+j*.31,.235*j],b,.136,red,7);
    }
    m.box(0,.819,1.628,1.69,.834,.131,wine);
    m.stamp(m.sheet.sign('麵家',wine,'#ffe69a','',1),0,.826,1.71,1.664,.82);
  });
}
function market(m,b,r){
  const {kind,w,d}=b,[name,first,second,third,bg,c]=stalls[kind];
  const roof=pick(r,['#916450','#567676','#6d8272']);
  m.box(0,2.01,0,w-.09,4.02,d-.084,'#8d765f',0,.56);
  m.box(0,4.09,0,w+.55,.17,d+.59,shade);
  for(let s of [-1,1]){
    const a=s*.242,len=(d/2+.32)/Math.cos(a);
    m.box(0,4.61,s*(d/4+.16),w+.81,.17,len,roof,[a,0,0]);
    for(let i of [-1,1])m.stamp('tin',i*w/4,4.715,s*(d/4+.16),w/2,len,[a-halfPi,0,0],roof);
    m.box(0,4.066,s*(d/2+.29),w+.8,.135,.16,'#ad9474');
  }
  m.box(0,5.198,0,w+.84,.27,.352,cream);
  if(kind==='noodle')noodleBowl(m,w,d);
  for(let s of [-1,1]){
    // Extractor cowls and repaired seams mark the roof seen in the fly-in.
    for(let j=-2;j<=2;j++)m.box(j*w*.193,4.75,s*(d/4+.16),.086,.066,4.41,tint(roof,.75),[s*.242,0,0]);
    const x=s*4.22;
    m.cylinder(x,5.08,-1.93,.422,1.287,'#8c9993',8);
    m.cylinder(x,5.706,-1.93,.49,.23,iron,8);
    m.cylinder(x,5.919,-1.93,.655,.208,'#c1b89f',8,0,.44);
  }
  for(let side=0;side<4;side++)frontage(m,w,d,side,width=>{
    if(side%2){
      m.face([[-d*.5,4.03,0],[d*.5,4.03,0],[0,5.07,0]],roof);
      m.stamp('shutter',0,1.85,.041,width-.92,3.35,0,'#8d978e');
      const printed=marketArt(m.sheet,kind==='noodle'||kind==='fish');
      m.stamp(printed,0,1.406,.075,4.772,2.389);
      board(m,0,3.49,.38,width-.44,1.05,[name,bg,ivory,'',c,1]);
      return;
    }
    const span=width/3;
    for(let j=0;j<3;j++){
      const x=(j-1)*span,w=span-.36;
      m.stamp('store'+Math.floor(r()*5),x,1.44,.084,w,2.81,0,'#c1bdb6');
      m.box(x,.441,.211,w,.851,.483,pick(r,['#805732','#83664e','#656953']));
      m.box(x,.927,.24,w+.072,.135,.578,'#c59562');
      const label=[first,second,third][j];
      board(m,x,3.425,.316,w+.21,1.188,[label,j===1?'#e4b962':bg,j===1?wine:ivory,'',null,1]);
      if(j!==1){
        blind(m,x,2.736,w,c);
      }else{
        for(let u of [-1,0,1])lantern(m,x+u*1.72,2.476,.41,.91);
      }
      for(let i=-3;i<=3;i++){
        m.box(x+i*.694,1.16,.253,.543,.329,.385,pick(r,['#c39349','#715035','#945128','#705d48']));
        m.box(x+i*.694,1.349,.253,.565,.069,.41,cream);
      }
    }
    for(let j=0;j<=3;j++)m.box(-width/2+.16+j*(width-.32)/3,1.93,.101,.218,3.86,.382,'#773929');
    if(side===(b.z>0?0:2)){
      for(let s of [-1,1])m.box(s*2.9,4.94,-.37,.14,1.92,.14,iron);
      board(m,0,5.63,-.073,9.15,1.72,[name,bg,'#ffd17d','',null,1]);
      for(let s of [-1,1])m.box(0,5.63+s*.927,-.21,9.49,.11,.494,ochre);
      for(let j=-6;j<=6;j++){
        m.box(j*.694,6.613,-.161,.078,.192,.19,iron);
        m.rock(j*.694,6.721,-.161,.113,.108,.102,'#ffe09e',0,1);
      }
    }
    // A string of bulbs along each lintel stays attached to the building.
    m.wire([-8.62,4.339,.63],[8.62,4.339,.63],.24,.033,iron,12);
    for(let j=1;j<14;j++){
      const t=j/14,x=17.24*t-8.62,y=4.221-.96*t*(1-t);
      m.rock(x,y,.676,.108,.128,.108,j%3===0?'#f46932':'#ffe7a3',0,1);
    }
  });
}

function cinema(m,b){
  const {w,d}=b;
  const plaster='#dfc491',trim='#be794b',cinemaRed='#9f2c22';
  m.box(0,4.52,0,w-.11,9.04,d-.099,plaster,0,.32);
  m.box(0,9.11,0,w+.23,.27,d+.24,cream);
  m.box(0,9.597,0,w-2,.999,d-2,'#ab9676');
  m.box(0,10.14,0,w-1.79,.114,d-1.75,ivory);
  for(let side=0;side<4;side++)frontage(m,w,d,side,width=>{
    const front=side===0||side===2;
    m.box(0,.562,.035,width,1.135,.15,tint(plaster,.63));
    for(let j of [-1,1]){
      for(let k=0;k<4;k++)m.box(j*(width*.5-.41-k*.52),4.66,.052,.245,8.66,.338,cream);
      if(front){
        const x=j*9.53;
        m.box(x,3.71,.26,3.57,5.021,.537,'#523b31');
        m.stamp(j<0?'film0':'film1',x,3.75,.551,3.295,4.61);
        m.box(x,6.314,.336,3.78,.21,.99,cream);
      }
    }
    for(let j=0;j<3;j++)m.box(0,7.86+j*.38,.143,width+.15,.148,.33,ivory);
    if(front){
      m.box(0,6.95,.18,14.4,6.94,.52,'#bf7751');
      m.box(0,7.81,.343,11.32,6.61,.552,cinemaRed);
      m.box(0,8.08,.39,8.62,7.051,.55,trim);
      m.box(0,8.3,.445,6.22,7.512,.554,plaster);
      for(let u=-4;u<=4;u++)m.box(u*.57,10.331,.723,.209,3.313,.144,ivory);
      for(let j=-2;j<=2;j++)m.stamp('store1',j*2.773,1.74,.129,2.641,3.47);
      for(let j=-3;j<=2;j++)m.box((j+.5)*2.773,1.75,.197,.28,3.52,.46,trim);
      m.box(0,3.63,.886,15.71,.32,2.259,cinemaRed);
      m.box(0,4.294,.789,15.52,1.17,2.23,cream);
      m.box(0,4.984,.82,15.9,.21,2.44,cinemaRed);
      board(m,0,4.282,1.929,14.951,1.014,['今日放映　潮汐　雙劍記','#f5dfaf','#542821','',null,0]);
      board(m,0,7.061,1.134,13.476,3.18,['星海戲院',cinemaRed,'#ffe19b','S T A R   T H E A T R E',null,1]);
      for(let j=-13;j<=13;j++)m.box(j*.565,4.99,2.068,.144,.114,.108,'#ffe391');
      // Stepped crown with a circular clock above the marquee.
      m.cylinder(0,10.176,.89,1.184,.241,trim,16,[halfPi,0,0]);
      m.cylinder(0,10.176,1.061,1.04,.112,ivory,16,[halfPi,0,0]);
      m.box(.13,10.53,1.131,.104,.82,.09,iron,[0,0,-.31]);
      m.box(-.236,10.02,1.166,.61,.113,.097,iron,[0,0,.591]);
    }else{
      for(let j=-2;j<=2;j++){
        m.box(j*4.579,3.6,.014,3.977,5.426,.299,'#563d32');
        m.stamp(j%2?'film0':'film1',j*4.579,3.6,.179,3.74,5.237);
      }
      board(m,0,7.318,.482,9.1,1.77,['星海戲院',cinemaRed,'#ffdc99','',null,1]);
    }
  });
}

const sheds={
  fishery:['西平冷庫','冰 鮮　水 產','#3b716f','#a6b7a9'],
  customs:['西平碼頭','客 輪　售 票','#25546b','#b6b7aa'],
  pier:['東堤貨場','東 堤 第 二 倉','#2d5f63','#8eaaa8'],
  depot:['東堤轉運','貨 運　託 收','#913f2e','#bbaa96'],
  motor:['順達車行','修 理　鈑 金　噴 油','#af422c','#c4b69b'],
  workshop:['順達汽修','補 胎　換 油','#1d5168','#94adae'],
  site:['東角新邨','施 工 重 地','#236453','#bcb8a7']
};
const sideLabels={
  fishery:'西平三倉',customs:'售票處',pier:'東堤二倉',depot:'托運處',
  motor:'鈑金噴油',workshop:'維修部',site:'工務處'
};
function warehouse(m,b,r){
  const {kind,w,d,h}=b,[name,sub,bg,wall]=sheds[kind];
  const site=kind==='site',garage=kind==='motor'||kind==='workshop';
  const roll=pick(r,['#758589','#687976','#7e8d7f']);
  m.box(0,h*.5,0,w-.094,h,d-.096,wall,0,.36);
  m.box(0,h+.11,0,w+.5,.224,d+.5,bg);
  for(let side=0;side<4;side++)frontage(m,w,d,side,width=>{
    const n=Math.max(1,Math.round(width/7.07));
    const span=width/n;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*span,doorH=Math.min(h-.83,3.58);
      m.stamp('tin',x,h*.5,-.024,span-.032,h,0,wall);
      if(site||kind==='customs'){
        m.stamp('window'+(j%2*2),x,1.92,.019,span*.67,1.846);
        m.box(x,2.92,.173,span*.73,.108,.64,cream);
        if(kind==='customs')windowRow(m,x,5.15,span,2.77,r,false);
      }else{
        m.box(x,doorH*.5+.049,.006,span-.79,doorH+.158,.135,iron);
        m.stamp('shutter',x,doorH*.5,.088,span-1.049,doorH,0,roll);
        if(j===0&&garage)m.stamp(m.sheet.sign('車房重地',wine,ivory),x,2.24,.109,2.27,.55);
        for(let s of [-1,1]){
          const u=x+s*(span*.5-.51);
          m.box(u,.802,.125,.294,1.62,.341,iron);
          for(let k=0;k<3;k++)m.box(u,.26+k*.47,.126,.311,.218,.36,ochre);
        }
        m.box(x,doorH+.213,.245,span-.41,.214,.722,bg);
      }
      m.box(x-span*.5+.087,h*.5,.062,.194,h,.211,'#8f9084');
    }
    const y=site?3.47:kind==='customs'?4.15:Math.min(5.47,h-.91);
    if(width<Math.max(w,d)){
      board(m,0,y,.584,Math.min(width-.48,6.55),site?.946:1.52,[sideLabels[kind],'#dfcc9e',bg,'',null,0]);
    }else{
      board(m,0,y,.584,Math.min(width-.48,10.6),site?.946:1.69,[name,bg,ivory,site?'':sub,null,3]);
    }
  });
  // Raised ridge ventilators and weathered sheet metal.
  const long=Math.max(w,d),short=Math.min(w,d);
  m.at(0,h+.22,0,d>w?halfPi:0,()=>{
    const rise=site?.16:.89,tilt=Math.atan(rise/(short/2+.19));
    const run=Math.hypot(short/2+.19,rise);
    const n=Math.round(long/6);
    for(let side of [-1,1]){
      const z=side*(short*.25+.095);
      m.box(0,rise*.5,z,long+.39,.12,run,bg,[side*tilt,0,0]);
      for(let j=0;j<n;j++)m.stamp('tin',(j-(n-1)/2)*long/n,rise*.5+.073,z,long/n,run,[side*tilt-halfPi,0,0],tint(bg,1.76));
      m.face([[-short/2,0,0],[short/2,0,0],[0,rise,0]].map(([u,y])=>[side*(long*.5+.19),y,u]),bg,true);
    }
    m.box(0,rise+.069,0,long+.48,.147,.314,cream);
    if(!site)for(let j of [-.26,0,.26]){
      m.cylinder(j*long,rise+.481,0,.54,.742,cement,8);
      m.cylinder(j*long,rise+.92,0,.662,.21,cream,8,0,.68);
    }
  });
}

function cargo(m,b,r){
  const {w,d,h}=b;
  const rows=Math.round(d/2.54);
  for(let j=0;j<2;j++)for(let k=0;k<rows;k++){
    const depth=d/rows,y=h*(j+.5)/2,z=(k-(rows-1)*.5)*depth;
    const c=pick(r,['#994833','#446f73','#51767f','#958156','#704839','#366477']);
    m.box(0,y,z,w-.08,h*.5-.067,depth-.04,c,0,.32);
    m.stamp('tin',0,y+h*.25,z,w-.15,depth-.1,[-halfPi,0,0],tint(c,1.38));
    for(let side of [-1,1]){
      const x=side*w/2;
      m.box(x,y,z,.12,h*.5-.084,depth-.112,tint(c,.77));
      for(let u of [-.34,-.18,.18,.34])m.box(x+side*.077,y,z+u*depth,.078,h*.5-.183,.061,'#c0b9a1');
      if(k===(side>0?rows-1:0)){
        m.stamp('tin',0,y,side*d/2,w-.14,h/2-.133,side>0?0:PI,tint(c,1.43));
        m.stamp(m.sheet.sign('南灣貨運',c,ivory,'',3),side*w*.218,y,side*(d/2+.032),4.87,1.081,side>0?0:PI);
      }
    }
  }
}

function works(m,b){
  const {kind,w,d,h}=b;
  const crane=kind==='crane',frame=kind==='frame',paint='#da9d39';
  m.box(0,1.201,0,w-.091,2.416,d-.09,frame?'#316960':'#416d78');
  for(let side=0;side<4;side++)frontage(m,w,d,side,width=>{
    m.stamp('tin',0,1.19,-.023,width-.074,2.36,0,frame?'#4f8f7e':'#588a95');
    m.box(0,2.42,0,width,.17,.237,cement);
    m.box(0,.197,.021,width,.438,.168,'#36332c');
    for(let x=-width*.5+.4;x<width*.5-.11;x+=.83)m.box(x,.198,.119,.389,.506,.043,paint,[0,0,-.431]);
    board(m,0,1.517,.221,4.907,1.169,[crane?'吊裝作業':frame?'東角新邨':'注意安全',frame?wine:'#d9a635',frame?ivory:'#312e2a','',null,0]);
  });
  if(frame){
    for(let j=0;j<3;j++)m.box(0,3.32+j*3.21,0,w,.46,d,'#a69682');
    for(let x of [-7.47,-2.5,2.5,7.47])for(let z of [-4.38,0,4.38]){
      m.box(x,h*.5,z,.493,h+.4,.496,'#b5aa93');
      for(let u of [-1,1])m.box(x+u*.178,h+.69,z,.059,1.34,.059,iron);
    }
    for(let j of [-1,1])for(let k=0;k<3;k++){
      m.box(0,3.98+k*3.21,j*4.61,w-.31,.089,.091,paint);
      m.box(0,4.43+k*3.21,j*4.61,w-.31,.09,.09,paint);
    }
  }else if(crane){
    m.box(0,1.394,0,8.1,2.79,8.1,cement);
    m.at(0,2.72,0,-.38,()=>{
      for(let side=0;side<4;side++)frontage(m,2.12,2.12,side,()=>{
        m.box(-1.06,5,0,.225,10,.229,paint);
        for(let j=0;j<5;j++){
          m.box(0,j*2,0,2.2,.144,.144,paint);
          m.pipe([-1.06,j*2,0],[1.06,j*2+2,0],.105,paint,4);
        }
      });
      m.box(0,10,0,4.1,.52,3.64,paint);
      m.box(.677,11.18,.45,2.37,2.05,2.162,paint);
      m.box(.676,11.4,.452,2.412,.98,2.21,'#34535a');
      m.box(-5.36,12.437,0,23.87,.21,1.55,paint);
      m.box(-5.36,13.951,0,23.87,.191,.204,paint);
      for(let s of [-1,1]){
        m.pipe([0,15.62,0],[s===1?5.49:-15.43,13.661,0],.07,iron,4);
        m.pipe([0,15.62,0],[s*1.89,12.51,0],.187,paint,4);
        for(let j=0;j<12;j++){
          const x=-17.3+j*1.99;
          m.pipe([x,12.48,s*.691],[x+1,13.96,0],.097,paint,4);
          m.pipe([x+1,13.96,0],[x+2,12.48,s*.691],.097,paint,4);
        }
      }
      m.box(5.194,11.85,0,2.31,1.75,1.76,cement);
    });
  }else{
    for(let j=0;j<6;j++)m.box(0,2.525,(j-2.5)*1.13,w-.6,.71,.927,'#754733');
    for(let u of [-1,1])m.box(u*w*.3,2.89,0,.223,.101,d-.85,cream);
  }
}

export function buildBlock(sheet,b,index){
  const m=new StreetModel(sheet),r=randomStream(7855+index*1321);
  const kind=b.kind;
  if(homes[kind])house(m,b,r);
  else if(stalls[kind])market(m,b,r);
  else if(sheds[kind])warehouse(m,b,r);
  else if(kind==='cinema')cinema(m,b);
  else if(kind==='freight')cargo(m,b,r);
  else works(m,b);
  const obj=m.pack();
  obj.name=kind;obj.position.set(b.x,0,b.z);
  return obj;
}
