// Illustrated with the in-game models. No background simulation runs while reading.
const fee=n=>'<b>¥'+n.toLocaleString('en-US')+'</b>';
function pages(touch,offer){
 return [
   ['追上运钞车',
    '跟黄箭头抢钱，再把车开上渡轮。',
    touch?'按住摇杆中央直行，左右滑动转向。开反了就点<b>掉头</b>。':
     '按住 <kbd>W</kbd> 加速，<kbd>A</kbd> <kbd>D</kbd> 转向，<kbd>S</kbd> 倒车。跳台只能用一次。'],
   ['钩住，再撞开',
    touch?'蓝框套住绿车时，按住<b>拖钩</b>拉近它，再点<b>冲撞</b>。':
     '蓝框套住绿车时，按住 <kbd>Q</kbd> 拉近它，再按 <kbd>空格</kbd> 冲撞。',
    '也能钩住路边的车，松手把它甩出去砸追兵。'],
   ['把直升机拽下来',
    touch?'直升机出现时点<b>捕空</b>，把它拽下来砸追兵。踩到电网，点冲撞或脉冲。':
     '直升机出现时按 <kbd>Q</kbd>，把它拽下来砸追兵。中电后按空格冲撞或按 <kbd>E</kbd> 放脉冲。',
    '四星后小心磁爪。黄圈亮起时，'+(touch?'点<b>反拽</b>':'按 <kbd>Q</kbd>')+'，不用捕空索也能击落飞机。'],
   ['40 秒内登船',
    '抢到 '+fee(offer.normal)+' 开始计时。'+(touch?'点<b>掉头</b>':'按 <kbd>R</kbd> 掉头')+'，跟绿箭头回码头。撞开路障，或走右侧跳台飞上船。',
    (touch?'点 <b>B · 再抢</b>':'按 <kbd>B</kbd>')+' 追装甲车，两辆一起带走 '+fee(offer.optional)+'。错过船就全丢。']
 ];
}

