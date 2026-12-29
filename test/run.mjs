import {Game,defaultProfile} from '../src/game.mjs';
import {pilot} from './drive.mjs';
const max=Number(process.argv[2]||2),count=Number(process.argv[3]||1);
for(let j=0;j<count;j++)for(let i=0;i<=max;i++){
 const p=defaultProfile();p.runs=j;p.seed=j===0?p.seed:j*1704513;
 const g=new Game(p),move=pilot(i),ev=[];
 while(!g.done&&g.t<80){
    g.step(move(g));
    const c=g.car;
    for(const e of g.clearEvents())if(['armour','payday','guide','board','cable','wall','pulse','barricade'].includes(e.kind))ev.push(e.kind+'@'+e.t.toFixed(1));
    if(process.argv.includes('--log')&&g.tick%180===0)console.log(i,~~g.t,~~c.x,~~c.z,~~c.speed,~~g.hp,g.stars,g.mission.target.x.toFixed(0),g.mission.target.z.toFixed(0))
 }
 console.log('run',j,i,~~g.t,g.done,g.hauls,g.payout,~~g.hp,g.peak,~~g.car.x,~~g.car.z,count===1?ev.join(' '):'')
}
