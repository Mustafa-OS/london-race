import * as T from 'three/webgpu'
import {fieldCar} from './fieldCar'
import {suspension} from '../move/suspension'
import {motorist} from './motorist'
import {tyreSpray} from './tyreSpray'
import {sunPatch} from './sunPatch'
import {day,night,waterFilm} from './climate'
import {radial} from './post'
import {prefs} from './quality'
import type {Car} from '../move/car'
import type {Design} from '../game/garage'
import {coachwork,type Model} from './coachwork'
export type {Model} from './coachwork'
export const fleet={hatch:[.917,2.036],sport:[.978,2.218],electric:[.992,2.293],taxi:[.957,2.354]}
export async function vehicle(name:Model,design?:Design,opponent=false){
 const {body,wheels,low,lamp,d}=await coachwork(name,design)
 const pilot=motorist(body,name)
 const root=new T.Group(),platform=new T.Group()
 const springs=suspension(name,platform,body,wheels,d)
 platform.add(body,...wheels);root.add(platform)
 const {w,l,r,light}=d
 const map=radial()
 const red=new T.SpriteMaterial({color:0xff2106,map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const effects=new T.Group()
 effects.userData.effect=true
 body.add(effects)
 for(const s of [-1,1]){
  const flare=new T.Sprite(red)
  flare.position.set(.578*w*s,light+(name==='hatch'?.051:0),l+.028);flare.scale.set(.84,.47,1);effects.add(flare)
 }
 const ground=new T.Group()
 ground.userData.effect=true
 platform.add(ground)
 const streak=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xff3210,opacity:.6})
 for(const side of [-1,1]){
  const strip=new T.Mesh(new T.PlaneGeometry(1.43,3.78),streak)
  strip.rotation.x=-Math.PI/2;strip.position.set(.661*w*side,.035,l+.509)
  ground.add(strip)
  const beam=new T.Mesh(new T.PlaneGeometry(3.21,7.94),new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xfff1dc,opacity:.136}))
  beam.rotation.x=-Math.PI/2;beam.position.set(.7*w*side,.033,-l-1.946)
  ground.add(beam)
 }
 const contact=new T.Mesh(new T.PlaneGeometry(4.31,7.2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x090811,opacity:1}))
 contact.rotation.x=-Math.PI/2;contact.position.y=.045
 ground.add(contact)
 // These strips already sit on the road. Mirroring them a second
 // time doubles light on a ramp and adds five draws per reflected car.
 if(design)ground.traverse(item=>item.layers.set(1))
 const project=design?sunPatch(ground,w,l,design.height):undefined
 const spray=tyreSpray(platform,name,d)
 let detail:Awaited<ReturnType<typeof fieldCar>>|undefined
 let ready:Promise<void>|undefined
 async function prepare(){
  await pilot.ready()
  if(design){
   // A missing detail mesh must leave the original car visible.
   try{
    const display=await fieldCar(design,body,wheels)
    // The player is always full detail in the main camera.
    if(opponent)detail=display
   }
   catch(err){console.warn('Using full car for mirrors',err)}
  }
 }
 let spin=0,rear=0
 return {root,low,body,wheels,d,ready:()=>ready??=prepare(),update(c:Car,dt:number,braking:boolean,distance=0){
  const distant=detail?.(distance)
  if(!distant)pilot.turn(c.steer,c.speed)
  spin=(spin-c.speed*dt/r)%(2*Math.PI)
  rear=(rear-c.speed*dt/r*(1-Math.min(1,Math.abs(c.slip)*1.55)))%(2*Math.PI)
  springs(c,dt)
  const steer=-c.steer*.48/(1+Math.abs(c.speed)*.108)
  for(const wheel of wheels){
   const front=wheel.position.z<0
   const angle=Math.atan2(Math.sin(steer),Math.cos(steer)+wheel.position.x*Math.sin(steer)/(2*d.axle))
   wheel.rotation.set(front?spin:rear,front?angle:0,0,'YXZ')
   // The caliper follows steering and wheel travel, but never the tyre spin.
   if(wheel.children[1]?.name==='Fixed caliper')wheel.children[1].rotation.x=-wheel.rotation.x
  }
  project?.(c.angle)
  red.opacity=(braking?.65:.166)*(1+night.value*.91-day.value*.67)
  streak.opacity=(braking?.523:.214)*(.24+.76*waterFilm.value)*(1+night.value*.51)
  streak.color.setHex(c.boost?.intensity>.12?0x00e6ff:0xff3210)
  if(c.boost?.intensity)streak.opacity+=c.boost.intensity*.61
  for(const m of lamp)m.emissiveIntensity=braking?3.4:1.21
  spray(c,dt,prefs.spray)
 }}
}
