// The map selector can preview any district. Access is checked again on
// departure so a stale chapter, a retry or a workshop shortcut cannot skip one.
export const finale=6, chapterBits=(1<<finale)-1;
export const huntReady=p=>(p.cleared&31)===31;
export const marks=(p,demo=false,hunt=false)=>{
 let m=hunt?p.hunted:p.cleared;
 if(demo){
   m=0;
   for(let n=1;n<=finale;n++)if(p['smashed'+n]>0)m|=1<<(n-1);
 }
 return m&chapterBits;
};
export function firstOpen(p,demo=false) {
 // A successful heist also opens that district's way to the next wreck yard.
 // Wrecking runs never count as story completions.
 const done=p.cleared|(demo?marks(p,true):0);
 let n=1;
 while(n<finale&&(done&(1<<(n-1))))n++;
 return n;
}
export function canRun(p,stage,demo=p.demolition,hunt=p.manhunt) {
 return Number.isInteger(stage)&&stage>0&&stage<=firstOpen(p,demo)&&
   (!hunt||!demo&&huntReady(p));
}
export function recommended(p,demo=p.demolition,hunt=p.manhunt) {
 const done=marks(p,demo,hunt),upto=firstOpen(p,demo);
 for(let n=1;n<=upto;n++)if(!(done&(1<<(n-1))))return n;
 return Math.max(1,Math.min(p.chapter||1,upto));
}
export function wreckWins(p){
 let n=0;
 for(let i=1;i<=finale;i++)if(p['smashed'+i]>0)n++;
 return n;
}
export const hasQuake=p=>wreckWins(p)>=3;
export const goals=[null,
 {setup:'原装拖车',task:'抢两辆车登船',won:m=>m.double},
 {setup:'热熔胎 1 级',task:'多劫一节金厢',won:m=>m.bullion},
 {setup:'护甲 1 级 · 捕空索',task:'带走三箱金条',won:m=>m.loaded>=3},
 {setup:'引擎 2 级 · 护甲 1 级',task:'至少余 15 秒撤离',won:m=>m.left>=15},
 {setup:'护甲 2 级 · 双芯电容',task:'三道闸都走亮道',won:m=>m.clean===3},
 {setup:'热熔胎 2 级 · 弹簧铲 2 级',task:'抢完远店再入库',won:m=>m.loot>=60000}
];
export const stamped=(p,stage)=>!!(p.medals&(1<<(stage-1)));
export const mapTitle=n=>'第'+['','一','二','三','四','五','六'][n]+'关';
