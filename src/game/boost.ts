import type {Survey} from './rounds'
import type {Point} from '../world/tiles'
import {distance} from './places'

export const capacity=5
export const cruisingLimit=25.8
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
 // Events reserve the last part of the gear for overtaking. Free drive
 // and vehicles outside the event keep their ordinary top speed.
 race=false
 active=false
 charge=0
 intensity=0
 collected=0
 reset(race=false){this.race=race;this.active=false;this.charge=this.intensity=this.collected=0}
 ceiling(max:number){return this.race&&!this.active?Math.min(max,cruisingLimit):max}
 add(){
  this.collected++
  const gain=Math.min(capacity-this.charge,2.5)
  this.charge+=gain
  return gain
 }
 // On event straights the charge keeps the taller gear engaged. Without
 // this rule it switches on and off 60 times per second at the limiter.
 step(request:boolean,speed:number){
  const push=request&&speed>=0&&(this.race||speed<29.96)&&this.charge>1e-7
  this.active=push
  this.intensity+=((push?1:0)-this.intensity)*(push?.35:.108)
  if(push)this.charge=this.charge<1/60+1e-7?0:this.charge-1/60
  return push?1.96:1
 }
}
