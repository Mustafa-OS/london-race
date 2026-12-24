import type {Point} from '../world/tiles'
import type {Round,Survey} from './rounds'
import {distance} from './places'
import {neighbourhood} from './locality'
import {direction} from './race'

export const shotSeconds=2.25
// Choose stops from the actual driving line. One lap is enough to describe
// a circuit, and its second stop should not repeat the starting straight.
export function itinerary(s:Survey,r:Round,landmarks:Record<string,Point>){
 const last=Math.round(s.last/r.laps)
 const circuit=distance(r.start,r.end)<15
 function stop(fraction:number,label?:string){
  let index=Math.round(last*fraction)
  let best=Infinity
  if(!label)for(const [name,pt] of Object.entries(landmarks)){
   if(name===r.from||name===r.to)continue
   for(let i=0;i<=last;i+=6){
    if(Math.abs(i/last-fraction)>.18)continue
    const d=distance(s.at(i),pt)
    if(d>142)continue
    const score=d+Math.abs(i/last-fraction)*255
    if(score<best){best=score;index=i;label=name}
   }
  }
  const [x,z]=s.at(index)
  const a=s.at(Math.max(0,index-65)),b=s.at(Math.min(last,index+65))
  return {index,x,z,progress:s.metres[index]/s.metres[last],label:label??neighbourhood(x,z),bearing:direction(a,b)}
 }
 // Film the footbridge from the school approach without routing onto it.
 const school=r.id==='queen-victoria'?s.points.findIndex(([x,z])=>Math.abs(x-1556)<1&&Math.abs(z+1288)<4):-1
 const middle=school>=0?stop(school/last,'Millennium Bridge'):stop(circuit?.34:.5)
 return [stop(0,r.from),middle,circuit?stop(.74):stop(1,r.to)]
}
export function flightFrame(stops:ReturnType<typeof itinerary>,seconds:number){
 const k=Math.min(2,Math.floor(seconds/shotSeconds)),t=Math.min(1,seconds/shotSeconds-k)
 const stop=stops[k]
 // Orbit across the spans so the towers and banks frame the cars.
 const tower=stop.label==='Tower Bridge',millennium=stop.label==='Millennium Bridge'
 const finish=stop.label==='Embankment',shard=stop.label==='The Shard'
 const angle=tower?1.59-.61*t:millennium?-.66+.44*t:finish?-2.24-.38*t:
  shard?1.2-.5*t:stop.bearing+(.6-.75*t)*(k===1?-1:1)
 const altitude=(shard?384:tower?235:210)-67*t
 const range=(millennium?222:finish?196:shard?265:160)-50*t
 const shift=(t-.5)*70
 const x=stop.x-Math.sin(stop.bearing)*shift
 const z=stop.z-Math.cos(stop.bearing)*shift+(millennium?164-48*t:0)
 return {k,t,x,z,cx:x+Math.sin(angle)*range,cz:z+Math.cos(angle)*range,altitude}
}
