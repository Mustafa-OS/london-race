import * as T from 'three/webgpu'
import {remoteCars} from '../online/remote'
import type {RaceLink} from '../online/link'
import {direction,wrap} from '../game/race'
import {overlap} from '../game/contact'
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
  const kits=await Promise.all(lineup.map(d=>vehicle('sport',d,true)))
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
 const labels=lineup.map(()=>new T.Vector3())
 const remote=remoteCars(root,player)
 let session:RaceLink|undefined
 let time=0
 let narrow=new Int8Array(0)
 // Cache route samples only after their collision tiles have arrived.
 // Early braking through gates also prevents a queue behind the player
 // from pushing them into pillars while they are steering out.
 function narrowAhead(s:Survey,i:number){
  for(let j=Math.max(0,i-5);j<Math.min(s.last,i+47);j+=2){
   if(narrow[j]===1)return Math.max(0,j-i)
   if(narrow[j]===-1)continue
   const p=s.at(j),a=s.at(j-5),b=s.at(j+5)
   if(Math.abs(wrap(direction(p,b)-direction(a,p)))>.62){
    narrow[j]=1
    return Math.max(0,j-i)
   }
   const [x,z]=p
   if(!w.readyAt({x,z}))continue
   const angle=direction(a,b),dx=Math.cos(angle)*1.34,dz=-Math.sin(angle)*1.34
   const y=w.heightAt(x,z)+.14
   if(player.blocked?.(x+dx,y,z+dz,1.1,1.26)||player.blocked?.(x-dx,y,z-dz,1.1,1.26)){
    narrow[j]=1
    return Math.max(0,j-i)
   }
   narrow[j]=-1
  }
  return Infinity
 }
 function hide(){root.visible=false}
 async function prepare(s:Survey,mode:Mode,wet:number,connection?:RaceLink){
  hide()
  session=connection;time=0;narrow=new Int8Array(s.last+1)
  remote.hide()
  if(session){
   for(const rig of rigs)rig.root.visible=false
   const {result,startIndex}=await remote.prepare(s,session)
   group=result;root.visible=true;return startIndex
  }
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
   offsets[a.k]=a.shift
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
 // Keep actual race and rendering coordinates together, including any
 // longitudinal or lateral displacement from a contact.
 function shiftBody(s:Survey,a:Pack[number],dx:number,dz:number){
  const u=Math.cos(a.angle),v=Math.sin(a.angle)
  a.metres=T.MathUtils.clamp(a.metres-dx*v-dz*u,0,s.total-.001)
  a.shift=T.MathUtils.clamp(offsets[a.k]+dx*u-dz*v,-3.25,3.25)
  offsets[a.k]=a.shift
  Object.assign(a,racingPoint(s,a.metres,a.index,a.shift))
 }
 function contact(s:Survey,a:Pack[number],y:number){
  const p=player.position
  const body=(b:Pack[number],y:number)=>({x:b.x,y,z:b.z,angle:b.angle,speed:b.speed,w:lineup[b.k].w,l:lineup[b.k].l})
  // A slower car at a lane merge keeps its space. Queue behind it when
  // there is no passing lane. Prevent swapping positions through a bumper.
  for(const b of group){
   if(b===a||b.time<Infinity||b.metres<a.metres||b.metres-a.metres>7)continue
   const hit=overlap(body(a,y),body(b,y))
   if(!hit)continue
   const normal=hit.nx*Math.sin(a.angle)+hit.nz*Math.cos(a.angle)
   if(normal>.55){
    shiftBody(s,a,hit.nx*(hit.depth+.02),hit.nz*(hit.depth+.02))
    a.speed=Math.min(a.speed,b.speed)
   }else{
    const dir=offsets[a.k]>=offsets[b.k]?1:-1
    const offset=dir*(hit.depth+.03)
    shiftBody(s,a,offset*Math.cos(a.angle),-offset*Math.sin(a.angle))
   }
  }
  const hit=overlap({x:p.x,y:p.y,z:p.z,w:player.radius+.043,l:player.radius+player.reach-.015,
   angle:player.angle,speed:player.speed,slip:player.slip},body(a,y))
  if(!hit)return
  const {nx,nz,depth,closing,side}=hit
  const d=depth+.017,share=Math.min(.48,d*.44)
  const give=player.displace(nx*share,nz*share)?share:0
  shiftBody(s,a,-nx*(d-give),-nz*(d-give))
  player.hit(closing,side,'rival',hit.forward)
  player.speed=hit.playerSpeed
  a.speed=hit.rivalSpeed
  if(closing>1.2){
   player.slip=T.MathUtils.clamp(player.slip-side*Math.min(.18,closing*.022),-.85,.85)
   player.velocity.set(-Math.sin(player.angle+player.slip)*player.speed,0,-Math.cos(player.angle+player.slip)*player.speed)
  }
 }
 function update(s:Survey,elapsed:number,metres:number){
  if(!group.length)return
  const p=player.position
  const dt=Math.max(0,Math.min(.1,elapsed-time))
  if(session){
   remote.update(session,group,dt)
   time=Math.max(0,elapsed)
   return
  }
  if(dt)advance(s,group,dt,elapsed,{metres,x:p.x,z:p.z,speed:player.speed},i=>narrowAhead(s,i))
  time=Math.max(0,elapsed)
  for(const a of group){
   const {k}=a,car=cars[k],rig=rigs[k],o=rig.root
   const d=Math.hypot(a.x-p.x,a.z-p.z)
   o.visible=false
   if(d>238||!w.readyAt(a))continue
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
   if(elapsed>0&&narrowAhead(s,a.index)>14&&longitudinal>4.8&&longitudinal<a.plan.looking&&Math.abs(lateral)<3.9){
    // A pursuing rival can search for a pass. The car being overtaken
    // holds its line, leaving braking and steering to the driver.
    const side=a.plan.pass||(lateral+offsets[k]>=0?1:-1)
    const avoid=T.MathUtils.clamp(side*2.25-lateral,-2.8,2.8)
    if(fits(avoid))goal=T.MathUtils.lerp(goal,avoid,1-T.MathUtils.smoothstep(longitudinal,6,a.plan.looking))
   }
   const prev=offsets[k]
   const shift=dt?prev+T.MathUtils.clamp(goal-prev,-dt*3.6,dt*3.6):goal
   offsets[k]=shift
   // Cars through the flag run on and slow down beyond the line.
   const runout=a.time===Infinity?0:Math.max(0,elapsed-a.time)
   const roll=a.speed*(1-Math.exp(-runout*.53))/.53
   const xx=point.x+shift*u-v*roll,zz=point.z-shift*v-u*roll
   const floor=w.surface(xx,zz,base,true).y
   const y=Math.abs(floor-base)>.46?base:floor
   a.x=xx;a.z=zz
   if(dt&&elapsed>0&&a.time===Infinity){
    contact(s,a,y)
    if(player.strikeProps(a.x,y,a.z,a.angle,a.speed,lineup[k].w,lineup[k].l))a.speed*=.985
   }
   const old=car.speed
   car.angle=a.angle-T.MathUtils.clamp(Math.atan2(shift-prev,Math.max(.18,a.speed*dt)),-.184,.184)
   car.position.set(a.x,y,a.z);car.speed=a.speed*Math.exp(-runout*.53)
   car.boost.active=a.plan.active
   car.boost.intensity+=(Number(a.plan.active)-car.boost.intensity)*(1-Math.exp(-dt*13))
   car.lateral=a.speed*a.speed*a.curve/3
   car.longitudinal=dt?(car.speed-old)/dt:0
   car.steer=T.MathUtils.clamp(a.curve*1.42,-1,1)
   o.position.copy(car.position);o.rotation.y=car.angle
   labels[k].copy(car.position);labels[k].y+=lineup[k].height+.51
   o.visible=true
   rig.update(car,dt,a.braking,d)
  }
 }
 return {prepare,update,hide,paint(k:number){return session?session.room.drivers.filter(d=>d.id!==session!.id)[k]?.paint:lineup[k].paint},
  anchor(k:number){if(session)return root.visible?remote.anchor(k):null
  return root.visible&&rigs[k]?.root.visible?labels[k]:null},get group(){return group}}
}
