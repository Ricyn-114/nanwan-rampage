import {words,age,PI,tau} from './kit.mjs';
import {CityAtlas} from './city-atlas.mjs';

const brush='"STKaiti","KaiTi","Microsoft YaHei",serif';
const bold='"SimHei","Microsoft YaHei",sans-serif';
const cream='#ffedbd',red='#be3823',green='#124e48',gold='#ffbd41',ink='#192c34';
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const disk=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()};
function paint(g,name,x,y,w,h,c,font=brush){
  words(g,name,x,y,w,h,c,font,900,.055,4);
}

// Screen printed wrapping, hand-written cards and the vending machine all
// fit around the white swatch on one small sheet, shared by every street.
let cache;
export function handcartSheet(){
  if(cache)return cache;
  const sheet=cache=new CityAtlas(512);
  sheet.add('daily',128,128,(g,w,h)=>{
    rect(g,0,0,w,h,'#193e3a');
    paint(g,'是日推介',64,21,106,24,gold);
    rect(g,9,36,110,2,cream);
    ['雲吞麵','魚蛋粉','凍奶茶'].forEach((s,i)=>{
      paint(g,s,44,53+i*26,70,21,cream);
      paint(g,['12','10','6'][i],101,52+i*26,25,20,i===2?gold:cream,bold);
    });
    age(g,w,h,.7);
  });
  for(let i=0;i<2;i++)sheet.add('rate'+i,128,128,(g,w,h)=>{
    rect(g,0,0,w,h,i?'#f2cb60':'#efdeb2');
    paint(g,i?'沙田柚':'大西瓜',64,21,98,26,ink);
    rect(g,16,40,96,3,red);
    paint(g,'$',26,72,23,39,red,bold);
    paint(g,i?'8':'5',72,74,48,65,red,bold);
    paint(g,i?'一個':'一斤',90,113,58,15,ink);
    age(g,w,h);
  });
  ['南灣鮮果','咖喱魚蛋','清甜西瓜','冰鎮汽水'].forEach((name,i)=>{
    sheet.add('cart'+i,256,64,(g,w,h)=>{
      const bg=[red,'#cd4325',green,'#297d78'][i];
      rect(g,0,0,w,h,bg);
      for(let y of [6,56])rect(g,6,y,244,2,gold);
      for(let x of [24,232]){
        disk(g,x,32,13,gold);disk(g,x,32,8,bg);disk(g,x,32,4,gold);
      }
      paint(g,name,130,34,165,40,'#4f2423');
      paint(g,name,128,32,165,40,cream);
      age(g,w,h);
    });
  });
  sheet.add('delivery',128,64,(g,w,h)=>{
    rect(g,0,0,w,h,'#d8bc82');
    g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(6,6,116,52);
    paint(g,'↑↑',31,31,40,31,ink,bold);
    paint(g,'小心',88,22,51,18,ink,bold);
    paint(g,'輕放',88,43,51,18,ink,bold);
    age(g,w,h);
  });
  return sheet;
}

// Period enamel ads on the gable ends. The timber and roller shutter
// remain visible around the artwork. No additional mesh or transparency.
export function marketArt(sheet,noodle){
  return sheet.add(noodle?'wonton':'coolDrink',512,256,(g,w,h)=>{
    const base=noodle?'#9d3025':'#175c57';
    rect(g,0,0,w,h,base);
    for(let i=0;i<22;i++){
      g.save();g.translate(123,142);g.rotate(i/22*tau);
      g.fillStyle='#edbc6334';g.beginPath();g.moveTo(0,0);g.lineTo(536,0);g.lineTo(536,70);g.fill();g.restore();
    }
    disk(g,120,131,96,cream);disk(g,120,131,87,gold);
    if(noodle){
      for(let i=0;i<2;i++){
        g.save();g.translate(108+i*16,122);g.rotate(.49+i*.08);
        rect(g,-5,-106,9,112,ink);rect(g,-4,-102,7,20,red);g.restore();
      }
      for(let j=0;j<6;j++){
        disk(g,68+j*20,118-Math.sin(PI*j/5)*26,19,'#d58023');
        disk(g,66+j*20,116-Math.sin(PI*j/5)*26,15,cream);
      }
      g.fillStyle=green;g.beginPath();g.arc(120,121,76,0,PI);g.fill();
      rect(g,39,119,162,13,cream);rect(g,86,188,68,11,green);
      paint(g,'榕',120,156,46,40,cream);
    }else{
      g.save();g.translate(121,139);g.rotate(.27);
      rect(g,-12,-93,24,67,green);rect(g,-16,-98,32,9,red);
      g.fillStyle=green;g.beginPath();g.roundRect(-31,-42,62,111,13);g.fill();
      rect(g,-31,-15,62,48,cream);paint(g,'冰',0,8,43,42,red);g.restore();
    }
    g.save();g.translate(354,128);g.rotate(-.064);
    paint(g,noodle?'鮮 蝦':'南 灣',-15,-70,160,42,gold);
    paint(g,noodle?'雲吞麵':'橙汽水',5,1,247,89,ink);
    paint(g,noodle?'雲吞麵':'橙汽水',0,-4,247,89,cream);
    rect(g,-104,53,213,39,gold);
    paint(g,noodle?'每日新鮮手打':'冰鎮更好飲',1,71,185,28,base,bold);
    g.restore();
    g.strokeStyle=cream;g.lineWidth=4;g.strokeRect(10,10,w-20,h-20);
    for(let y=2;y<h;y+=12){rect(g,0,y,w,2,'#361d1880');rect(g,0,y+2,w,1,'#ffecd970')}
    age(g,w,h,2.4);
  });
}
