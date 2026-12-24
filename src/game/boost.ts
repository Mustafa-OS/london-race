import type {Survey} from './rounds'
import type {Point} from '../world/tiles'
import {distance} from './places'

export const capacity=5
// A pad is tied to an ordered part of the course. Two laps may share the
// same asphalt, but reversing or recovering cannot refill a spent pad.
export function pads(s:Survey){
 const cells:{index:number,at:Point,taken:boolean}[]=[]
 let mark=54
 for(let i=6;i<s.last-8&&mark<s.total-50;i++){
  if(s.metres[i]<mark)continue
  if(Math.abs(s.bends[i])>.096&&s.metres[i]<mark+30)continue
  cells.push({index:i,at:s.at(i),taken:false})
  mark=s.metres[i]+183
 }
 return {cells,collect(index:number,p:Point,wrong:boolean){
  if(wrong)return false
  const cell=cells.find(cell=>!cell.taken&&Math.abs(index-cell.index)<=8&&distance(cell.at,p)<2.72)
  if(!cell)return false
  cell.taken=true
  return true
 }}
}

export class Boost{
 charge=0
 intensity=0
 collected=0
 reset(){this.charge=this.intensity=this.collected=0}
 add(){
  this.collected++
  const gain=Math.min(capacity-this.charge,2.5)
  this.charge+=gain
  return gain
 }
 // Store the charge on the limiter. The advantage is torque out of
 // corners, with the same terminal speed as the rest of the grid.
 step(request:boolean,speed:number){
  const push=request&&speed>=0&&speed<29.96&&this.charge>0
  this.intensity+=((push?1:0)-this.intensity)*(push?.35:.108)
  if(push)this.charge=Math.max(0,this.charge-1/60)
  return push?1.96:1
 }
}
