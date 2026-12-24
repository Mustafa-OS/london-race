import * as T from 'three/webgpu'
import {approach} from '../world/ramps'
import {bridge,bridgeLevel,deck,towerCoords} from '../world/tiles'
import {dimensions,type Model} from '../render/coachwork'
import type {Car} from './car'

const {abs,atan2,cos,sin}=Math
const {clamp}=T.MathUtils

// A road centreline can be several centimetres above the patched asphalt.
// Project each tyre onto the rendered surface at the same level as the car.
export function roadLevel(c:Car,lateral:number,longitudinal:number){
 const a=cos(c.angle),b=sin(c.angle),p=c.position
 const x=p.x+a*lateral+b*longitudinal,z=p.z-b*lateral+a*longitudinal
 const race=c.world.raceDeck?.(x,z)
 if(race&&race.d<4.5&&abs(race.y-p.y)<.76)return race.y
 if(bridge(x,z)&&abs(deck(x)-p.y)<.66)return bridgeLevel(x,z)
 // Approach slabs sit over the original embankment triangles.
 // A wheel on the ramp must never snap to the service road below.
 const {u,s}=towerCoords(x,z)
 const slab=approach(x,z,u,s,p.y)
 if(slab!==undefined&&abs(slab-p.y)<.48)return slab
 const contact=c.world.contact?.(x,z,p.y)
 if(contact&&abs(contact.y-p.y)<.59)return contact.y
 const y=c.world.surface(x,z,p.y).y
 return abs(y-p.y)<.48?y:p.y
}

export function bikeGrade(c:Car,root:T.Group){
 const front=roadLevel(c,0,-.586),rear=roadLevel(c,0,.586)
 root.rotation.order='XYZ'
 root.rotation.x=clamp(atan2(front-rear,1.172),-.32,.32)
 root.position.y=.5*(front+rear)-c.position.y
}

// Damped oscillator with bounded substeps for the heave, pitch and roll modes.
// Keeping the suspension on a separate parent preserves the wheel contact plane.
class Spring{
 value=0
 speed=0
 tick(goal:number,dt:number,frequency:number,reset:boolean){
  if(reset){this.value=goal;this.speed=0;return goal}
  const steps=Math.ceil(Math.min(dt,.1)*180),h=Math.min(dt,.1)/(steps||1)
  for(let i=0;i<steps;i++){
   this.speed+=((goal-this.value)*frequency-1.281*this.speed)*frequency*h
   this.value+=this.speed*h
  }
  return this.value
 }
}

export function suspension(mode:Model,platform:T.Group,body:T.Group,axles:T.Group[],d=dimensions[mode]){
 const track=d.w-.131
 const pitch=new Spring(),roll=new Spring(),heave=new Spring()
 const stiffness={sport:21,hatch:16,taxi:13,electric:14}[mode]
 const last=new T.Vector3(Infinity,0,0)
 const floor=new Float64Array(axles.length)
 let average=0
 platform.name='Suspension'
 platform.rotation.order='XYZ'
 for(const o of axles)o.userData.radius=d.r
 return (c:Car,dt:number)=>{
  const reset=last.distanceToSquared(c.position)>25||dt<=0
  let height=0,rise=0,bank=0
  for(let i=0;i<axles.length;i++){
   const {x,z}=axles[i].position
   const y=floor[i]=roadLevel(c,x,z)
   height+=y*.25
   rise-=Math.sign(z)*y*.25
   bank+=Math.sign(x)*y*.25
  }
  const a=clamp(atan2(rise,d.axle),-.29,.29),b=clamp(atan2(bank,track),-.218,.218)
  platform.rotation.set(a,0,b)
  platform.position.y=height-c.position.y
  for(let i=0;i<axles.length;i++){
   const o=axles[i]
   const {x,z}=o.position
   const compression=(floor[i]-height+z*sin(a))/cos(a)-x*sin(b)
   o.position.y=d.r+clamp(compression/cos(b),-.094,.054)
  }
  const factor=16/stiffness
  const dive=clamp(c.longitudinal*.00189*factor,-.026,.024)
  const tilt=clamp(c.lateral*.00208*factor,-.043,.043)
  const weight=clamp(abs(c.speed)/8,0,1)
  body.rotation.x=clamp(pitch.tick(dive*weight,dt,stiffness,reset),-.031,.031)
  body.rotation.z=clamp(roll.tick(tilt*weight,dt,stiffness*.921,reset),-.049,.049)
  const dz=height-average
  if(!reset)heave.value-=clamp(dz*.41,-.037,.037)
  body.position.y=clamp(heave.tick(0,dt,stiffness*1.25,reset),-.026,.043)
  last.copy(c.position);average=height
 }
}
