import {T,PI} from './kit.mjs';
import {clamp} from './drive.mjs';

// The two rings ride the suspension. The translucent hull brightens toward
// the silhouette so the player can still read the wheels and road surface.
export class Shield{
 constructor(hero){
   this.shell=new T.Group();
   hero.add(this.shell);
   const material=this.material=new T.ShaderMaterial({
    uniforms:{clock:{value:0},amount:{value:0},wave:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
     varying vec3 pos;
     varying float edge;
     void main(){
       pos=position;
       vec4 view=modelViewMatrix*vec4(position,1.);
       edge=1.-abs(dot(normalize(normalMatrix*normal), normalize(-view.xyz)));
       gl_Position=projectionMatrix*view;
     }`,
    fragmentShader:`
     varying vec3 pos;
     varying float edge;
     uniform float amount,clock,wave;
     void main(){
       if(pos.y<-.40)discard;
       vec2 p=vec2(atan(pos.z,pos.x)*3.81972,asin(pos.y)*3.9);
       vec2 unit=vec2(1.,1.73205);
       vec2 a=mod(p,unit)-.5*unit;
       vec2 b=mod(p-.5*unit,unit)-.5*unit;
       vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
       float line=smoothstep(.448,.494,max(cell.x,dot(cell,vec2(.5,.866025))));
       float ring=pow(max(0.,1.-abs(pos.y+0.4-mod(clock*.69,1.6))*9.),2.);
       float hit=wave*max(0.,1.-abs(pos.y-1.+wave*1.45)*6.);
       float glow=.043+edge*edge*.98+line*(.09+.35*edge+.41*wave)+ring*.21+hit*.75;
       gl_FragColor=vec4(mix(vec3(.07,.66,1.),vec3(.62,1.,1.),edge+hit),min(1.,glow*amount));
     }`
   });
   const bubble=new T.Mesh(new T.SphereGeometry(1,48,25),material);
   bubble.scale.set(4.02,2.38,2.48);bubble.position.y=1.04;bubble.renderOrder=6;
   this.shell.add(bubble);
   this.rings=[0,1].map(i=>{
     const mesh=new T.Mesh(new T.TorusGeometry(1,i?.012:.025,6,64),
       new T.MeshBasicMaterial({color:i?0x358bff:0x93faff,transparent:true,depthWrite:false}));
     mesh.rotation.x=PI/2;mesh.position.y=.21+i*.17;
     mesh.renderOrder=7;this.shell.add(mesh);return mesh;
   });
 }
 draw(g,state){
   const left=g.supplies.shield;
   this.shell.visible=left>0&&!g.clinched&&!g.done;
   if(!this.shell.visible)return;
   const u=this.material.uniforms;
   const calm=state.steady||!state.flash;
   const a=clamp(left*4)*(calm||left>1.6?1:.72+.28*Math.cos(g.t*13));
   u.clock.value=calm?0:g.t;u.amount.value=a;
   u.wave.value=calm?0:Math.max(clamp(1-(g.t-(g.shieldHit??-5))/.48),clamp((left-7.58)/.42));
   this.rings.forEach((o,i)=>{
     const k=(i?.966:.939)+(calm?0:.011*Math.sin(g.t*5+i));
     o.scale.set(4.02*k,2.48*k,1);o.material.opacity=.93*a;
   });
 }
}
