import {Vector3} from 'three/webgpu'
export function relative(p:Vector3){
 return new Vector3(p.x-Math.floor(p.x/250)*250,p.y,p.z-Math.floor(p.z/250)*250)
}
export function key(x:number,z:number){return Math.floor(x/250)+'_'+Math.floor(z/250)}
