import data from './races.json'
import {distance} from './places'
import type {Point} from '../world/tiles'
export type Course={from:string,to:string,start:Point,end:Point,par:number}
export const courses=data as Course[]
export const medals=(c:Course)=>[1.05,1.2,1.5].map(n=>n*c.par)
export const title=(c:Course)=>c.from+' → '+c.to
export const finished=(c:Course,p:Point)=>distance(c.end,p)<28
export const direction=(p:Point,q:Point)=>Math.atan2(p[0]-q[0],p[1]-q[1])
// Face along the first eight road samples, matching the metre-spaced
// trajectory used to measure par. A long edge after a short bend can
// otherwise point the starting car at a wall across the inside of the turn.
export function launchHeading(course:Course,path:Point[]){
 let from=course.start,left=8
 for(const to of path){
  const steps=Math.ceil(distance(from,to))
  if(steps>=left)return direction(course.start,[
   from[0]+(to[0]-from[0])*left/steps,
   from[1]+(to[1]-from[1])*left/steps
  ])
  left-=steps
  from=to
 }
 return direction(course.start,course.end)
}
export const wrap=(r:number)=>Math.atan2(Math.sin(r),Math.cos(r))
export function timeString(n:number){
 const centis=Math.round(Math.max(n,0)*100)
 return Math.floor(centis/6000)+':'+((centis%6000)/100).toFixed(2).padStart(5,'0')
}
