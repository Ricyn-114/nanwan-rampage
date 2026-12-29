import {defaultProfile,repairProfile} from './game.mjs';

// Slot one keeps the original key. A tab owns its current slot for the
// session, even if a second tab switches to another one in the meantime.
const legacy='nanwan.ferry.v2',activeKey=legacy+'.active';
export const slots=[1,2,3];
const key=id=>id===1?legacy:legacy+'.slot'+id;
const preferences=['muted','music','effectsOff','cueMode','quietCrowd','steady','fixed','flash','low','shake'];
function fresh(source){
 const p=defaultProfile();
 p.seed=Math.floor(Math.random()*4294967296);
 if(source)for(const k of preferences)p[k]=source[k];
 return p;
}
export class Saves{
 constructor(reduced,storage=()=>window.localStorage){
   this.storage=storage;this.active=1;this.available=true;
   this.profile=fresh();
   if(reduced)Object.assign(this.profile,{steady:true,fixed:true,flash:false,shake:0});
   try{
     const id=Number(storage().getItem(activeKey));
     if(slots.includes(id))this.active=id;
     const data=this.read(this.active);
     if(data)this.profile=data;
   }catch{
     // Never overwrite an unreadable save with a blank profile.
     this.available=false;
   }
 }
 read(id){
   const data=this.storage().getItem(key(id));
   if(data===null)return null;
   const value=JSON.parse(data);
   if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid save');
   return repairProfile(value);
 }
 save(){
   if(!this.available)return false;
   try{
     this.storage().setItem(key(this.active),JSON.stringify(this.profile));return true;
   }catch{this.available=false;return false}
 }
 select(id){
   if(!slots.includes(id)||id===this.active||!this.available)return false;
   try{
     const storage=this.storage();
     const existing=this.read(id),next=existing||fresh(this.profile);
     if(!existing)storage.setItem(key(id),JSON.stringify(next));
     storage.setItem(activeKey,String(id));
     // Selector, HUD and state share this object throughout the session.
     Object.assign(this.profile,next);this.active=id;
     return true;
   }catch{return false}
 }
}
