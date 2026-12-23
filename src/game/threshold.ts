import type {DriveInput} from '../move/input'
import type {Entrance} from '../world/stations'
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x))

// Street coordinates, including the flight of 172 mm risers. The short
// landing at the foot of the stairs joins the indoor ticket hall scene.
export class Threshold{
 readonly inner:number
 readonly outer=2.52
 distance=0
 private side=0
 private pan=0
 private stride=0
 pace=0
 guided=true
 paused=false
 constructor(readonly site:Entrance,readonly entering:boolean,private height:number){
  this.inner=site.type==='steps'?-4.51:site.type==='arcade'?-2.34:.81
 }
 get length(){return this.outer-this.inner}
 get through(){return this.distance>=this.length}
 get v(){return this.entering?this.outer-this.distance:this.inner+this.distance}
 get pose(){
  const {v,site}=this
  const stair=site.type==='steps'
  const k=this.entering?1:-1
  const y=this.height+1.64+(stair?Math.min(0,v)*.172/.301:0)
  const bob=Math.sin(this.stride*7.31)*Math.min(1,this.pace)*.023
  const [x,z]=site.at(this.side+Math.sin(this.stride*3.654)*.016,v)
  const pitch=stair?-k*(.09+.335*clamp((1.78-v)/2.52)):-.029
  const yaw=site.angle+(this.entering?0:Math.PI)+this.pan
  return {x,y:y+bob,z,yaw,pitch}
 }
 advance(dt:number,input:DriveInput){
  if(this.paused){this.pace=0;return}
  let forward=input.throttle-input.brake
  if(Math.abs(forward)>.025)this.guided=false
  if(this.guided)forward=1
  const speed=input.run?3.65:this.site.type==='steps'?1.85:2.05
  const before=this.distance
  this.distance=clamp(before+forward*speed*dt,0,this.length)
  this.stride+=Math.abs(this.distance-before)
  this.pace=Math.abs(this.distance-before)/Math.max(.0001,dt)
  const limit=this.site.type==='arcade'?.31:.715
  this.side=clamp(this.side+(input.side??0)*(this.entering?1:-1)*dt*1.56,-limit,limit)
  this.pan=clamp(this.pan-(input.pan??0)*dt*1.76,-.8,.8)
  this.pan*=Math.exp(-dt*clamp((this.distance-this.length+.72)/.72)*6)
 }
}
