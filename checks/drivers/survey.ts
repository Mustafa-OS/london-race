import {readFileSync} from 'node:fs'
import {TileWorld,type Point} from '../../src/world/tiles'
import {Car} from '../../src/move/car'
import {clearance} from '../../src/world/clearance'
import {Roads,distance} from '../../src/game/places'
import {direction,wrap,launchHeading} from '../../src/game/race'
import {garage,commission,type Design} from '../../src/game/garage'
import {coursePath,racePath,rounds,survey,type Round,type Survey} from '../../src/game/rounds'
import type {DriveInput} from '../../src/move/input'
const read=(p:string)=>JSON.parse(readFileSync('public'+p,'utf8'))
const roads=new Roads(read('/map/roads.json')).surface()
const w=new TileWorld(read('/tiles/index.json'),read('/map/places.json'))
for(const id of w.index.tiles)w.loaded.set(id,read('/tiles/'+id+'/collision.bin'))
const empty:never[]=[]
const collision=clearance(w,()=>empty)
export const tracks=rounds.map(r=>coursePath(roads,r))
const data=tracks.map((p,i)=>survey(racePath(p,rounds[i].laps)))
export function inspect(){
 return tracks.map((path,i)=>{
  const track=data[i]
  const turns=track.bends.map((n,i)=>({n:Math.round(n*57.3),p:track.at(i),i})).filter(o=>Math.abs(o.n)>110)
  const messages=[]
  let last=0
  for(const [j,p] of track.points.entries()){
   const [x,z]=p,y=w.heightAt(x,z)
   if(collision.blocked(x,y+.11,z,1,1.26)&&j-last>16){messages.push([j,Math.round(x),Math.round(z)]);last=j}
  }
  return [rounds[i].name,Math.round(track.total),turns.filter((o,i)=>!i||o.i-turns[i-1].i>6),messages.slice(0,12)]
 })
}
import {pilot} from './pilot'
export function driveRound(index:number,model=0,wet=0,plan:number[]=[],keep=false){
 const d=garage[model],r=rounds[index],path=tracks[index],survey=data[index]
 const car=new Car(w)
 car.angle=launchHeading(r,path)
 car.tune=commission(d,wet)
 car.radius=d.w-.043;car.reach=d.l-car.radius+.015
 car.blocked=collision.blocked
 const [x,z]=r.start
 car.position.set(x,w.heightAt(x,z),z)
 const driver=pilot(survey,car,...plan)
 const inputs:DriveInput[]=[],times:number[]=[],contacts:number[]=[]
 let tick=0,stuck=0,last=0
 while(tick<48000){
  if(driver.index>survey.last-12&&Math.hypot(car.position.x-r.end[0],car.position.z-r.end[1])<1.4)break
  const input=driver.control()
  if(keep)inputs.push(input)
  const before=car.speed
  car.step(input)
  if(before>0&&car.speed<0)contacts.push(driver.index)
  tick++
  if(driver.index>last){
   while(last<driver.index)times[last++]=tick/60
   stuck=0
  }
  if(++stuck>130||car.falls||contacts.length>10)break
 }
 const complete=driver.index>survey.last-42&&Math.hypot(car.position.x-r.end[0],car.position.z-r.end[1])<1.4
 return {complete,index,model,time:tick/60,contacts:contacts.slice(0,5),at:last,finish:survey.last,position:[car.position.x,car.position.z].map(Math.round),inputs,times}
}
export function summary(){
 return rounds.map((r,i)=>{
  const {complete,time,contacts,at,finish,position}=driveRound(i)
  return [r.name,complete?+time.toFixed(2):'stalled',at,finish,position,contacts]
 })
}
