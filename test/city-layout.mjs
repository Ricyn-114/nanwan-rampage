import assert from 'node:assert/strict';
import {districts,solids} from '../src/layout.mjs';
import {roadX,roadZ} from '../src/drive.mjs';

assert.equal(districts.length,9);
assert.equal(new Set(districts.map(d=>d.name)).size,9);
assert.equal(new Set(districts.map(d=>d.x+','+d.z)).size,9);
function overlap(a,b){
  return Math.abs(a.x-b.x)<(a.w+b.w)/2 && Math.abs(a.z-b.z)<(a.d+b.d)/2;
}
solids.forEach((b,i)=>{
  const district=districts[b.district];
  assert.ok(district,b.kind);
  assert.ok([b.x,b.z,b.w,b.d,b.h].every(Number.isFinite));
  assert.ok(b.w>0&&b.d>0&&b.h>0);
  assert.ok(Math.abs(b.x-district.x)+b.w/2<=21,b.kind);
  assert.ok(Math.abs(b.z-district.z)+b.d/2<=16,b.kind);
  for(const other of solids.slice(0,i))assert.ok(!overlap(b,other),b.kind+' overlaps '+other.kind);
});
const lanes=[
  ...roadX.map(x=>[x,0,15.5,184]),
  ...roadZ.map(z=>[0,z,214,15.5]),
  [-64,-54,64,10],[64,54,64,10],           // cargo
  [64,-54,64,10],[64,-54,9,54],           // works
  [0,0,64,16],[0,0,6,54],                 // market
  [10.5,-54,9,54],[5,54,8,54],            // cinema and hotel
  [-64,57,64,6],[55,7,24,14],             // garage pads
  [-61,27,5.2,2.1]
];
for(const [x,z,w,d] of lanes){
  for(const b of solids)assert.ok(!overlap(b,{x,z,w,d}),b.kind+' blocks '+[x,z,w,d]);
}
console.log(districts.length+' districts, '+solids.length+' solids and '+lanes.length+' clear routes/areas verified');
