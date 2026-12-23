import * as T from 'three/webgpu'
import {Car} from './car'
import {fixed} from './loop'
import {chase} from './chaseCamera'
import {controls,type DriveInput} from './input'
import type {TileWorld} from '../world/tiles'
import {bike} from './bike'
import {boat} from './boat'
import {boatStep,tunings,type Mode} from './options'
import {tint} from '../render/parked'
import {vehicle} from '../render/driveEffects'
import {prefs} from '../render/quality'
import {walker} from '../render/walker'
import {Foot,type WalkSpace} from './onFoot'
import {orbit} from './orbit'

export async function drive(scene:T.Scene,camera:T.PerspectiveCamera,world:TileWorld,read=controls()){
 const car=new Car(world),model=new T.Group(),human=walker(scene)
 const rigs={hatch:await vehicle('hatch'),sport:await vehicle('sport'),electric:await vehicle('electric'),taxi:await vehicle('taxi'),bike:bike(),boat:boat(prefs)}
 let mode:Mode='hatch',rig=rigs[mode] as typeof rigs[Mode]
 let walking=false,braking=false,pending=false,foot:Foot
 let started=false
 function ready(){
  started=true
  return Promise.all([human.ready(),rigs.bike.ready(),rigs.boat.ready(),rig.ready()])
 }
 const look=orbit(camera,()=>walking&&document.body.dataset.screen==='drive')
 model.add(rig.root)
 scene.add(model)
 const stop:DriveInput={throttle:0,brake:0,steer:0,handbrake:true}
 const step=fixed(()=>{
  const input=read()
  if(walking){
   const yaw=look.rotate(input.pan??0)
   foot.step({forward:input.throttle-input.brake,side:input.side??input.steer,run:!!input.run,jump:input.handbrake},yaw)
   car.velocity.copy(foot.velocity)
   car.angle=foot.facing
   return
  }
  braking=pending||input.brake>0||input.handbrake
  if(mode==='boat'){
   if(pending)car.speed=Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-.184)
   boatStep(car,pending?stop:input)
  }else if(car.speed||input.throttle||braking||car.steer||input.steer)car.step(pending?stop:input)
 })
 chase(camera,car,1)
 return {car,model,rigs,human,ready,get mode(){return mode},get walking(){return walking},get foot(){return foot},
  get pending(){return pending},brakeForExit(active:boolean){pending=active},
  configure(space:WalkSpace){foot=new Foot(car.position,space)},
  beginFoot(p:T.Vector3,yaw=car.angle){
   walking=true;model.visible=pending=false
   car.speed=car.steer=car.vista=0;car.angle=yaw;car.velocity.setScalar(0)
   foot.start(p,yaw);look.start(p,yaw)
   human.update(0,p,yaw,0,true,0,look.update(foot,0))
  },
  use(next:Mode,id=''){
   walking=pending=human.root.visible=false;model.visible=true
   mode=next;car.tune=tunings[next]
   car.kind=mode==='boat'||mode==='bike'?mode:'car'
   car.speed=car.steer=0;car.velocity.setScalar(0)
   model.remove(rig.root);rig=rigs[mode];model.add(rig.root)
   if(car.kind==='car')tint(rig.root,id)
   if(started)void rig.ready().catch(e=>console.warn('Driver unavailable',e))
   chase(camera,car,1)
  },
  update(dt:number){
   step(dt)
   world.update(car.position,car.velocity)
   if(walking){
    human.update(dt,car.position,foot.facing,foot.pace,foot.grounded,foot.vertical,look.update(foot,dt))
   }else{
    model.position.copy(car.position)
    model.rotation.y=car.angle
    rig.update(car,dt,braking)
    chase(camera,car,dt,Number(prefs.camera))
   }
  }
 }
}
export type Player=Awaited<ReturnType<typeof drive>>
