import * as T from 'three/webgpu'
import {loader} from '../render/westminster'
import {deck} from './tiles'
export function advance(x:number,obstacle:number,dt:number){
 return Math.min(x+9*dt,Math.max(x,obstacle-10.35))
}
export async function traffic(scene:T.Scene){
 const {scene:bus}=await loader.loadAsync('/art/bus.glb')
 scene.add(bus)
 bus.rotation.y=-Math.PI/2-.019
 let x=-44
 return {reset(){x=-44},update(p:T.Vector3,dt:number){
  const z=-15.5+.019*(x+35)
  if(x>142)x=-190
  const near=p.x>x&&Math.abs(p.z-z)<2.9
  x=advance(x,near?p.x:Infinity,dt)
  bus.position.set(x,deck(x),z)
  bus.rotation.x=-.000228*(x+40)
 }}
}
