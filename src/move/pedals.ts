import type {DriveInput} from '../move/input'

export type Pedal='left'|'right'|'brake'|'gas'|'drift'|'boost'
export function steering(){
 const fingers=new Map<number,Pedal>()
 return {
  press(id:number,key:Pedal){fingers.set(id,key)},
  release(id:number){fingers.delete(id)},
  clear(){fingers.clear()},
  read(input:DriveInput){
   if(!fingers.size)return input
   let left=false,right=false,gas=false
   for(const key of fingers.values()){
    if(key==='left')left=true
    if(key==='right')right=true
    if(key==='gas')gas=true
    if(key==='brake')input.brake=1
    if(key==='drift')input.handbrake=true
    if(key==='boost')input.boost=true
   }
   if(left||right)input.steer=Number(right)-Number(left)
   if(gas||input.boost)input.throttle=1
   if(input.brake)input.throttle=0
   return input
  }
 }
}
