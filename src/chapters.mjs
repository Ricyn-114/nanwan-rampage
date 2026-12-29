export const chapters=[null,
 {name:'末班渡轮',place:'西平码头',time:'午后',goal:'撞开运钞车，40 秒内上船',prize:'5,000',risk:'再抢 1.2 万',
  info:'先撞开运钞车，再跟绿箭头上船。也可以中途改追装甲车，抢第二笔钱。'},
 {name:'封港列车',place:'东角货港',time:'日落',goal:'夺通行证、破双闸、截运金列车',prize:'10,500',risk:'再截一节 +5,500',
  info:'撞开金封车拿证。闯过两道海关，截下金色车厢，去岸桥停稳装船。'},
 {name:'九号跑道',place:'军事禁区',time:'雨夜',goal:'拆雷达、撞金锁、运金闯关',prize:'21,000',risk:'限时 180 秒',
  info:'先撞掉两座雷达，再击穿金库车外甲。躲开红区，冲撞亮金的侧锁。拿两箱黄金，冲破闸门驶出跑道。'},
 {name:'矿谷爆破',place:'赤峡金矿',time:'黄昏',goal:'炸掉五根支柱，截下矿卡',prize:'28,000',risk:'限时 165 秒',info:'撞黄柱装药，立刻开出爆炸圈。截住矿卡，捡金箱，从南口冲出去。'},
 {name:'风暴海堤',place:'泄洪大坝',time:'台风夜',goal:'劫装甲车，闯过三道水闸',prize:'38,000',risk:'限时 175 秒',info:'撞翻护卫，贴紧尾流破解装甲车。撞开尾门，闯过三道闸门，赶到直升机下方。'},
 {name:'霓虹金街',place:'东升里',time:'午夜',goal:'拖出金柜，扫空三家展台',prize:'48,000',risk:'远店加码 +12,000',info:'撞押运车拿钥匙，冲破金行卷闸。拖着金柜穿过三家展台，驶入绿灯车库。'}
];
export function action(m){
 if(m.state==='sail')return '';
 if(m.brief)return m.brief.toggle?('B · '+m.brief.toggle):'';
 if(m.state==='escape'&&!m.double)return m.boat?'B · 再抢 +'+m.offer.delta.toLocaleString('en-US'):'去码头';
 return '';
}
export function stageHint(g,touch){
 const m=g.mission;
 if(g.demolition)return m.boat?'开进绿圈收钱。想多赚就选 B 加码，拆满下一档后再撤。':'冲撞建筑，撞穿黄标拿双倍。甩车和炸包也能破墙。拆够 '+m.quota+' 栋后，开进绿圈撤离。';
 if(g.stage===1)return m.followSecond?'再撞开装甲车能多拿 '+m.offer.delta.toLocaleString('en-US')+'。时间不够就切回码头，保住第一笔钱。':
   m.loot?'跟绿箭头开上渡轮。没赶上船，车上的钱就没了。'+(m.double?'':'也能选 B 去追装甲车。'):chapters[1].info;
 if(g.stage===2&&m.state==='escape')return m.phase==='gates'?'冲撞两道海关闸，贴近放脉冲也能开闸。碰到货列就找跳台飞过去。':'按黄标截住金厢，再到绿圈停稳装船。';
 if(g.stage===3)return ({defense:'冲撞两座雷达，切断防线。离得够近也能用脉冲。',boss:'先撞外甲。躲开红区，或用拖钩、脉冲打断蓄力。看到金圈就从那一侧冲撞。',loot:'压过两箱黄金。再抢一箱多拿 '+m.offer.delta.toLocaleString('en-US')+'。',gate:'冲撞闸门，冲出跑道。',runway:'沿着跑道加速，冲过绿灯。'})[m.phase]||chapters[3].info;
 return m.brief?.hint||chapters[g.stage].info;
}
