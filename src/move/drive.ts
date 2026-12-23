import * as T from 'three/webgpu'
import {Car} from './car'
import {fixed} from './loop'
import {chase} from './chaseCamera'
import {controls} from './input'
import type {TileWorld} from '../world/tiles'
export function drive(scene:T.Scene,camera:T.PerspectiveCamera,world:TileWorld){
 const car=new Car(world),read=controls(),model=new T.Group()
 const paint=new T.MeshStandardMaterial({color:0x266186,metalness:.52})
 const shell=new T.Mesh(new T.BoxGeometry(1.8,.82,4),paint)
 shell.position.y=.7
 const cab=new T.Mesh(new T.BoxGeometry(1.55,.58,2.2),new T.MeshStandardMaterial({color:0x142130}))
 cab.position.set(0,1.32,.3)
 model.add(shell,cab)
 for(const x of [-.84,.84])for(const z of [-1.28,1.28]){
  const tire=new T.Mesh(new T.CylinderGeometry(.34,.34,.22,24),new T.MeshStandardMaterial({color:0x101015}))
  tire.rotation.z=Math.PI/2;tire.position.set(x,.34,z);model.add(tire)
 }
 scene.add(model)
 const step=fixed(()=>{
  const input=read()
  if(car.speed||input.throttle||input.brake||car.steer||input.steer)car.step(input)
 })
 chase(camera,car,1)
 return {car,model,update(dt:number){
  step(dt)
  world.update(car.position,car.velocity)
  model.position.copy(car.position)
  model.rotation.y=car.angle
  chase(camera,car,dt)
 }}
}