export class Handbook{
 constructor(el,close){
   this.el=el;this.close=close;
   this.next=el.querySelector('#next');this.prev=el.querySelector('#prev');
   this.skip=el.querySelector('#skip');this.lesson=el.querySelector('#lesson');
   this.number=el.querySelector('#pageNum');this.images=el.querySelectorAll('img');
   this.next.onclick=()=>this.change(1);
   this.prev.onclick=()=>this.change(-1);
   this.skip.onclick=()=>this.close(false);
   let swipe;
   el.addEventListener('pointerdown',e=>{
     if(e.target.closest('button'))return;
     swipe={x:e.clientX,y:e.clientY,id:e.pointerId};
   });
   el.addEventListener('pointercancel',()=>swipe=null);
   el.addEventListener('pointerup',e=>{
     if(!swipe||e.pointerId!==swipe.id)return;
     const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
     if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)this.change(dx<0?1:-1)
   });
 }
 open(touch,playing,firstDeparture,special,chapter,demolition,offer){
   this.pages=pages(touch,offer);this.playing=playing;this.firstDeparture=firstDeparture;this.i=0;
   this.photos=[null,[0,1,2,3],[4,5,10,21],[11,6,7,12],[13,14,15,16],[17,18,19,20],[22,23,24,25]][chapter];
   const smash=touch?'点<b>冲撞</b>':'按 <kbd>空格</kbd> 冲撞';
   const drive=touch?'按住摇杆中央直行，左右滑动转向。':'按住 <kbd>W</kbd> 加速，<kbd>A</kbd> <kbd>D</kbd> 转向，<kbd>S</kbd> 倒车。';
   const pulse=touch?'点脉冲':'按 <kbd>E</kbd> 放脉冲';
   if(demolition){
     this.photos=[8,1,2,9];
     this.pages[0]=['开车拆城',drive+'对准任意建筑，'+smash+'。','提前四米冲撞黄框，震裂邻楼。黄标双倍，还能回血。'];
     this.pages[1]=['把车也当炮弹',touch?'按住拖钩抓住警车，转向再松手，把它甩向墙面。':'按住 <kbd>Q</kbd> 抓住警车，转向再松手，把它甩向墙面。',
       '每拆一栋蓄一格。4 秒内接着拆，蓄两格并恢复冲撞。'];
     this.pages[2]=['蓄满就冲锋','满四格后再'+smash+'。接下来 4.5 秒可以直穿重墙，引爆邻楼。','在三张地图拆城撤离，主线永久解锁余震铲。'];
     this.pages[3]=['带钱走，还是加码？','拆够 '+[0,6,8,10,12,14,16][chapter]+' 栋就能进绿圈撤离。'+(touch?'点 <b>B · 加码</b>':'按 <kbd>B</kbd> 加码')+' 可以提高奖金。','加码后要拆到新目标才能撤。超时就拿不到拆除费。'];
   }else if(chapter===2){
     this.pages[0]=['撞金封车，抢通行证','追上带金封的车，'+smash+'。小心护卫从侧面拦你。',drive];
     this.pages[1]=['冲破两道海关闸','跟黄箭头冲撞闸门，也可以贴近后'+pulse+'。','两闸全开，去铁路截车。'];
     this.pages[2]=['劫下运金车厢','认准金色车厢，冲撞车钩。也可以从跳台飞越金厢。','拿到黄金后，跟绿箭头去岸桥。'];
     this.pages[3]=['停稳 2.6 秒装船','开进绿圈，松油门等吊具装完货。开走会中断装货。',(touch?'点右上角':'按 <kbd>B</kbd>')+' 再劫一节，多赚 '+fee(offer.delta)+'。'];
   }else if(chapter===3){
     this.pages[0]=['突入九号跑道','你有 <b>180 秒</b>。先跟黄箭头撞掉两座雷达，也能靠近后'+pulse+'。',drive];
     this.pages[1]=['拆甲，躲开红区','追上金库车，'+smash+'拆外甲。看到地上亮红，马上转向躲开。','也能用拖钩钩住再松手，或靠近后'+pulse+'，打断蓄力。'];
     this.pages[2]=['撞侧面的金锁','锁打开时，车身一侧会亮起金圈。绕到那一侧，朝金圈'+smash+'。','撞破两道锁，金箱会散在跑道上。'];
     this.pages[3]=['抢金，破闸','压过两箱就能撤离，多拿一箱另赚 '+fee(offer.delta)+'。','冲撞封锁闸，穿过跑道尽头的绿色出口。'];
   }else if(chapter===4){
     this.pages[0]=['撞黄柱装药','开向黄色支柱，'+smash+'。五根都要撞，顺序由你定。',drive];
     this.pages[1]=['冲出爆炸圈','装好炸药就开走。后面的红圈也会爆，别往回开。','可以把追兵引进爆区。'];
     this.pages[2]=['劫矿卡','躲开车头，绕到运矿车背后。冲撞金色尾锁，或靠近后'+pulse+'。','压过掉下来的金箱再走。'];
     this.pages[3]=['冲出南口','中央大道会连环爆炸。看准间隔上跳台，冲进南口绿圈。',(touch?'点右上角':'按 <kbd>B</kbd>')+'可换走侧路，绕开爆区。'];
   }else if(chapter===5){
     this.pages[0]=['截住车队','追上最后一辆护卫车，'+smash+'，解除干扰。',drive];
     this.pages[1]=['贴尾破解','跟在装甲车后面的蓝区内，累计 4 秒。遇到水雷就冲撞破雷。','红区亮起，拉开车距避开反冲。尾门变金再撞。'];
     this.pages[2]=['连闯三座水闸','依次开过三座水闸，瞄准亮灯的通道。','来不及转向时，冲撞闸板也能破门。'];
     this.pages[3]=['空中撤离','变道穿过两道水墙的空档，也能用脉冲开路。','驶进绿圈，连人带车一起吊走。'];
   }else if(chapter===6){
     this.pages[0]=['抢金行钥匙','<b>190 秒</b> 后封街。追上绿色押运车，'+smash+'拿钥匙。',drive];
     this.pages[1]=['撞开永昌金行','对准卷闸上的黄标，'+smash+'。金柜会自动挂到车尾。','转弯时，把金柜甩向追兵和路障。'];
     this.pages[2]=['拖柜扫过三家展台','穿过黄圈后继续开，车尾的金柜进圈才算装好。','也能从侧面擦过，甩出金柜先撞展台，多赚一笔。'];
     this.pages[3]=['冲进东升车房','抢完三家，跟绿箭头拖柜进车库。走近店带回 '+fee(offer.normal)+'。','抢第三家前，'+(touch?'点<b>远店</b>':'按 <kbd>B</kbd> 改抢远店')+'多拿 '+fee(offer.delta)+'，也会招来六星追兵。'];
   }
   if(special!==1&&!demolition&&chapter===1)this.pages[2]=['反拽直升机',
     '四星后直升机会伸出磁爪。黄圈亮起时，'+(touch?'点<b>反拽</b>':'按 <kbd>Q</kbd>')+'，把它拽下来砸追兵。',
     special===3?(touch?'点弹跳越过电网，冷却时再点脉冲清场。':'按 <kbd>E</kbd> 跳过电网，冷却时再按能放脉冲。'):
     '冲撞可以破网、挣脱磁爪。'+(touch?'点脉冲':'按 <kbd>E</kbd> 放脉冲')+'也能解围。'];
   this.show()
 }
 show(){
   const i=this.i,[title,a,b]=this.pages[i],last=i===this.pages.length-1;
   this.images.forEach((img,j)=>{img.hidden=this.photos[i]!==j});
   this.number.textContent='0'+(i+1)+' / 04';
   this.prev.disabled=i===0;
   this.next.textContent=last?(this.playing?'继续开':'出发'):'下一页';
   this.skip.textContent=this.playing?'继续开':this.firstDeparture?'跳过并出发':'回首页';
   this.skip.hidden=last&&(this.playing||this.firstDeparture);
   this.lesson.innerHTML='<h2>'+title+'</h2><p>'+a+'</p><p>'+b+'</p>';
   this.el.scrollTop=0
 }
 change(by){
   const i=this.i+by;
   if(i>=this.pages.length){this.close(true);return}
   if(i>=0){this.i=i;this.show()}
 }
 key(e){
   const key=e.code;
   if(e.repeat)return;
   if(key==='Escape'){e.preventDefault();this.close(false);return}
   if((key==='Space'||key==='Enter')&&e.target.tagName==='BUTTON')return;
   if(['Enter','Space','ArrowRight','KeyD'].includes(key)){e.preventDefault();this.change(1)}
   if(['ArrowLeft','KeyA'].includes(key)){e.preventDefault();this.change(-1)}
 }
}
