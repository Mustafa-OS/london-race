import {direction,wrap} from './race'
import {distance} from './places'
import type {Point} from '../world/tiles'
import type {Survey} from './rounds'

// A driver can be lined up with the next checkpoint yet pinned against a
// kerb. Ignore deliberate stops and give normal launches time to move.
export function recoveryDelay(previous:number,dt:number,speed:number,throttle:number,braking:boolean){
 return throttle>.25&&!braking&&Math.abs(speed)<1.2?previous+Math.min(dt,5/60):0
}

// Measure how far a driver crossed the inside of a bend. Use the
// closest branch of the course so nearby roads cannot mask a shortcut.
// A normal racing line, including two cars side by side, has 3.5 m of room.
export function insideCut(s:Survey,i:number,p:Point){
 if(i<10||i>s.last-10)return 0
 const a=s.at(i-10),b=s.at(i),c=s.at(i+10)
 const u=b[0]-a[0],v=b[1]-a[1],x=c[0]-b[0],z=c[1]-b[1]
 const turn=u*z-v*x
 if(Math.abs(turn)<.39*Math.hypot(u,v)*Math.hypot(x,z))return 0
 const side=((u+x)*(p[1]-b[1])-(v+z)*(p[0]-b[0]))*Math.sign(turn)
 return Math.max(0,side/(Math.hypot(u+x,v+z)||1)-3.5)
}

// Scrub speed in proportion to the shortcut. The driver keeps steering
// and can rejoin immediately. The five-second return rule is independent.
export function cutSpeed(speed:number,depth:number,dt:number){
 if(depth<=0||speed<=8)return speed
 return Math.max(8,speed-Math.min(dt,5/60)*Math.min(36,14+depth*7))
}

// Measure travel on the local branch. A crossing, parallel street or return
// lap can occupy the same physical position hundreds of metres later.
export function marshal(s:Survey,laps:number){
 const {at,metres,last,total}=s
 const stride=last/laps
 let index=0,passed=0,safe=0,offset=0,wrong=false,outside=0
 let along=0,nearest=0,cut=0
 const width=8.5
 const gates:number[]=[]
 for(let lap=1;lap<=laps;lap++){
  const count=Math.ceil(total/laps/136)
  for(let j=1;j<=count;j++)gates.push((lap-1)*stride+Math.round(j*stride/count))
 }
 function update(p:Point,angle:number,speed:number,dt=0){
  if(passed===gates.length)return true
  const next=gates[passed]
  let closest=index,best=distance(p,at(index))
  // Keep credit frozen off course. Search along the distance actually
  // driven so a quick excursion can merge back into this same sector.
  // Never search through the next required checkpoint.
  const begin=Math.max(0,index-22)
  let end=Math.min(next,index+27)
  if(outside)while(end<next&&metres[end+1]<=metres[index]+along+6)end++
  for(let j=begin;j<=end;j++){
   const d=distance(p,at(j))
   if(d<best){closest=j;best=d}
  }
  nearest=closest
  cut=best>3.5?insideCut(s,closest,p):0
  if(best<=width){index=closest;along=0}
  else along+=Math.min(30,Math.abs(speed))*Math.min(5/60,dt)
  outside=best>width?outside+dt:0
  offset=best
  wrong=Math.abs(wrap(direction(at(index-3),at(index+6))-angle))>2.15&&speed>2
  if(best<5&&!wrong)safe=Math.max(index,safe)
  if(index>=next-1&&best<=width&&distance(p,at(next))<=width){
   const q=at(next),a=at(next-5)
   if((p[0]-q[0])*(q[0]-a[0])+(p[1]-q[1])*(q[1]-a[1])>=0){
    passed++
    if(passed===gates.length){index=last;return true}
   }
  }
  return false
 }
 // Recovery cannot earn any progress. Rewind the gates as well as the
 // distance so a penalty across a lap boundary still requires a full lap.
 function rewind(i:number){
  index=safe=Math.max(0,i)
  while(passed&&gates[passed-1]>index)passed--
  nearest=index;cut=along=offset=outside=0;wrong=false
  return index
 }
 function reset(rear=Infinity){
  let i=Math.max(0,Math.min(safe,index,gates[passed]??last)-7)
  while(i>0&&metres[i]>rear-10)i--
  return rewind(i)
 }
 return {update,reset,rewind,gates,get cut(){return cut},get rejoin(){return Math.min(gates[passed]??last,nearest+8)},get secondsLeft(){return Math.max(0,5-outside)},
  get penalty(){return outside>5+1e-9},get passed(){return passed},get lap(){return Math.min(laps,Math.floor(passed*laps/gates.length)+1)},
  get index(){return index},get metres(){return metres[index]},get remaining(){return total-metres[index]},
  get offset(){return offset},get wrong(){return wrong},get off(){return offset>width}}
}

// Use the total bearing change over a corner, keeping the strongest bend
// rather than instructing the driver about every small segment.
export function paceNotes(s:Survey){
 const {at,last,metres}=s
 const turns:{at:number,bend:number,metres:number}[]=[]
 for(let i=5;i<last-5;i++){
  const bend=wrap(direction(at(i-16),at(i))-direction(at(i),at(i+16)))
  if(Math.abs(bend)<.46)continue
  const prior=turns.at(-1)
  if(prior&&i-prior.at<26&&bend*prior.bend>0){
   if(Math.abs(prior.bend)>Math.abs(bend))continue
   turns.pop()
  }
  turns.push({at:i,bend,metres:metres[i]})
 }
 return turns
}

export function speeds(s:Survey,brake:number,bend=32,top=30,braking=1.35){
 const limit=s.bends.map(turn=>Math.min(top,Math.sqrt(bend/Math.max(.01,Math.abs(turn)))))
 for(let i=s.last-1;i>=0;i--)limit[i]=Math.min(limit[i],Math.sqrt(limit[i+1]**2+braking*brake*(s.metres[i+1]-s.metres[i])))
 return limit
}
