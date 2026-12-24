import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads,distance} from '../src/game/places'
import {rounds,coursePath,survey,openingRound} from '../src/game/rounds'
import {marshal,cutSpeed,insideCut} from '../src/game/progress'
import {advance,grid} from '../src/game/pack'
import {towerCoords} from '../src/world/tiles'

const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
const race=rounds[openingRound]
const route=survey(coursePath(roads,{...race,id:'direct',via:[]}))
const crossing=survey(coursePath(roads,race))

test('opening event heads north across Tower Bridge then west to Embankment station',()=>{
 expect(race.name).toBe('The Embankment')
 expect(race.from).toBe('Tower Bridge')
 expect(race.to).toBe('Embankment')
 const {u,s}=towerCoords(...race.start)
 expect(Math.hypot(u,s)).toBeLessThan(1)
 expect(towerCoords(...route.at(110)).s).toBeLessThan(-100)
 const places=JSON.parse(readFileSync('public/map/places.json','utf8'))
 const station=places.stations.find((p:[number,number,string])=>p[2]==='Embankment')
 expect(distance(race.end,[station[0],station[1]])).toBeLessThan(30)
 expect(route.total).toBeGreaterThan(4000)
 expect(route.total).toBeLessThan(4250)
})

test('the detour passes the school, crosses south through both piers, and returns north at Blackfriars',()=>{
 let i=0
 for(const p of [[1557,-1250],[1556,-1189],[1554,-1026],[1552,-916],[1506,-868],[1142,-1133]]){
  i=crossing.points.findIndex(([x,z],n)=>n>i&&Math.hypot(x-p[0],z-p[1])<3)
  expect(i).toBeGreaterThan(0)
 }
 expect(crossing.total).toBeCloseTo(5110.66,2)
})

test.each([1,-1])('cutting across a sharp bend costs speed, passing and going wide do not (%i)',sign=>{
 const road=survey([[0,50],[0,0],[sign*50,0]])
 const race=marshal(road,1)
 for(let i=0;i<=42;i++)race.update(road.at(i),0,20,1/60)
 race.update([sign*5,5],0,20,1/60)
 expect(race.off).toBe(false)
 expect(race.cut).toBeGreaterThan(1)
 expect(cutSpeed(22,race.cut,1/60)).toBeLessThan(21.7)
 expect(insideCut(road,50,[-sign*6,-6])).toBe(0)
 expect(insideCut(road,50,[sign*2,2])).toBe(0)
 expect(insideCut(road,26,[sign*6,24])).toBe(0)
 expect(cutSpeed(6,5,1/60)).toBe(6)
 expect(cutSpeed(22,0,1/60)).toBe(22)
 race.reset()
 expect(race.cut).toBe(0)
})

test.each([[route,174],[crossing,209]] as const)('Expert pace stays competitive over the full route %#',(route,target)=>{
 const pack=grid(route,'Expert')
 const front={x:0,z:0,metres:-100,speed:0}
 for(let i=1;i<60*(target+26)&&pack.some(a=>!Number.isFinite(a.time));i++)
  advance(route,pack,1/60,i/60,front)
 const times=pack.map(a=>a.time).sort((a,b)=>a-b)
 expect(times[0]).toBeLessThan(target)
 expect(times[3]-times[0]).toBeLessThan(10)
 expect(pack.every(a=>a.plan.count>10)).toBe(true)
})
