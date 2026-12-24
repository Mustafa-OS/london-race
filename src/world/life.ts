import * as T from 'three/webgpu'
import type {Point} from './tiles'
import type {Racer} from '../move/racer'
import type {Parking} from './parking'
import type {traffic} from './traffic'
import {readLanes} from './laneGraph'
import {flow} from './lanes'
import {pedestrians} from './pedestrians'
import {riverLife} from './riverLife'
import {motorPool} from '../render/motorPool'

export function neighbourhood(scene:T.Scene,player:Racer,bus:Awaited<ReturnType<typeof traffic>>,parking:Parking,camera:T.PerspectiveCamera){
 const c=player.car,w=c.world,still=new T.Vector3()
 const fixed=c.blocked!
 const pedestriansOnStreet=pedestrians(scene,w,fixed)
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
 c.blocked=(x,y,z,r,h,id,contacts)=>{
  if(fixed(x,y,z,r,h,id,contacts))return true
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
  const margin=parking.reserve(path)
  lanes?.reset(path)
  pedestriansOnStreet.closeCourse(margin)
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
 // Avoid uploading the entire road fleet, every animated costume
 // and the river in one frame when the streaming workers complete.
 let opening=0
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
  const walking=!!eye
  const rows=lanes.update(pos,v,c.angle,walking?'foot':c.kind,dt,seconds,parking.nearby,pedestriansOnStreet.agents)
  motors.update(rows,pos,dt)
  if(eye||opening>=1)pedestriansOnStreet.update(pos,v,dt,seconds,rows,walking?undefined:player.mode,c.angle)
  if(eye||opening>=2)river.update(pos,v,dt,seconds)
  if(opening<2)opening++
 }
 return {ready:()=>promise??=load(),update,reset,samples,open(){parking.reserve();lanes?.open();pedestriansOnStreet.closeCourse()},get seconds(){return clock},get cars(){return lanes?.cars??[]},people:pedestriansOnStreet.agents}
}
