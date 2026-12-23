import * as T from 'three/webgpu'
import type {TileWorld,Point} from '../world/tiles'
export function mooring(w:TileWorld,p:Point){
 for(let r=12;r<140;r+=4)for(let j=0;j<24;j++){
  const x=p[0]+Math.cos(j*Math.PI/12)*r,z=p[1]+Math.sin(j*Math.PI/12)*r
  if([[0,0],[-12,0],[12,0],[0,12],[0,-12]].every(([a,b])=>w.wet(x+a,z+b)&&w.surface(x+a,z+b).kind===9))return new T.Vector3(x,w.index.water,z)
 }
}
