import type {DriveInput} from '../move/input'
import {minutesToSeconds,type itineraries} from './transit'
import {distance} from './places'
import type {Point} from '../world/tiles'

export type Trip=ReturnType<typeof itineraries>[number]
export type Line='Jubilee'|'Piccadilly'
type Phase='approach'|'opening'|'open'|'closing'|'leaving'|'travel'
const {abs,sin,cos,PI,hypot}=Math
const limit=(n:number,a:number,b:number)=>Math.max(a,Math.min(n,b))
const smooth=(n:number)=>n*n*(3-2*n)
const toward=(x:number,y:number,d:number)=>x+limit(y-x,-d,d)
const cycle=30,doors=1.25,departure=6,approach=8,dwell=6.5
export const aisle=(z:number)=>limit(Math.round(z/19),-2,2)*19||0
export const doorway=(z:number)=>{
 const centre=aisle(z)
 return centre+limit(4*Math.floor((z-centre)/4)+2,-6,6)
}
export function onPlatform(x:number,z:number){
 if(x<1.7||x>35.94)return false
 if(x<=6.35)return abs(z)<=48
 const d=abs(z-2)
 if(x<7.31)return d<2.53
 if(x<8.2)return d<.579+(8.2-x)*1.23
 if(x<=25.52)return d<.579
 if(x>27.53&&x<30.35)return d<.554
 if(x>34.54)return d<1.36
 return d<4.52
}
const trainPath=(x:number,z:number)=>{
 const u=abs(z-aisle(z))
 return abs(z)<=46.69&&u<=8.61&&x>=-.33&&(x<=.33||abs(z-doorway(z))<=.385)
}
export function escalator(x:number){return limit((x-9)*.6,0,9)}

