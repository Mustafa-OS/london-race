import * as T from 'three/webgpu'
import {walkCycle} from './pedestrianStride'
import {crowd,type CrowdMember} from './crowd'
import {exchangeDoors} from '../game/passengerFlow'
import {escalator} from '../game/journey'
const {PI,sin,abs}=Math
const {clamp,smoothstep,euclideanModulo:mod}=T.MathUtils

export function commuters(root:T.Group){
 const passengers=crowd(root,72)
 const members:CrowdMember[]=[]
 function update(seconds:number,eye:T.Vector3,seed:number){
  members.length=0
  function person(style:number,x:number,z:number,yaw:number,pace=0,seated=false,y=escalator(x)){
   const d=Math.hypot(eye.x-x,eye.z-z)
   if(d>40)return
   if(!seated&&d<1.67){
    const shift=(1-smoothstep(d,.26,1.67))*.92
    if(x<6.54)x=clamp(x+shift*(x<eye.x?-1:1),2.25,6.03)
    if(x>30.5||x>25.84&&x<27.4)z=clamp(z+shift*(z<eye.z?-1:1),-2.56,6.51)
   }
   // Permute the ten distinct base meshes. Use the immutable role
   // number so the same commuter keeps their clothes behind the player.
   const pattern=[0,1,4,5,2,3,12,13,14,15]
   const slot=(style+seed*7)%pattern.length
   const scale=.883+.014*(style%8)
   const phase=(seconds*(pace?pace/(walkCycle*scale):.079)+style*.23)%1
   members.push({x,y,z,yaw,pace,style:pattern[slot]+24*((Math.floor(style*1.419)+seed)%10)+(style%7===0&&!seated?288:0),phase,scale,pose:seated?'seated':undefined})
  }
  if(eye.x>3.5){
   person(3,33.1,-2.5,PI);person(20,32,6.62,0)
   person(28,31.5,-.5,-1.28);person(51,26.65,5.4,1.24)
  }
  if(eye.x<16){
   // Keep the door approaches clear and put companions on alternating seats.
   for(const [i,z] of [-38,-23,-8,12,27,42].entries()){
    person(39+6*i,6.91,z-.26,-PI/2,0,true)
    if((i+seed)%3)person(94+6*i,6.91,z+.78,-PI/2,0,true)
   }
   for(let i=0;i<19;i++){
    const z=(i-9)*4.69-1
    if(abs(z-2)<2||exchangeDoors.some(d=>abs(z-d)<2.15))continue
    person(19+17*i,2.64+.45*sin(i*8),z,-1.61+sin(i*14.7)*.35)
    if(i%4===1)person(52+17*i,3.06,z+.87,-2.51)
   }
   for(let i=0;i<7;i++){
    const sign=i%2?1:-1,speed=1.18+.08*(i%3)
    const z=sign*(mod(seconds*speed+19.89*i,102)-51)
     person(24+i*3,sign>0?4.26:5.43,z,sign>0?0:PI,speed)
   }
  }
  // The two outer escalators and their gates follow the same phase, so a
  // moving passenger plants their feet on one step for the whole descent.
  for(const down of [false,true]){
   const u=mod(seconds*1.28+(down?16.5:4.5),40)
   let x=down?48.5-u:9.5+u
   if(x>38)x-=40
   const side=down?1:-1
   const walk=smoothstep(x,23.92,25.04)+1-smoothstep(x,8.19,9.16)
   const z=2+side*(2-.38*smoothstep(x,24.92,27)-.71*smoothstep(x,32.63,35.82))
   const t=down?-1:1
   const stair=8+(Math.floor(3*(x-8-t*seconds*1.28))+.5)/3+t*seconds*1.28
   const px=x*walk+stair*(1-walk)
   const style=down?62:38
   if(x>=5.15)person(style,px,z,-t*PI*.5,1.28*walk,false,escalator(stair)*(1-walk)+escalator(x)*walk+.008)
   else person(style,5.15,z+side*(5.15-x),0,1.28)
  }
  passengers.update(members,eye)
 }
 return {ready:passengers.ready,update}
}
