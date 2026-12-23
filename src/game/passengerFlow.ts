import type {Journey} from './journey'
import type {CrowdMember} from '../render/crowd'
import {walkCycle} from '../render/pedestrianStride'

const {PI,min,max,hypot}=Math
const outfits=[0,1,4,5,2,3,12,13,14,15]
const clamp=(n:number)=>max(0,min(n,1))
const ease=(u:number)=>clamp(u)**2*(3-2*clamp(u))

// Distance along a walk, with a short acceleration and braking step.
// Keep the animation phase locked to metres travelled.
function travel(t:number,speed:number,length:number){
 const end=length/speed,a=.23
 const ramp=(u:number)=>u<=0?0:u<a?.5*u*u/a:u-.5*a
 return speed*(ramp(t)-ramp(t-end))
}
export const exchangeDoors=[-40,-32,-21,-13,-2,6,17,25,36,44]
export function exchange(j:Journey,members:CrowdMember[]){
 members.length=0
 const arrival=j.moving&&j.fraction>.5
 const next=arrival||j.phase==='approach'
 const call=j.call+(next?1:0)
 const clock=arrival?-j.left:j.stopTime
 const platform=j.stationOffset,train=j.trainOffset
 const seed=j.line==='Piccadilly'?19:7
 // Leave one pair of doors per bank for a clear path to the escalators.
 // People already in the train walk out before anyone crosses their path.
 for(let i=0;i<exchangeDoors.length;i++){
  const door=exchangeDoors[i],sign=door< -9||door===6?1:-1
  function person(id:number,x:number,z:number,yaw:number,pace:number,step:number){
   const d=hypot(j.x-x,j.z-z)
   if(d>32)return
   if(d<1.22&&x>1.85&&j.x>1.4){
    const move=.64*ease((1.22-d)/.92)
    z+=(z>=j.z?1:-1)*move
   }
   const role=seed+7*i+3*id
   const style=outfits[role%10]+24*((seed+i+7*id+10)%10)
   const scale=.895+.009*(style%9)
   const phase=pace>.1?step/(walkCycle*scale):j.time*.086
   members.push({x,y:0,z,yaw,pace,phase:phase+.33*i,scale,style})
  }
  // Keep the same clothes when crossing between the moving train's
  // coordinate frame and the platform, including the next approach.
  const delay=.91+.083*(i*7%6)
  const t=clock-delay
  const pace=1.38+.07*(i%4),width=5.59
  const walk=travel(t,pace,width)
  const bend=width/pace
  const run=3.19+.61*(i%4)
  const along=travel(t-bend,pace,run)
  const turn=ease((t-bend+.19)/.47)
  const walking=walk>0&&along<run-.001
  // Train leaves with the new passenger, the old one remains on the platform.
  person(call-1,-.79+walk,door+sign*along+(walk>3?platform:train),
    PI/2-sign*turn*PI/2,walking?pace:0,walk+along)
  // Stand clear on the approach. Walk diagonally to the lip, through
  // the middle of the open door, then turn to face the platform.
  const wait=door<0?-1:1
  const b=clock-3.47-.06*(i*3%5)
  const distance=travel(b,1.52,3.37)
  const align=ease(distance/.92)
  const face=ease((b-2.33)/.68)
  const x=2.58-distance
  const z=door+wait*.91*(1-align)+(x>1.84?platform:train)
  person(call,x,z,-PI/2-wait*.69*ease(b/.24)*(1-align)+PI*face,
   b>0&&distance<3.369?1.52:0,distance+.47*align)
 }
}
