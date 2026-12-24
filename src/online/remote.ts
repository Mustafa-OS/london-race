import * as T from 'three/webgpu'
import {Car} from '../move/car'
import {garage} from '../game/garage'
import {grid,stageGrid,racingPoint} from '../game/pack'
import type {Survey} from '../game/rounds'
import {vehicle} from '../render/driveEffects'
import {overlap} from '../game/contact'
import {wrap} from '../game/race'
import type {RaceLink} from './link'

// All participants construct the same grid in roster order. The host
// starts at the back. Rematches rotate the entire starting order.
export function remoteCars(parent:T.Group,player:Car){
 const w=player.world
 const slots=Array.from({length:7},()=>({car:new Car(w),label:new T.Vector3(),
  model:-1,id:0,rig:undefined as Awaited<ReturnType<typeof vehicle>>|undefined}))
 async function prepare(s:Survey,link:RaceLink){
  const roster=link.room.drivers
  const all=grid(s,'Club').sort((a,b)=>a.slot-b.slot).slice(0,roster.length-1)
  stageGrid(s,all,(x,z,angle,k)=>{
   const h=w.heightAt(x,z)
   for(const side of [-1,0,1]){
    const a=x+side*Math.cos(angle),b=z-side*Math.sin(angle)
    const road=w.surface(a,b,h,true)
    if(Math.abs(road.y-h)>.29||![0,1,-1,-2].includes(road.kind))return false
   }
   return !w.solid(x,z,1)
  })
  const origin={...grid(s,'Expert')[0],...racingPoint(s,0,0),metres:0,shift:0}
  origin.x=s.at(0)[0];origin.z=s.at(0)[1]
  const formation=[origin,...all]
  const local=roster.findIndex(a=>a.id===link.id)
  const start=formation[local]
  // Swap a staggered start for a level front row wherever the road is wide enough.
  if(roster.length===2){
   const positions=[-1.28,1.28].map(shift=>racingPoint(s,0,0,shift))
   if(positions.every(({x,z})=>{
    const h=w.heightAt(x,z)
    return !w.solid(x,z,1.12)&&!player.blocked?.(x,h+.12,z,1.24,1.3)&&[0,1,-1,-2].includes(w.surface(x,z,h,true).kind)
   }))for(let i=0;i<2;i++)Object.assign(formation[i],positions[i],{metres:0})
  }
  const result=formation.filter((_,i)=>i!==local)
  const peers=roster.filter(a=>a.id!==link.id)
  await Promise.all(result.map(async(a,k)=>{
   const d=peers[k],slot=slots[k],spec=garage[d.car]
   slot.id=d.id;a.k=k;a.name=d.name;a.model=d.car
   if(slot.model!==d.car||!slot.rig){
    const rig=await vehicle('sport',spec,true)
    await rig.ready()
    if(slot.rig)slot.rig.root.removeFromParent()
    slot.rig=rig;slot.model=d.car
   }
   slot.rig.body.traverse(o=>{
    if(o instanceof T.Mesh&&o.material.name==='Paint')o.material.color.set('#'+d.paint)
   })
   const c=slot.car
   c.clearMotion();c.boost.reset(true);c.angle=a.angle
   c.position.set(a.x,w.heightAt(a.x,a.z),a.z)
   parent.add(slot.rig.root);slot.rig.root.visible=true
  }))
  player.position.set(start.x,w.heightAt(start.x,start.z),start.z)
  player.angle=start.angle
  return {result,startIndex:start.index}
 }
 function update(link:RaceLink,group:ReturnType<typeof grid>,dt:number){
  const p=player.position
  for(const a of group){
   const slot=slots[a.k],rig=slot.rig!,c=slot.car,d=link.room.drivers.find(a=>a.id===slot.id)
   if(!d||d.out){rig.root.visible=false;if(!d?.time)a.metres=-1;continue}
   const f=d.pose
   const age=Math.max(0,(link.now-d.stamp)*.001)
   const old=c.speed
   if(f){
    // Predict only a fraction of a second. Never coast through a lost
    // connection, or interpolate across the city after a reset.
    const t=f.finished?0:Math.min(.115,age)
    const x=f.x-Math.sin(f.angle)*f.speed*t,z=f.z-Math.cos(f.angle)*f.speed*t
    const k=Math.hypot(x-c.position.x,z-c.position.z)>4?1:1-Math.exp(-dt*31)
    c.position.x+=(x-c.position.x)*k;c.position.z+=(z-c.position.z)*k
    c.position.y+=(f.y-c.position.y)*k
    c.angle+=wrap(f.angle-c.angle)*k
    c.steer=f.steer;c.speed=f.speed;c.boost.intensity=f.boost?1:0
    a.metres=f.metres;a.time=d.time??Infinity;a.speed=c.speed;a.braking=f.brake;a.plan.active=f.boost
   }
   const {x,y,z}=c.position
   a.x=x;a.z=z;a.angle=c.angle
   const distance=Math.hypot(x-p.x,z-p.z)
   rig.root.visible=distance<258&&w.readyAt({x,z})
   if(!rig.root.visible)continue
   const spec=garage[a.model]
   if(dt&&f&&!f.finished&&age<.32&&link.elapsed>0)player.strikeProps(x,y,z,c.angle,c.speed,spec.w,spec.l)
   if(distance<6&&f&&!f.finished&&age<.32&&link.elapsed>0){
    const hit=overlap({x:p.x,y:p.y,z:p.z,angle:player.angle,w:player.radius+.043,
     l:player.reach+player.radius-.015,speed:player.speed,slip:player.slip},
     {x,y,z,angle:c.angle,w:spec.w,l:spec.l,speed:c.speed})
    if(hit){
     const push=Math.min(.38,hit.depth*.56+.01)
     player.displace(hit.nx*push,hit.nz*push)
     player.speed=hit.playerSpeed
     player.hit(hit.closing,hit.side,'rival',hit.forward)
    }
   }
   c.longitudinal=dt?(c.speed-old)/dt:0
   c.lateral=c.steer*c.speed
   rig.root.position.copy(c.position);rig.root.rotation.y=c.angle
   rig.update(c,dt,!!f?.brake,distance)
   slot.label.set(x,y+spec.height+.49,z)
  }
 }
 return {prepare,update,hide(){for(const a of slots)a.rig?.root.removeFromParent()},
  anchor(k:number){const a=slots[k];return a.rig?.root.visible&&a.rig.root.parent?a.label:null}}
}
