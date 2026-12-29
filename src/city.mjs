import {solids} from './layout.mjs';
import {CityAtlas} from './city-atlas.mjs';
import {buildBlock} from './city-blocks.mjs';
import {layRoad} from './city-road.mjs';
import {makeHarbour} from './city-harbour.mjs';

export function makeCity(scene){
  layRoad(scene);
  makeHarbour(scene);
  const atlas=new CityAtlas().patterns();
  const occluders=solids.map((b,i)=>{
    const obj=buildBlock(atlas,b,i);
    scene.add(obj);
    const h=b.kind==='crane'?17:b.kind==='hotel'?b.h+1.74:b.h;
    return {...b,h,obj};
  });
  return {occluders};
}
