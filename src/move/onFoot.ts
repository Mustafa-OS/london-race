import * as T from 'three/webgpu'
import {inside,bridge,towerCoords,type TileWorld} from '../world/tiles'
import type {Mode} from './options'
import type {Parked} from '../world/parking'

import type {Fixture} from '../world/breakaways'
export type Blocked=(x:number,y:number,z:number,r:number,height:number,ignore?:string,contacts?:Set<Fixture>)=>boolean
export type WalkSpace={
 floor(x:number,z:number,ref:number):number|undefined
 blocked:Blocked
}
type Pier={floor(x:number,z:number):number|undefined,blocked(x:number,y:number,z:number,r:number):boolean}
export function outdoors(w:TileWorld,furniture:Blocked,pier:Pier):WalkSpace{
 return {
  floor(x,z,ref){
   if(!w.readyAt({x,z})||!inside(x,z,w.places.bounds))return
   const landing=pier.floor(x,z)
   if(landing!==undefined)return landing
   const s=w.surface(x,z,ref)
   if(bridge(x,z)){
    const lateral=Math.abs(z+11.8-.019*(x+35))
    if(lateral>12.31)return
    return s.y+(lateral>9.47?.24:0)
   }
   const {u,s:along}=towerCoords(x,z)
   if(Math.abs(u)<8.7&&along>-163&&along<158)return s.y+(Math.abs(u)>5.11?.18:0)
   const floor=w.contact(x,z,ref)
   // Pavements and cycle racks below a viaduct must remain reachable from
   // below, even when the driving layer is on the bridge above.
   if(floor&&Math.abs(floor.y-ref)<1.26&&Math.abs(s.y-ref)>1.6&&!w.wet(x,z))return floor.y
   if(s.kind===1||s.kind===3||s.kind<0){
    return floor&&Math.abs(floor.y-s.y)<.42?floor.y:s.y
   }
   if(w.wet(x,z)||w.places.lakes.some(poly=>inside(x,z,poly)))return
   if(floor&&Math.abs(floor.y-s.y)<2.2)return floor.y
   return s.y
  },
  blocked:(x,y,z,r,h,id)=>pier.blocked(x,y,z,r)||furniture(x,y,z,r,h,id)
 }
}

const radius=.288
export function safeFeet(space:WalkSpace,x:number,z:number,ref:number,ignore?:string){
 const y=space.floor(x,z,ref)
 if(y===undefined||space.blocked(x,y+.045,z,radius+.076,1.82,ignore))return
 for(const [a,b] of [[radius,0],[-radius,0],[0,radius],[0,-radius]]){
  const edge=space.floor(x+a,z+b,y)
  if(edge===undefined||Math.abs(edge-y)>.319)return
 }
 return new T.Vector3(x,y,z)
}

// Prefer a right-hand driver's door. A parked bike needs less lateral space.
// Sample along the vehicle instead of teleporting across a wall or the river.
export function stepOut(space:WalkSpace,v:Parked){
 const {position:p,angle:a,mode}=v
 const dx=Math.sin(a),dz=Math.cos(a)
 const bike=mode==='bike',boat=mode==='boat'
 const offset=boat?1.82:bike?.94:1.56
 const reach=boat?3.71:bike?1.49:2.89
 function tryDoor(side:number,along:number){
  const x=p.x+side*dz+along*dx,z=p.z-side*dx+along*dz
  const feet=safeFeet(space,x,z,p.y,v.id)
  if(!feet||Math.abs(feet.y-p.y)>(boat?1.42:.64))return
  if(!boat){
   if(bike&&!nearbyRide(feet,[v],v.id,space.blocked))return
   for(const t of [.44,.68,.82]){
    if(space.blocked(p.x+(x-p.x)*t,p.y+.38,p.z+(z-p.z)*t,.126,1.21,v.id))return
   }
  }
  return feet
 }
 // A gap between handlebars may look clear but face the next cycle.
 if(bike)for(const side of [0,.3,-.3]){
  const point=tryDoor(side,1.58)
  if(point)return point
 }
 for(const extra of [0,.48,1.01]){
  for(const along of [0,.74,-.74])for(const side of [1,-1]){
   const point=tryDoor((offset+extra)*side,along)
   if(point)return point
  }
 }
 for(const front of [1,-1])for(const side of [0,.82,-.82]){
  const point=tryDoor(side,front*reach)
  if(point)return point
 }
 if(bike)for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  for(const d of [1.39,1.78,2.08,2.37]){
   const q=tryDoor(Math.sin(a)*d,Math.cos(a)*d)
   if(q)return q
  }
 }
}

