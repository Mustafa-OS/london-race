import * as T from 'three/webgpu'
import {Car} from './car'
import {fixed} from './loop'
import {chase} from './chaseCamera'
import {controls} from './input'
import type {TileWorld} from '../world/tiles'
import {vehicle} from '../render/driveEffects'
import {prefs} from '../render/quality'
export async function drive(scene:T.Scene,camera:T.PerspectiveCamera,world:TileWorld){
 const car=new Car(world),read=controls(),model=new T.Group(),rig=await vehicle('hatch')
 model.add(rig.root)
 scene.add(model)
 let braking=false
 const step=fixed(()=>{
  const input=read()
  braking=input.brake>0||input.handbrake
  if(car.speed||input.throttle||braking||car.steer||input.steer)car.step(input)
 })
 chase(camera,car,1)
 return {car,model,update(dt:number){
  step(dt)
  world.update(car.position,car.velocity)
  model.position.copy(car.position)
  model.rotation.y=car.angle
  rig.update(car,dt,braking)
  chase(camera,car,dt,Number(prefs.camera))
 }}
}
export type Player=Awaited<ReturnType<typeof drive>>
