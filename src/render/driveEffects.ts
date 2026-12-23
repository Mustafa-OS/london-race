import * as T from 'three/webgpu'
import {motorist} from './motorist'
import {radial} from './post'
import {prefs} from './quality'
import type {Car} from '../move/car'
import {dimensions,coachwork,type Model} from './coachwork'
export type {Model} from './coachwork'
export const fleet={hatch:[.917,2.036],sport:[.978,2.218],electric:[.992,2.293],taxi:[.957,2.354]}
export async function vehicle(name:Model){
 const {body,wheels,low,lamp}=await coachwork(name)
 const pilot=motorist(body,name)
 const root=new T.Group(),platform=new T.Group()
 platform.add(body,...wheels);root.add(platform)
 const {w,l,r,light}=dimensions[name]
 const map=radial()
 const red=new T.SpriteMaterial({color:0xff2106,map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const effects=new T.Group()
 effects.userData.effect=true
 body.add(effects)
 for(const s of [-1,1]){
  const flare=new T.Sprite(red)
  flare.position.set(.666*w*s,light,l+.071);flare.scale.set(.84,.47,1);effects.add(flare)
 }
 const ground=new T.Group()
 ground.userData.effect=true
 platform.add(ground)
 const streak=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xff3210,opacity:.6})
 for(const side of [-1,1]){
  const strip=new T.Mesh(new T.PlaneGeometry(1.25,4.42),streak)
  strip.rotation.x=-Math.PI/2;strip.position.set(.661*w*side,.046,l+.739)
  ground.add(strip)
  const beam=new T.Mesh(new T.PlaneGeometry(3.21,7.94),new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xfff1dc,opacity:.136}))
  beam.rotation.x=-Math.PI/2;beam.position.set(.7*w*side,.033,-l-1.946)
  ground.add(beam)
 }
 const contact=new T.Mesh(new T.PlaneGeometry(4.31,7.2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x090811,opacity:1}))
 contact.rotation.x=-Math.PI/2;contact.position.y=.045
 ground.add(contact)
 const spray=new T.Group()
 spray.userData.effect=true
 const mist=new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:.116,color:0xc5def0})
 for(let j=0;j<16;j++)spray.add(new T.Sprite(mist))
 root.add(spray)
 let spin=0
 return {root,low,body,wheels,ready:pilot.ready,update(c:Car,dt:number,braking:boolean){
  pilot.turn(c.steer,c.speed)
  spin-=c.speed*dt/r
  for(const wheel of wheels){wheel.rotation.order='YXZ';wheel.rotation.x=spin;wheel.rotation.y=wheel.position.z<0?-c.steer*.48:0}
  body.rotation.z=c.steer*c.speed*.002
  red.opacity=braking?.685:.149
  streak.opacity=braking?.694:.296
  for(const m of lamp)m.emissiveIntensity=braking?3.4:1.21
  spray.visible=prefs.spray&&Math.abs(c.speed)>5
  if(spray.visible)spray.children.forEach((s,i)=>{
   const age=(performance.now()*.002+i/16)%1
   s.position.set((i%2?1:-1)*(.92+age*.27),.17+age*.55,1.35+age*Math.abs(c.speed)*.16)
   s.scale.setScalar(.44+.75*age)
  })
 }}
}
