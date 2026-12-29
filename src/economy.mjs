import {goals} from './progression.mjs';

// Fixed prices. The four starting upgrades together cost 15,200. A win
// on both opening jobs covers that even with no stunts or side targets.
// All optional objectives and capped bonuses together pay at most 40,200,
// just short of the sixth cheapest point at 41,000.
export const upgrades=[
 {key:'engine',name:'涡轮引擎',next:['极速 73 → 82 km/h','双喷加速 82 → 92 km/h','极速 102，飞跃落地恢复冲撞'],max:'极速 102，落地恢复冲撞',cost:[4100,16500,37500]},
 {key:'ram',name:'弹簧铲',next:['冲撞冷却 2.64 → 2.13 秒','冷却 1.62 秒，一击翻坦克','加宽铲臂，冷却减至 1.25 秒'],max:'宽铲，冷却 1.25 秒',cost:[2800,24500,43500]},
 {key:'armor',name:'车身护甲',next:['护栏耐久 100 → 140','全甲耐久 140 → 190','重甲耐久 230，免疫路障伤害'],max:'耐久 230，免疫路障伤害',cost:[4900,18000,32000]},
 {key:'tow',name:'强力绞盘',next:['射程 23 → 30 米，甩车更远','射程 35 米，冷却 0.8 秒','拉满松手，撕掉两格装甲'],max:'射程 39 米，蓄满破两格甲',cost:[9800,18500,39000]},
 {key:'tires',name:'热熔胎',next:['高速过弯更紧，转向 +6%','转向 +12%，松开漂移更快回正','转向 +18%，抓地力 +24%'],max:'转向 +18%，抓地力 +24%',cost:[3400,16000,22700]},
 {key:'shockwave',name:'震地悬挂',next:['跳台落地震飞 5 米内的追兵','落地冲击扩大到 7 米','落地冲击扩大到 9 米'],max:'落地震飞 9 米内的追兵',cost:[16200,18900,24400]},
 {key:'cooler',name:'水冷回路',next:['主动装备冷却缩短 8%','主动装备冷却缩短 16%','主动装备冷却缩短 24%'],max:'主动装备冷却缩短 24%',cost:[16400,19200,24800]},
 {key:'screen',name:'稳压器',next:['护盾持续 8 → 9 秒','护盾持续 9 → 10 秒','护盾持续 10 → 11 秒'],max:'护盾持续 11 秒',cost:[16000,18100,21300]}
];

// Base job and optional cargo, before the repeat rate. Keep the amount on
// the B button, on the cargo marker and on the final receipt in agreement.
export const jobs=[null,[5000,12000],[10500,5500],[21000,3000],[28000,0],[38000,0],[48000,12000]];
function played(g,won){
 const {profile:p,stage}=g,bit=1<<(stage-1);
 return !!((g.manhunt?p.hunted:p.cleared)&bit)&&(!won||!!(p.medals&bit));
}
const retained=(gross,repeated)=>repeated?Math.round(gross*.4):gross;
export function quoteJob(g,bounty=0){
 const [price,extra]=jobs[g.stage],gross=price+bounty;
 const normal=retained(gross,played(g,false)),optional=retained(gross+extra,played(g,true));
 // The first challenge also restores the discount on the original haul.
 return {normal,optional,delta:optional-normal,restored:played(g,false)&&!played(g,true)};
}

// Keep a single read-only snapshot for the entire run. The save's badges
// update during settlement, before every field of the receipt is read.
export function repeatRun(g){
 const {stage,profile:p,mission:m}=g;
 if(g.demolition){
   // A new risk tier pays in full. Only the highest previously completed
   // quota matters, so beating a record one extra building at a time cannot
   // claim the same tier again.
   return (p['smashed'+stage]||0)>=m.quota;
 }
 return played(g,goals[stage]?.won(m));
}

export function retainedLoot(g){
 const gross=g.mission.loot||0;
 return retained(gross,repeatRun(g));
}

export function projectedLoot(g){
 const m=g.mission;
 if(g.demolition)return retainedLoot(g)+g.salvage;
 const gross=m.brief?.value??(m.loot||jobs[g.stage][0]);
 return m.brief?.net??retained(gross,repeatRun(g));
}

export function takeHome(g){
 if(g.done==='quit'||g.trial)return 0;
 if(g.done==='escaped')return retainedLoot(g)+g.salvage+g.prize;
 // Aborted runs do not pay even the parts allowance. Otherwise the first
 // jump remains a once-per-profile reward, including on a failed escape.
 return Math.min(1100,Math.floor(g.salvage*.04)*10)+g.prize;
}

// Cap the score as it is earned. The total of the pop-ups, HUD and receipt
// stays identical. Trigger the message just once and keep the combo alive.
const bonusLimits=[0,3000,3000,5000,6000,8000,10000];
export function creditBonus(g,base){
 const value=Math.max(10,Math.round(base*g.multiplier*.0062)*10);
 const cap=bonusLimits[g.stage]||3000;
 const amount=Math.min(value,Math.max(0,cap-g.earned));
 g.earned+=amount;
 if(amount&&g.earned===cap)g.event('notice',g.car,{title:'破坏奖金已满 · ¥ '+cap.toLocaleString('en-US')});
 return amount;
}