// All movement, including the assisted path, goes through the same geometry.
// Keep the carriage at the origin during a ride. The platform slides behind
// it, with a separate moving tunnel between stations.
export class Journey{
 x=35.7;z=2;yaw=PI/2;pitch=0;pace=0;stride=0;time=0
 phase:Phase='approach';left=16;duration=16;index=0
 guided=true;out=false;aboard=false;exit=false;street=false
 seated=false;seat=0;looking=0
 private leaving=false
 private held=0
 private boarding=false
 changing=false;chooseLine=false
 private seatZ=0
 private opened=0
 call=-1
 constructor(public station:string,readonly trip:Trip,private coords:(s:string)=>Point){}
 get line(){return this.trip.name as Line}
 get end(){return this.trip.stops.at(-1)!}
 get destination(){return this.trip.stops[this.index] as string|undefined}
 get moving(){return this.phase==='travel'}
 get fraction(){return limit(1-this.left/this.duration,0,1)}
 get door(){
  return this.phase==='open'?1:this.phase==='opening'?smooth(this.fraction):this.phase==='closing'?1-smooth(this.fraction):0
 }
 get locked(){return !this.destination}
 get eta(){return this.phase==='approach'?this.left:this.phase==='leaving'?-1:0}
 get trainOffset(){
  return this.phase==='approach'?Math.min(147,2.3*this.left**2):
   this.phase==='leaving'?-4.1*(this.duration-this.left)**2:0
 }
 get length(){return Math.max(226,this.duration*17)}
 get metres(){return this.moving?this.length*smooth(this.fraction):0}
 get stationOffset(){
  if(!this.moving)return 0
  return this.metres-(this.fraction>.5?this.length:0)
 }
 get speed(){
  return this.moving?6*this.length/this.duration*this.fraction*(1-this.fraction):
   this.phase==='approach'&&this.left<approach?4.6*this.left:
   this.phase==='leaving'?8.2*(this.duration-this.left):0
 }
 get displayStation(){return this.moving&&this.fraction>.5?this.destination!:this.station}
 get wayOut(){return this.out||this.exit&&!this.moving&&this.index>0&&this.phase!=='closing'}
 get opening(){return this.door>.91}
 get canSit(){return this.aboard&&!this.leaving}
 get height(){return escalator(this.x)+1.64-this.seat*.4}
 get sittingAt(){return this.seatZ}
 get seatSide(){return this.seatZ===aisle(this.seatZ)?-1:1}
 get stopTime(){return this.phase==='approach'?-this.left:this.time-this.opened}
 get direction(){return this.out?-1:1}
 private set(phase:Phase,seconds:number){
  if(phase==='opening'){this.opened=this.time;this.call++}
  this.phase=phase;this.left=this.duration=seconds
 }
 private service(dt:number){
  this.left-=dt
  if(this.left>0)return
  if(this.phase==='approach')this.set('opening',doors)
  else if(this.phase==='opening')this.set('open',dwell)
  else if(this.phase==='open'){
   // A beam at the sill holds both sets of doors open. A final stop
   // must clear the carriage before the train can leave service.
   if(this.x>.36&&this.x<1.86||this.aboard&&(this.leaving||this.locked)){
    this.left=.28
   }else this.set('closing',doors)
  }else if(this.phase==='closing'){
   if(this.aboard&&this.destination){
    this.set('travel',minutesToSeconds(distance(this.coords(this.station),this.coords(this.destination))))
   }else this.set('leaving',departure)
  }else if(this.phase==='leaving'){
   this.set('approach',cycle-dwell-doors*2-departure)
  }else{
   this.station=this.destination!;this.index++
   this.leaving=this.exit||this.locked
   if(this.leaving){this.seated=false;this.guided=true;this.looking=0}
   this.set('opening',doors)
  }
 }
 request(){
  this.changing=this.chooseLine=false
  if(!this.aboard){
   this.out=false;this.guided=true;this.looking=0;this.boarding=true
  }else if(this.phase==='open'||this.phase==='opening'){
   this.leave()
  }else{
   this.exit=!this.exit
  }
 }
 change(){
  if(this.aboard||this.moving)return
  this.leave()
  this.changing=true
  this.chooseLine=this.x>=26.58
 }
 leave(){
  this.changing=this.chooseLine=false
  if(this.moving||this.phase==='closing'&&this.aboard){this.exit=true;return}
  this.exit=this.leaving=this.aboard
  this.out=!this.aboard
  this.seated=false;this.boarding=false;this.guided=true;this.looking=0
 }
 toggleSeat(){
  if(!this.canSit)return
  this.seated=!this.seated
  this.looking=0
  this.guided=true
  if(this.seated){
   const centre=aisle(this.z),d=this.z-centre
   this.seatZ=centre+(abs(d)>2.15?4*Math.sign(d):0)
  }
 }
 look(horizontal:number,vertical:number){
  this.yaw+=horizontal
  this.pitch=limit(this.pitch+vertical,-1.08,1.06)
  this.looking=4.3
 }
 private pass(x:number,z:number){
  if(x>=1.7)return onPlatform(x,z)
  if(!trainPath(x,z))return false
  if(!this.opening)return this.aboard&&x<=.33
  return this.aboard||x>=1.19
 }
 private move(x:number,z:number){
  if(this.pass(x,this.z))this.x=x
  if(this.pass(this.x,z))this.z=z
  if(!this.aboard&&this.x<1.28){
   this.aboard=true;this.out=false;this.exit=false;this.boarding=false
   if(this.locked){this.exit=true;this.leaving=true;this.guided=true}
  }
  if(this.aboard&&this.x>1.37){
   this.aboard=false;this.out=true
   this.exit=this.leaving=false
  }
  if(this.changing&&this.x>=26.58)this.chooseLine=true
  else if(this.x>=35.84)this.street=true
 }
 private waypoints():[number,number]{
  const {x,z}=this
  if(this.aboard){
   if(this.leaving){
    const door=doorway(z)
    if(x>.33)return [2.3,door]
    if(abs(door-z)>.03)return [0,door]
    return [this.opening?2.3:0,door]
   }
   if(x>.33)return [0,doorway(z)]
   return this.seated?[0,this.seatZ]:[0,z]
  }
  if(this.out){
   if(x<2.45)return [2.65,z]
   if(x<6.4&&abs(z-2)>.03)return [4.52,2]
   if(abs(z-2)>.03)return [x,2]
   return [35.91,2]
  }
  if(x>6.36){
   if(abs(z-2)>.03)return [x,2]
   return [3.5,2]
  }
  const door=this.boarding?doorway(z):2
  if(x<1.7)return [this.opening?0:2.42,doorway(z)]
  if(abs(z-door)>.03)return [3.64,door]
  return [this.opening?0:3.49,door]
 }
 private steer(dt:number,angle:number,pitch:number){
  if(this.looking>0)return
  const error=angle-this.yaw
  this.yaw+=Math.atan2(sin(error),cos(error))*(1-Math.exp(-(this.seated?6.1:4.7)*dt))
  this.pitch+=(pitch-this.pitch)*(1-Math.exp(-4.2*dt))
 }
 private assist(dt:number){
  const [a,b]=this.waypoints(),u=a-this.x,v=b-this.z
  const length=hypot(u,v)
  let yaw=Math.atan2(-u,-v),tilt=0
  if(this.aboard&&!this.leaving){
   yaw=this.seated?this.seatSide*PI/2:this.x>.58?PI/2:0
   tilt=this.seated?.014:-.046
  }else if(this.x>7.6){
   const slope=limit((this.x-8.7)/2,0,1)*limit((25.9-this.x)/2,0,1)
   tilt=slope*(this.out?.32:-.39)
   if(!this.out&&this.x>25.4)tilt=-.056
  }else if(!this.out&&!this.opening&&this.x<=5.7){
   yaw=this.phase==='approach'?PI/2+limit(this.left*.26,.08,1.19):PI/2
   tilt=-.11
  }else if(!this.out&&this.opening&&this.x<3.55)tilt=-.128
  else if(this.out&&this.x>3.2&&abs(this.z-2)<.04)yaw=-PI/2
  this.steer(dt,yaw,tilt)
  const pace=this.x<2.24?1.52:this.x>8.35&&this.x<24.8?2.57:abs(this.z-2)>4?3.68:2.16
  const s=Math.min(1,dt*pace/Math.max(.00001,length))
  this.move(this.x+s*u,this.z+s*v)
 }
 private step(dt:number,input:DriveInput){
  this.time+=dt;this.service(dt)
  this.looking=Math.max(0,this.looking-dt)
  if(input.pan)this.look(-input.pan*dt*2.15,0)
  const forward=input.throttle-input.brake,side=input.side??0,mag=hypot(forward,side)
  if(mag>.02){
   this.seated=false;this.guided=false;this.boarding=false
   this.held=.35
   if(this.leaving&&!this.locked){this.exit=false;this.leaving=false}
  }
  if(this.seat>0&&!this.seated){
   this.seat=toward(this.seat,0,dt*1.85)
   if(this.seat>0)return
  }
  const x=this.x,z=this.z
  if(this.guided)this.assist(dt)
  else{
   const rate=(input.run?4.36:1.77)*dt/Math.max(1,mag)
   const c=cos(this.yaw),s=sin(this.yaw)
   const travel=x<24.9&&x>8.25?-1.28*this.direction*dt:0
   this.move(x+rate*(c*side-s*forward)+travel,z+rate*(-c*forward-s*side))
   if(this.locked&&this.aboard&&(this.held-=dt)<0){this.guided=true;this.leave()}
  }
  if(this.seated&&abs(this.z-this.seatZ)<.015&&abs(this.x)<.02)this.seat=toward(this.seat,1,dt*1.7)
  this.pace=hypot(x-this.x,z-this.z)/Math.max(dt,.0001)
  this.stride+=this.pace*dt
 }
 update(dt:number,input:DriveInput){
  for(let t=0;t<dt&&!this.street&&!this.chooseLine;t+=1/90)this.step(Math.min(1/90,dt-t),input)
 }
}
