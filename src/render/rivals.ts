import * as T from 'three/webgpu'
import {advance,grid,stageGrid,lineup,type Mode,type Pack} from '../game/pack'
import type {Survey} from '../game/rounds'
import {Car} from '../move/car'
import {vehicle} from './driveEffects'
import {racingPoint} from '../game/pack'

export function rivals(scene:T.Scene,player:Car){
 const w=player.world
 const root=new T.Group()
 root.name='Challengers';root.visible=false;scene.add(root)
 const build=async()=>{
  const kits=await Promise.all(lineup.map(d=>vehicle('sport',d)))
  for(const kit of kits){
   root.add(kit.root)
   await kit.ready()
  }
  return kits
 }
 let rigs:Awaited<ReturnType<typeof build>>=[]
 let ready:ReturnType<typeof build>|undefined
 let group:Pack=[]
 const cars=lineup.map(()=>new Car(w))
 const offsets=lineup.map(()=>0)
 const split=lineup.map(()=>0)
 const labels=lineup.map(()=>new T.Vector3())
 let time=0
 function hide(){root.visible=false}
 async function prepare(s:Survey,mode:Mode,wet:number){
  hide()
  group=grid(s,mode,wet)
  if(!group.length)return
  try{rigs=await(ready??=build())}catch(err){ready=undefined;throw err}
  time=0
  stageGrid(s,group,(x,z,angle,k)=>{
   const h=w.heightAt(x,z),c=Math.cos(angle),v=Math.sin(angle)
   if(player.blocked?.(x,h+.13,z,1.12,1.26))return false
   const {w:half,front,rear}=lineup[k]
   for(const side of [-half,half])for(const axle of [front,rear]){
    if(!drivable(x+side*c+axle*v,z-side*v+axle*c,h))return false
   }
   return true
  })
  for(const a of group){
   const car=cars[a.k]
   car.clearMotion();car.angle=a.angle
   car.position.set(a.x,w.heightAt(a.x,a.z),a.z)
   offsets[a.k]=a.shift;split[a.k]=0
  }
  root.visible=true
 }
 function drivable(dx:number,dz:number,h:number){
  const sample=w.surface(dx,dz,h,true)
  if(Math.abs(sample.y-h)>.29||![0,1,-1,-2].includes(sample.kind))return false
  if(sample.kind===1)return true
  const patch=w.contact(dx,dz,h)
  return !patch||Math.abs(patch.y-h)>.56||![13,14,15,16].includes(patch.finish)
 }
 // Keep the full bodies on the road. In a narrow pass, use the space on
 // the other side of the centre line, or phase out the non-contact opponent.
 function update(s:Survey,elapsed:number,metres:number){
  if(!group.length)return
  const p=player.position
  const dt=Math.max(0,Math.min(.1,elapsed-time))
  if(dt)advance(s,group,dt,elapsed,{metres,x:p.x,z:p.z,speed:player.speed})
  time=Math.max(0,elapsed)
  for(const a of group){
   const {k}=a,car=cars[k],rig=rigs[k],o=rig.root
   const d=Math.hypot(a.x-p.x,a.z-p.z)
   o.visible=false
   if(d>238||elapsed>a.time+.28||!w.readyAt(a))continue
   const point=racingPoint(s,a.metres,a.index)
   const u=Math.cos(a.angle),v=Math.sin(a.angle)
   const width=(x:number,z:number,h:number)=>player.blocked?.(x,h+.13,z,1.12,1.26)
   const base=w.surface(point.x,point.z,car.position.y,true).y
   // Check the outer tyre against actual kerb triangles, including where a
   // wide approach narrows to a single lane on the far side of a junction.
   const fits=(offset:number)=>{
    const x=point.x+offset*u,z=point.z-offset*v
    const outer=offset+Math.sign(offset)*lineup[k].w
    if(width(x,z,base)||!drivable(x,z,base))return false
    const tx=point.x+outer*u,tz=point.z-outer*v
    return drivable(tx,tz,base)
   }
   let goal=a.shift
   if(elapsed>0&&!fits(goal)){
    const inner=Math.sign(goal)*Math.min(Math.abs(goal),1.12)
    goal=fits(inner)?inner:fits(-inner)?-inner:0
   }
   const relX=point.x-p.x,relZ=point.z-p.z
   const longitudinal=relX*v+relZ*u,lateral=relX*u-relZ*v
   if(elapsed>0&&Math.abs(longitudinal)<12&&Math.abs(lateral)<3.9){
    const side=lateral+offsets[k]>=0?1:-1
    const avoid=T.MathUtils.clamp(side*2.65-lateral,-3.11,3.11)
    if(fits(avoid))
     goal=T.MathUtils.lerp(goal,avoid,1-T.MathUtils.smoothstep(Math.abs(longitudinal),5.6,12))
   }
   const prev=offsets[k]
   const shift=dt?T.MathUtils.damp(prev,goal,5.4,dt):goal
   offsets[k]=shift
   const xx=point.x+shift*u,zz=point.z-shift*v
   const floor=w.surface(xx,zz,base,true).y
   const y=Math.abs(floor-base)>.46?base:floor
   const old=car.speed
   car.angle=a.angle-T.MathUtils.clamp(Math.atan2(shift-prev,Math.max(.18,a.speed*dt)),-.184,.184)
   car.position.set(xx,y,zz);car.speed=a.speed
   car.lateral=a.speed*a.speed*a.curve/3
   car.longitudinal=dt?(car.speed-old)/dt:0
   car.steer=T.MathUtils.clamp(a.curve*1.42,-1,1)
   o.position.copy(car.position);o.rotation.y=car.angle
   const close=Math.abs(longitudinal)<4.94&&Math.abs(lateral+shift)<2.08&&Math.abs(y-p.y)<1.6
   const merge=group.some(b=>b.k<k&&rigs[b.k].root.visible&&Math.abs(b.metres-a.metres)<4.92&&Math.abs(shift-offsets[b.k])<2.13)
   if(elapsed>0&&(close||merge))split[k]=.25
   else split[k]=Math.max(0,split[k]-dt)
   labels[k].copy(car.position);labels[k].y+=lineup[k].height+.51
   o.visible=split[k]===0
   if(o.visible)rig.update(car,dt,a.braking)
  }
 }
 return {prepare,update,hide,anchor(k:number){return root.visible&&rigs[k]?.root.visible?labels[k]:null},get group(){return group}}
}
