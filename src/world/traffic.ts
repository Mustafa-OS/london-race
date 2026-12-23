import * as T from 'three/webgpu'
import {loader} from '../render/westminster'
import {radial} from '../render/post'
import {deck} from './tiles'
export function advance(x:number,obstacle:number,dt:number){
 return Math.min(x+9*dt,Math.max(x,obstacle-10.35))
}
export async function traffic(scene:T.Scene){
 const {scene:bus}=await loader.loadAsync('/art/bus.glb')
 const axles=[bus.getObjectByName('BusFrontAxle'),bus.getObjectByName('BusRearAxle')]
 bus.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const m=o.material as T.MeshStandardMaterial
  o.castShadow=m.name!=='BusGlass';o.receiveShadow=true
  if(m.name==='BusGlass'){m.depthWrite=false;m.forceSinglePass=true}
  if(m.name==='BusCoachwork'){m.metalness=.42;m.roughness=.193;m.envMapIntensity=1.28}
 })
 const map=radial()
 function pool(x:number,z:number,w:number,l:number,color:number,opacity:number,shine=false){
  const patch=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({
   map,transparent:true,depthWrite:false,color,opacity,blending:shine?T.AdditiveBlending:T.NormalBlending
  }))
  patch.rotation.x=-Math.PI/2;patch.position.set(x,.033,z);bus.add(patch)
 }
 pool(0,0,5.24,19.4,0x090811,1)
 for(const side of [-1,1]){
  for(const z of [-3.55,3.41])pool(.994*side,z,1.54,1.65,0x090811,.86)
  pool(.929*side,-8.39,3.74,8.51,0xffedcf,.155,true)
  pool(.992*side,6.87,1.42,4.62,0xff3013,.356,true)
 }
 scene.add(bus)
 bus.rotation.order='YXZ'
 bus.rotation.y=-Math.PI/2-.019
 let x=-44
 return {bus,reset(){x=-44},update(p:T.Vector3,dt:number){
  const z=-15.5+.019*(x+35)
  if(x>142)x=-190
  const near=p.x>x&&Math.abs(p.z-z)<2.9
  const before=x
  x=advance(x,near?p.x:Infinity,dt)
  for(const axle of axles)if(axle)axle.rotation.x-=(x-before)/.49
  bus.position.set(x,deck(x),z)
  bus.rotation.x=-.000228*(x+40)
 }}
}
