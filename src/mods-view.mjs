import {Model,T} from './kit.mjs';
import {clamp} from './drive.mjs';

const charcoal='#253233',zinc='#9caaa4',tin='#e3d9ba',yellow='#efae22',orange='#f05120',red='#b83c26';

export class Attachments{
 constructor(hero){
   this.arms=[];
   const jack=new Model(),signals=new Model(),rail=new Model();
   for(const s of [-1,1]){
     // Surveyor-yellow telescopic beams with a counterweight and rollers.
     const m=new Model(),outer=new Model();
     m.box(0,.87,0,.52,.4,.84,charcoal);
     m.box(0,.88,s*.24,.41,.29,.89,zinc);
     m.box(0,.88,s*.57,.31,.23,.7,yellow);
     m.box(0,1.021,s*.31,.22,.05,.53,orange);
     outer.box(0,.86,0,1.36,.66,.35,charcoal);
     outer.box(0,.87,s*.09,1.29,.57,.28,yellow);
     for(let j=-1;j<=1;j++)outer.box(j*.41,.86,s*.238,.162,.54,.029,charcoal,[0,0,-.32]);
     for(const end of [-1,1]){
       outer.cylinder(end*.58,.84,s*.017,.21,.74,zinc,9);
       outer.cylinder(end*.58,1.22,s*.017,.16,.075,charcoal,9);
     }
     const arm=m.pack(),tip=outer.pack();arm.position.z=s*.89;
     this.arms.push({arm,tip,s});hero.add(arm,tip);
     for(const x of [-.79,.8]){
       jack.box(x,.3,s*1.27,.73,.16,.39,charcoal);
       jack.box(x,.57,s*1.25,.55,.54,.29,red);
       jack.cylinder(x,.89,s*1.31,.165,.63,tin,10);
       jack.cylinder(x,1.18,s*1.31,.213,.25,orange,10);
       for(let i=0;i<4;i++)jack.cylinder(x,.46+.137*i,s*1.31,.217,.056,yellow,10);
     }
     // Three lit bars on each booster are visible with the pilot fitted.
     for(const x of [-1.898,-1.329])signals.pipe([x,1.22,s*.991],[x,1.24,s*1.206],.056,zinc,8);
     signals.pipe([-1.998,1.243,s*1.221],[-1.287,1.254,s*1.221],.158,charcoal,8);
     signals.pipe([-1.906,1.243,s*1.221],[-1.445,1.254,s*1.221],.173,red,8);
     signals.pipe([-2.046,1.243,s*1.221],[-1.962,1.243,s*1.221],.173,zinc,8);
     for(let j=0;j<3;j++) {
       signals.glow(-2.05,1.153+j*.09,s*1.221,.028,.042,.189,'#ffd447');
       signals.box(-1.82+j*.132,1.257,s*1.391,.061,.113,.019,yellow,[0,0,-.34]);
     }
     rail.pipe([-.919,.424,s*1.196],[.928,.424,s*1.196],.083,charcoal);
     rail.pipe([-.792,.318,s*1.254],[.791,.318,s*1.254],.054,zinc);
     for(const sign of [-1,1]) {
       rail.pipe([sign*.905,.463,s*1.094],[sign*.778,.325,s*1.255],.087,orange,8);
       rail.pipe([sign*.575,.419,s*1.196],[sign*.493,.315,s*1.256],.052,red,8);
     }
   }
   this.jack=jack.pack();this.signals=signals.pack();this.rail=rail.pack();
   // The pilot and the wide spring wings share the moving mounts on the hero.
   this.plow=hero.getObjectByName('连撞机头');
   this.bumper=hero.getObjectByName('宽铲臂');
   hero.add(this.jack,this.signals,this.rail);
 }
 set(profile,swing=0){
   for(const {arm,tip,s} of this.arms){
     arm.visible=tip.visible=profile.special===2;
     arm.scale.z=.78+4.69*swing;
     tip.position.z=s*(1.49+4.24*swing);
   }
   this.jack.visible=profile.special===3;this.signals.visible=this.plow.visible=profile.special===4;
   this.rail.visible=profile.armor===3&&profile.special!==3;
   this.bumper.visible=profile.ram===3&&!this.plow.visible;
 }
}

// Tail lights prime at detection, then two short exhaust streams show
// which car is accelerating. Anchored on the same body as the collision.
export function exhaust(vehicle,isVan){
 const group=new T.Group(),burn=new Model(),lamp=new Model();
 const x=isVan?-2.59:-2.25,z=isVan?.76:.71;
 for(const sign of [-1,1]){
   const side=sign*z;
   lamp.glow(x,1.05,side,.16,.23,.43,'#ff4419');
   lamp.glow(x-.1,1.05,side,.06,.15,.21,'#ffdc56');
   burn.glow(-.51,.46,side,1.0,.15,.25,isVan?'#ff5d16':'#3bc9f1');
   burn.glow(-.3,.49,side,.61,.196,.28,isVan?'#ffec7a':'#f3ffee');
   burn.glow(-1.03,.459,side,.81,.095,.13,isVan?'#ffba20':'#91efff');
 }
 const stream=burn.pack(false,false),lights=lamp.pack(false,false);
 stream.position.x=x+.24;
 group.add(stream,lights);vehicle.add(group);group.visible=false;
 return (b,t)=>{
   const power=isVan?b.escapeBoost:b.ramBoost;
   const priming=b.escapePhase==='alert'||b.ramWindup>0;
   group.visible=!!(b.alive&&(power>0||priming));
   if(!group.visible)return;
   lights.visible=priming&&Math.sin(t*22)>-.21;
   stream.visible=power>0;stream.scale.x=clamp(power)*(.97+.22*Math.sin(t*55+b.id))*(isVan?1.88:1.19);
 };
}
