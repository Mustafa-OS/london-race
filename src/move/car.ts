import type {Fixture} from '../world/breakaways'
import {Boost} from '../game/boost'
import {Vector3} from 'three/webgpu'
import {guardSpeed,inside,bridge,type TileWorld} from '../world/tiles'
import type {Blocked} from './onFoot'
import type {DriveInput} from './input'
export interface Vehicle{
 kind:'car'|'bike'|'boat'
 step(input:DriveInput):void
 position:Vector3
 speed:number
 reset():void
}
export const CAR_TUNING={max:30,reverse:7,accel:8.7,brake:13,coast:1.7,grass:4,turn:1.84,response:.14,bounce:.32,slide:1.5}
export class Car implements Vehicle{
 kind:Vehicle['kind']='car'
 speed=0
 steer=0
 // Slip angle is the difference between direction of travel and heading.
 slip=0
 longitudinal=0
 lateral=0
 throttle=0
 boost=new Boost()
 impact={id:0,strength:0,time:-Infinity,forward:1,side:0,source:'wall'}
 hit(speed:number,side:number,source:'rival'|'wall',forward=this.speed>=0?1:-1){
  const time=performance.now()
  if(speed<1.4||time-this.impact.time<180&&speed<this.impact.strength*20)return
  this.impact={id:this.impact.id+1,time,side,strength:Math.min(1,speed/14),forward,source}
 }
 // Only resolve a contact into free space. When boxed in the opponent
 // must yield instead of shoving the player through a building or rail.
 displace(dx:number,dz:number){
  const w=this.world,p=this.position,x=p.x+dx,z=p.z+dz
  if(!w.readyAt({x,z})||w.solid(x,z,1)||this.obstacle(x,p.y,z,this.angle))return false
  const {y,kind}=w.surface(x,z,p.y,true)
  if(kind===3||Math.abs(y-p.y)>.35||kind!==1&&w.wet(x,z)||
     bridge(x,z)&&Math.abs(z+11.8-.019*(x+35))>11.6)return false
  p.set(x,y,z)
  return true
 }
 private reverseHold=0
 clearMotion(){
  this.reverseHold=this.slip=this.longitudinal=this.lateral=this.throttle=this.speed=this.steer=0
  this.velocity.setScalar(0)
 }
 angle=Math.PI/2-.019
 position=new Vector3(45,9.77,-7)
 velocity=new Vector3()
 tune={...CAR_TUNING}
 falls=0
 vista=0
 constructor(public world:TileWorld){}
 blocked?:Blocked
 radius=.874
 reach=1.177
 private contacts=new Set<Fixture>()
 // Rival bodies use the same clearance grid. Never apply another
 // driver's impulse to the local player or trigger the player's hit cue.
 strikeProps(x:number,y:number,z:number,angle:number,speed:number,halfWidth:number,length:number){
  if(!this.blocked||Math.abs(speed)<.1)return false
  const dx=-Math.sin(angle)*Math.sign(speed),dz=-Math.cos(angle)*Math.sign(speed)
  const r=halfWidth-.043,reach=length-r
  this.contacts.clear()
  for(let i=-1;i<=1;i++){
   this.blocked(x+dx*i*reach,y+.106,z+dz*i*reach,r,1.262,undefined,this.contacts)
  }
  let struck=false
  for(const prop of this.contacts){
   if(this.world.damage.strike(prop,dx,dz,Math.abs(speed)))struck=true
  }
  this.contacts.clear()
  return struck
 }
 private obstacle(x:number,y:number,z:number,oldAngle:number,contacts?:Set<Fixture>){
  const occupied=this.blocked
  if(!occupied)return false
  const bicycle=this.kind==='bike',r=bicycle?.225:this.radius,extent=bicycle?.586:this.reach
  const h=bicycle?1.649:1.262
  // Use three overlapping body samples. If a bay is tight at pickup, let
  // an overlapping end pull away without waiving clearance at the other end.
  for(let end=-1;end<=1;end++){
   const d=end*extent
   if(!occupied(x+d*Math.sin(this.angle),y+.106,z+d*Math.cos(this.angle),r,h,undefined,contacts))continue
   const p=this.position
   if(!occupied(p.x+d*Math.sin(oldAngle),p.y+.106,p.z+d*Math.cos(oldAngle),r,h,undefined,contacts))return true
  }
  return false
 }
 reset(){this.position.copy(this.world.safeSpotNear(this.position.x,this.position.z));this.clearMotion()}
 step(input:DriveInput){
  const {world:w,tune:t,position:p}=this
  const dt=1/60
  const slow=(amount:number)=>Math.sign(this.speed)*Math.max(0,Math.abs(this.speed)-dt*amount)
  const v0=this.speed,oldAngle=this.angle
  const car=this.kind==='car'
  const torque=this.boost.step(car&&!!input.boost&&(input.throttle>0||this.boost.race)&&!input.brake&&!input.handbrake,v0)
  const throttle=this.boost.active?1:input.throttle
  const lock=car&&input.handbrake&&v0>4
  this.throttle=throttle
  if(!input.brake)this.reverseHold=0
  // At a stop allow time to release the service brake before backing up.
  if(input.handbrake){
   const braking=lock&&input.throttle?.36:.75
   this.speed=slow(t.brake*braking)
  }else if(input.brake){
   if(this.speed>0){
    this.speed=slow(t.brake*input.brake)
    if(this.speed===0)this.reverseHold=12
   }else if(this.reverseHold)this.reverseHold--
   else this.speed=Math.max(-t.reverse,this.speed-input.brake*t.accel*dt*.6)
  }else if(throttle){
   const limit=this.boost.ceiling(t.max)
   this.speed=v0<0?slow(t.brake*throttle):v0>limit?Math.max(limit,slow(4.4)):
    Math.min(limit,this.speed+dt*torque*t.accel*(1-.55*Math.abs(this.speed)/t.max)*throttle)
  }else this.speed=slow(t.coast)
  // Variable-ratio steering. On a slow hairpin or a linked pair of
  // junctions, unwind lock promptly before applying the opposite lock.
  // The high-speed steering ratio and small steering inputs stay intact.
  const tight=car?Math.min(1,Math.max(0,(13-Math.abs(this.speed))/8)):0
  const reversal=this.steer*input.steer<0
  this.steer+=(input.steer-this.steer)*Math.min(1,t.response*(1+tight*(reversal?1.15:.32)))
  const ratio=1+.42*tight*this.steer*this.steer
  const yaw=dt*t.turn*this.steer*ratio*Math.tanh(this.speed/5)/(1+Math.abs(this.speed)*.027)
  const spin=yaw*(lock?1+(t.slide-1)*Math.min(1,(v0-4)*.16):1)
  this.angle-=spin
  // The locked rear tyres can slew out while the mass keeps moving along
  // the previous tangent. Unwind more quickly under countersteer.
  const old=this.slip
  if(lock){
   const max=Math.min(.85,(v0-4)*.064)*(.64+.18*t.slide)
   this.slip=Math.max(-max,Math.min(max,(old+spin)*Math.exp(-dt*.78)))
  }else if(old){
   const k=old*this.steer<0?11:5.7
   this.slip=Math.abs(old)<.0001||this.speed<1?0:old*Math.exp(-dt*k)
  }
  if(this.slip)this.speed=slow(3.8*Math.abs(this.slip))
  this.longitudinal=(this.speed-v0)/dt
  this.lateral=(spin+old-this.slip)*this.speed/dt
  const dx=-Math.sin(this.angle+this.slip),dz=-Math.cos(this.angle+this.slip)
  const ready=w.readyAt({x:p.x+dx*this.speed*.65,z:p.z+dz*this.speed*.65})
  this.speed=guardSpeed(this.speed,ready)
  this.velocity.set(dx*this.speed,0,dz*this.speed)
  const x=p.x+this.velocity.x*dt,z=p.z+this.velocity.z*dt
  if(!w.readyAt({x,z})){this.clearMotion();return}
  const {kind,y}=w.surface(x,z,p.y)
  const span=bridge(x,z)
  this.contacts.clear()
  if(span&&Math.abs(z+11.8-.019*(x+35))>11.6||!span&&w.solid(x,z,this.kind==='car'?1:.4)||this.kind==='car'&&kind===3||this.obstacle(x,y,z,oldAngle,car&&Math.abs(this.speed)>.01?this.contacts:undefined)){
   if(car)this.hit(Math.abs(this.speed),this.steer,'wall')
   this.angle=oldAngle
   this.speed=Math.max(-t.reverse,-this.speed*t.bounce)
   this.slip=0
   this.velocity.setScalar(0)
   return
  }
  if(kind!==1&&kind!==3&&w.wet(x,z)){this.falls++;this.reset();return}
  if(kind===9&&this.kind==='car'&&Math.abs(this.speed)>t.grass&&w.places.parks.some(poly=>inside(x,z,poly)))this.speed=slow(26)
  // Only commit a hit once the entire movement was accepted. A blocked
  // camera, parked car, AI line check or rejected wall step cannot break props.
  if(this.contacts.size){
   const sign=Math.sign(this.speed),v=Math.abs(this.speed)
   for(const prop of this.contacts){
    if(!w.damage.strike(prop,dx*sign,dz*sign,v))continue
    const side=(prop.x-p.x)*Math.cos(this.angle)-(prop.z-p.z)*Math.sin(this.angle)
    this.hit(v*.43,Math.sign(side),'wall')
   }
   this.speed*=.985
   this.velocity.multiplyScalar(.985)
   this.contacts.clear()
  }
  p.set(x,y,z)
 }
}
