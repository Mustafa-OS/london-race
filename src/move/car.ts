import {Vector3} from 'three/webgpu'
import {guardSpeed,inside,bridge,type TileWorld} from '../world/tiles'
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
 angle=Math.PI/2-.019
 position=new Vector3(45,9.77,-7)
 velocity=new Vector3()
 tune={...CAR_TUNING}
 falls=0
 vista=0
 constructor(public world:TileWorld){}
 reset(){this.position.copy(this.world.safeSpotNear(this.position.x,this.position.z));this.speed=0;this.velocity.setScalar(0)}
 step(input:DriveInput){
  const {world:w,tune:t,position:p}=this
  const dt=1/60
  const slow=(amount:number)=>Math.sign(this.speed)*Math.max(0,Math.abs(this.speed)-dt*amount)
  if(input.handbrake)this.speed=slow(t.brake*.75)
  else if(input.brake)this.speed=this.speed>0?slow(t.brake*input.brake):Math.max(-t.reverse,this.speed-input.brake*t.accel*dt*.6)
  else if(input.throttle)this.speed=Math.min(t.max,this.speed+dt*t.accel*(1-.55*Math.abs(this.speed)/t.max)*input.throttle)
  else this.speed=slow(t.coast)
  this.steer+=(input.steer-this.steer)*t.response
  this.angle-=dt*t.turn*this.steer*Math.tanh(this.speed/5)/(1+Math.abs(this.speed)*.027)*(input.handbrake?t.slide:1)
  const dx=-Math.sin(this.angle),dz=-Math.cos(this.angle)
  const ready=w.readyAt({x:p.x+dx*this.speed*.65,z:p.z+dz*this.speed*.65})
  this.speed=guardSpeed(this.speed,ready)
  this.velocity.set(dx*this.speed,0,dz*this.speed)
  const x=p.x+this.velocity.x*dt,z=p.z+this.velocity.z*dt
  if(!w.readyAt({x,z})){this.speed=0;return}
  const {kind,y}=w.surface(x,z,p.y)
  const span=bridge(x,z)
  if(span&&Math.abs(z+11.8-.019*(x+35))>11.6||!span&&w.solid(x,z,this.kind==='car'?1:.4)||this.kind==='car'&&kind===3){
   this.speed*=-t.bounce
   return
  }
  if(kind!==1&&kind!==3&&w.wet(x,z)){this.falls++;this.reset();return}
  if(kind===9&&this.kind==='car'&&Math.abs(this.speed)>t.grass&&w.places.parks.some(poly=>inside(x,z,poly)))this.speed=slow(26)
  p.set(x,y,z)
 }
}
