import * as T from 'three/webgpu'
import {Car} from './car'
import {fixed} from './loop'
import {chase} from './chaseCamera'
import {controls} from './input'
import type {TileWorld} from '../world/tiles'
import {bike} from './bike'
import {boat} from './boat'
import {boatStep,tunings,type Mode} from './options'
import {vehicle} from '../render/driveEffects'
import {prefs} from '../render/quality'
export async function drive(scene:T.Scene,camera:T.PerspectiveCamera,world:TileWorld,read=controls()){
 const car=new Car(world),model=new T.Group()
 const rigs={hatch:await vehicle('hatch'),sport:await vehicle('sport'),electric:await vehicle('electric'),taxi:await vehicle('taxi'),bike:bike(),boat:boat()}
 let mode:Mode='hatch',rig=rigs[mode] as typeof rigs[Mode]
 model.add(rig.root)
 scene.add(model)
 let braking=false
 const step=fixed(()=>{
  const input=read()
  braking=input.brake>0||input.handbrake
  if(mode==='boat')boatStep(car,input)
  else if(car.speed||input.throttle||braking||car.steer||input.steer)car.step(input)
 })
 chase(camera,car,1)
 return {car,model,rigs,get mode(){return mode},use(next:Mode){
  mode=next;car.tune=tunings[next]
  car.kind=mode==='boat'||mode==='bike'?mode:'car'
  car.speed=car.steer=0
  model.remove(rig.root);rig=rigs[mode];model.add(rig.root)
  chase(camera,car,1)
 },update(dt:number){
  step(dt)
  world.update(car.position,car.velocity)
  model.position.copy(car.position)
  model.rotation.y=car.angle
  rig.update(car,dt,braking)
  chase(camera,car,dt,Number(prefs.camera))
 }}
}
export type Player=Awaited<ReturnType<typeof drive>>
