import * as T from 'three/webgpu'
import {Car} from './car'
import {fixed} from './loop'
import {mouseLook} from './freeLook'
import {chase} from './chaseCamera'
import {tread} from '../render/rubber'
import {controls} from './input'
import type {TileWorld} from '../world/tiles'
import {bike} from './bike'
import {boat} from './boat'
import {vehicle} from '../render/driveEffects'
import {prefs} from '../render/quality'
import {garage,commission,finishOptions,type Design} from '../game/garage'

export async function racer(scene:T.Scene,camera:T.PerspectiveCamera,world:TileWorld,read=controls()){
 const car=new Car(world),model=new T.Group()
 const look=mouseLook(document.querySelector<HTMLCanvasElement>('#game')!,()=>document.body.dataset.screen==='drive')
 const streaks=tread(scene,car)
 let design=garage.find(d=>d.id===localStorage.getItem('lr.chassis'))??garage[0]
 const load=(d:Design)=>vehicle('sport',d)
 const cache=new Map<string,ReturnType<typeof load>>()
 function request(d:Design){
  if(!cache.has(d.id))cache.set(d.id,load(d).catch(e=>{cache.delete(d.id);throw e}))
  return cache.get(d.id)!
 }
 // The street fleet supplies parked and moving scenery. It has its own
 // materials so a change to player paint cannot affect city traffic.
 const [hatch,sport,electric,taxi,first]=await Promise.all([vehicle('hatch'),vehicle('sport'),vehicle('electric'),vehicle('taxi'),request(design)])
 const rigs={hatch,sport,electric,taxi,bike:bike(),boat:boat(prefs)}
 let rig=first,requestId=0,wet=0,colour=design.paint
 let view=0
 let braking=false,started=false,pan=0,rear=false
 function ready(){
  started=true
  return rig.ready()
 }
 const step=fixed(()=>{
  const input=read()
  pan=input.look??0;rear=!!input.rear
  braking=input.brake>0||input.handbrake
  if(car.speed||input.throttle||input.boost||car.throttle||braking||car.steer||input.steer||car.longitudinal||car.lateral)car.step(input)
 })
 function restart(){
  look.reset()
  pan=0;rear=braking=false
  car.clearMotion()
  car.tune=commission(design,wet)
  car.radius=design.w-.043
  car.reach=design.l-car.radius+.015
  rig.update(car,0,false)
  chase(camera,car,1,1,0,false,true,view)
 }
 function paint(hex:string){
  colour=finishOptions.includes(hex)?hex:design.paint
  rig.body.traverse(o=>{
   if(o instanceof T.Mesh&&o.material.name==='Paint'){
    o.material.color.set('#'+colour)
    o.material.roughness=.193
    o.material.clearcoatRoughness=.059
    o.material.clearcoatNormalScale.setScalar(.079)
   }
  })
 }
 function install(d:Design,kit:typeof rig){
  design=d;rig=kit
  model.clear();model.add(rig.root)
  paint(localStorage.getItem('lr.colour.'+design.id)??design.paint)
  restart()
  if(started)void ready().catch(e=>console.warn('Driver unavailable',e))
 }
 async function select(d:Design){
  const id=++requestId,kit=await request(d)
  if(id!==requestId)return false
  install(d,kit)
  return true
 }
 function save(){
  localStorage.setItem('lr.chassis',design.id)
  localStorage.setItem('lr.colour.'+design.id,colour)
 }
 scene.add(model)
 install(design,first)
 return {car,model,rigs,ready,select,paint,save,restart,
  get mode(){return design.exhaust==='none'?'electric' as const:'sport' as const},
  get wet(){return wet},get design(){return design},get colour(){return colour},get braking(){return braking},
  resetLook:look.reset,get gaze(){return look.pose},
  cameraView(){look.reset();view=(view+1)%4;return ['Chase','High chase','Bonnet','Bumper'][view]},
  grip(value:number){
   if(Math.abs(value-wet)<.001)return
   wet=value;car.tune=commission(design,wet)
  },
  update(dt:number,gridTime?:number){
   step(dt)
   world.update(car.position,car.velocity)
   model.position.copy(car.position)
   model.rotation.y=car.angle
   rig.update(car,dt,braking)
   streaks(design,dt)
   chase(camera,car,dt,Number(prefs.camera),pan,rear,true,view,gridTime,look.update(gridTime!==undefined?1/60:dt))
  }
 }
}
export type Racer=Awaited<ReturnType<typeof racer>>
