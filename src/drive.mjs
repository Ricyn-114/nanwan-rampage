// Fixed 90 Hz planar simulation. x points east, z south. Angles turn clockwise on the map.
export const dt=1/90, PI=Math.PI, tau=PI*2, TAU=tau;
export const clamp=(x,low=0,high=1)=>Math.min(high,Math.max(low,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const norm=(x,z)=>Math.hypot(x,z);
export const distance=(b,c)=>norm(c.x-b.x,c.z-b.z);
export function randomStream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
export function spot(b,front,side=0){
  return {x:b.x+front*Math.cos(b.a)-side*Math.sin(b.a),z:b.z+front*Math.sin(b.a)+side*Math.cos(b.a)};
}
export const ease=x=>clamp(x)**2*(3-2*clamp(x));
export const roadX=[-96,-32,32,96],roadZ=[-81,-27,27,81];
