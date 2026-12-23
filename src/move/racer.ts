import * as T from 'three/webgpu'
import {Car} from './car'
import {fixed} from './loop'
import {chase} from './chaseCamera'
import {controls,type DriveInput} from './input'
import type {TileWorld} from '../world/tiles'
import {bike} from './bike'
import {boat} from './boat'
import {tunings} from './options'
import {dimensions,type Model} from '../render/coachwork'
import {vehicle} from '../render/driveEffects'
import {prefs} from '../render/quality'

export async function racer(scene:T.Scene,camera:T.PerspectiveCamera,world:TileWorld,read=controls()){
 const car=new Car(world),model=new T.Group()
 // The street fleet supplies parked and moving scenery. None of the
 // bicycles, ferries or pedestrians can take over the driving inputs.
 const [hatch,sport,electric,taxi]=await Promise.all((['hatch','sport','electric','taxi'] as const).map(v=>vehicle(v)))
 const rigs={hatch,sport,electric,taxi,bike:bike(),boat:boat(prefs)}
 let mode:Model='sport',rig=rigs.sport
 let braking=false,started=false,pan=0,rear=false
 function ready(){
  started=true
  return rig.ready()
 }
 const step=fixed(()=>{
  const input=read()
  pan=input.look??0;rear=!!input.rear
  braking=input.brake>0||input.handbrake
  if(car.speed||input.throttle||braking||car.steer||input.steer||car.longitudinal||car.lateral)car.step(input)
 })
 function use(next:Model){
  pan=0;rear=braking=false
  mode=next;car.tune=tunings[next]
  car.clearMotion()
  model.clear();rig=rigs[mode];model.add(rig.root)
  car.radius=dimensions[next].w-.043
  car.reach=dimensions[next].l-car.radius+.015
  if(started)void rig.ready().catch(e=>console.warn('Driver unavailable',e))
  rig.update(car,0,false)
  chase(camera,car,1,1,0,false,true)
 }
 scene.add(model)
 use(mode)
 return {car,model,rigs,ready,use,get mode(){return mode},get braking(){return braking},
  update(dt:number){
   step(dt)
   world.update(car.position,car.velocity)
   model.position.copy(car.position)
   model.rotation.y=car.angle
   rig.update(car,dt,braking)
   chase(camera,car,dt,Number(prefs.camera),pan,rear,true)
  }
 }
}
export type Racer=Awaited<ReturnType<typeof racer>>
