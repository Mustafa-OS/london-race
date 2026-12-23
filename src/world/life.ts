import * as T from 'three/webgpu'
import type {Point} from './tiles'
import type {Player} from '../move/drive'
import type {Parking} from './parking'
import type {traffic} from './traffic'
import {readLanes} from './laneGraph'
import {flow} from './lanes'
import {pedestrians} from './pedestrians'
import {riverLife} from './riverLife'
import {motorPool} from '../render/motorPool'

export function neighbourhood(scene:T.Scene,player:Player,bus:Awaited<ReturnType<typeof traffic>>,parking:Parking,camera:T.PerspectiveCamera){
 const c=player.car,w=c.world,still=new T.Vector3()
 const pedestriansOnStreet=pedestrians(scene,w,player.foot.space.blocked)
 const river=riverLife(scene,w)
 const motors=motorPool(scene,player,bus.bus,camera,true)
 let lanes:ReturnType<typeof flow>|undefined
 let promise:Promise<void>|undefined
 let clock=0
 async function load(){
  const [net]=await Promise.all([readLanes(w.places.signals??[]),motors.ready(),river.ready(),pedestriansOnStreet.ready()])
  lanes=flow(net,w)
  const crowd=scene.getObjectByName('Pedestrians')
  // Footfall decals lie on the reflecting plane. Only the nearest
  // bodies project a distinct shape in broken water.
  crowd?.traverse(o=>{if(o.name==='Footfalls'||o.name==='Passing crowd')o.layers.set(1)})
 }
 const fixed=player.foot.space.blocked
 // Shared obstacle queries also keep the door and the first step out
 // of a moving lane. Only kerbside stock is eligible for interaction.
 player.foot.space.blocked=c.blocked=(x,y,z,r,h,id)=>{
  if(fixed(x,y,z,r,h,id))return true
  if(lanes)for(const a of lanes.cars){
   const u=x-a.x,v=z-a.z
   if(Math.abs(u)>9||Math.abs(v)>9||y>a.y+(a.mode==='bus'?4.44:a.mode==='van'?2.41:a.mode==='taxi'?2.02:1.73)||y+h<a.y)continue
   const f=Math.max(0,Math.abs(u*a.dx+v*a.dz)-a.length)
   const l=Math.max(0,Math.abs(u*a.dz-v*a.dx)-a.half)
   if(f*f+l*l<r*r)return true
  }
  return false
 }
 function reset(path?:Point[]){
  accumulated=0
  lanes?.reset(path)
  bus.reset()
 }
 function samples(){
  const objects=motors.samples()
  for(const id of ['River traffic','Pedestrians']){
   const set=scene.getObjectByName(id)
   if(set)objects.push(set)
  }
  return objects
 }
 let accumulated=0
 function update(dt:number,seconds:number,eye?:T.Vector3){
  if(!lanes)return
  clock=seconds
  // Keep the same 60 Hz step as the player, independent of display rate.
  accumulated+=dt
  if(dt>0&&accumulated<1/60-.0005)return
  if(dt>0){dt=Math.max(1,Math.floor(accumulated*60+.03))/60;accumulated-=dt}
  bus.bus.visible=false
  const pos=eye??c.position,v=eye?still:c.velocity
  const walking=player.walking||!!eye
  const rows=lanes.update(pos,v,c.angle,walking?'foot':c.kind,dt,seconds,parking.nearby,pedestriansOnStreet.agents)
  motors.update(rows,pos,dt)
  pedestriansOnStreet.update(pos,v,dt,seconds,rows,walking?undefined:player.mode,c.angle)
  river.update(pos,v,dt,seconds)
 }
 return {ready:()=>promise??=load(),update,reset,samples,open(){lanes?.open()},get seconds(){return clock},get cars(){return lanes?.cars??[]},people:pedestriansOnStreet.agents}
}