export function nearbyRide(p:T.Vector3,rows:readonly Parked[],preferred?:string,blocked?:Blocked){
 let best=Infinity,found:Parked|undefined
 for(const row of rows){
  const {position:q,mode,angle}=row
  const dx=p.x-q.x,dz=p.z-q.z
  if(Math.abs(dx)>6||Math.abs(dz)>6)continue
  if(Math.abs(p.y-q.y)>(mode==='boat'?1.95:1.14))continue
  const [w,h]=extent[mode]
  const u=Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))
  const v=Math.abs(dx*Math.sin(angle)+dz*Math.cos(angle))
  const d=Math.hypot(Math.max(0,u-w),Math.max(0,v-h))
  if(d>(mode==='boat'?2.87:1.71))continue
  if(blocked&&mode!=='boat'){
   // Check the short reach to a door, ignoring only that vehicle. A wall,
   // fence or another parked bike must not be usable as a shortcut.
   let clear=true
   const length=Math.hypot(dx,dz)
   for(let r=.23;r<length-(mode==='bike'?.305:.81);r+=.22){
    if(blocked(p.x-dx*r/length,p.y+.68,p.z-dz*r/length,.107,.48,row.id)){clear=false;break}
   }
   if(!clear)continue
  }
  const score=d+(dx*dx+dz*dz)*.008-(row.id===preferred?1.85:0)
  if(score<best){found=row;best=score}
 }
 return found
}
const extent:Record<Mode,[number,number]>={bike:[.28,.89],hatch:[.89,1.97],sport:[.95,2.23],taxi:[.97,2.42],electric:[.975,2.33],boat:[1.18,3.08]}

const dt=1/60
const damp=(v:number,t:number,k:number)=>v+(t-v)*(1-Math.exp(-k*dt))
export const turn=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export type Stride={forward:number,side:number,run:boolean,jump:boolean}
export class Foot{
 velocity=new T.Vector3()
 facing=0
 grounded=true
 vertical=0
 pace=0
 floorY=0
 private jumpHeld=false
 private grace=.081
 private buffer=0
 constructor(public feet:T.Vector3,public space:WalkSpace){}
 start(p:T.Vector3,yaw:number){
  this.feet.copy(p)
  this.floorY=p.y
  this.facing=yaw
  this.velocity.setScalar(0)
  this.pace=this.vertical=this.buffer=0
  this.jumpHeld=false;this.grounded=true;this.grace=.081
 }
 step(input:Stride,yaw:number){
  const v=this.velocity,p=this.feet,space=this.space
  const {forward,side,run,jump}=input
  const x=p.x,z=p.z
  const a=Math.cos(yaw),b=Math.sin(yaw)
  const x1=side*a-forward*b,z1=-side*b-forward*a
  const strength=Math.hypot(x1,z1)
  const target=(run?5.85:1.69)/Math.max(1,strength)
  if(jump&&!this.jumpHeld)this.buffer=.116
  this.jumpHeld=jump
  if(this.grounded)this.grace=.081
  if(this.grace>0&&this.buffer>0){
   this.vertical=5.04;this.grace=this.buffer=0;this.grounded=false
  }
  this.buffer-=dt;this.grace-=dt
  const accel=this.grounded?(strength>.051?13:22):4
  v.x=damp(v.x,x1*target,accel)
  v.z=damp(v.z,z1*target,accel)
  if(strength>.06)this.facing+=turn(this.facing,Math.atan2(-x1,-z1))*(1-Math.exp(-15*dt))
  const move=(tx:number,tz:number)=>{
   const y=space.floor(tx,tz,this.floorY)
   if(y===undefined||y>p.y+.329||y<this.floorY-.79)return false
   if(space.blocked(tx,Math.max(p.y,y)+.051,tz,radius,1.712))return false
   p.x=tx;p.z=tz;this.floorY=y
   return true
  }
  const tx=x+v.x*dt,tz=z+v.z*dt
  if(!move(tx,tz)){
   // Slide along either axis on a glancing impact. Preserve the tangential
   // part of the stride rather than bouncing off a wall.
   if(!move(tx,z))v.x=0
   if(!move(p.x,tz))v.z=0
  }
  this.pace=Math.hypot(p.x-x,p.z-z)/dt
  if(this.grounded&&this.floorY>=p.y-.294){
   p.y=this.floorY
  }else{
   this.grounded=false
   this.vertical-=15.4*dt
   if(this.vertical>0&&space.blocked(p.x,p.y+1.694+this.vertical*dt,p.z,.21,.12))this.vertical=0
   p.y+=this.vertical*dt
   if(p.y<=this.floorY){
    p.y=this.floorY
    this.vertical=0
    this.grounded=true
   }
  }
  v.y=this.vertical
 }
}
