import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads,distance} from '../src/game/places'
import {rounds,coursePath,survey,openingRound} from '../src/game/rounds'
import {marshal,cutSpeed,insideCut} from '../src/game/progress'
import {advance,grid} from '../src/game/pack'
import {towerCoords,shoreline} from '../src/world/tiles'

const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
const race=rounds[openingRound]
const route=survey(coursePath(roads,{...race,id:'direct',via:[]}))
const northBank=survey(coursePath(roads,race))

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

test('the driving line stays on Queen Victoria Street past the school and never crosses south',()=>{
 const graph=roads.graph
 const street=graph.edges.filter(e=>graph.names?.[e[5]]==='Queen Victoria Street')
 let i=0
 for(const p of [[1577.11,-1286.45],[1552.61,-1287.96],[1510.54,-1287.73],[1478.29,-1289.42],[1308.82,-1299.87],[1153.32,-1263.04]]){
  const j=northBank.points.findIndex(([x,z],n)=>n>i&&Math.hypot(x-p[0],z-p[1])<.05)
  expect(j).toBeGreaterThan(i)
  expect(street.some(([a,b])=>[a,b].some(k=>distance(northBank.at(j),graph.nodes[k])<.05))).toBe(true)
  i=j
 }
 const river=JSON.parse(readFileSync('public/map/places.json','utf8')).river
 const wet=shoreline(river)
 expect(northBank.points.filter(([x,z])=>x<3100&&wet(x,z))).toEqual([])
 expect(northBank.points.every(([x,z])=>x<1100||x>1700||z< -1180)).toBe(true)
 expect(northBank.total).toBeCloseTo(4098.69,2)
 expect(race.id).not.toBe('bridge-embankment')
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

test.each([[route,174],[northBank,174]] as const)('Expert pace stays competitive over the full route %#',(route,target)=>{
 const pack=grid(route,'Expert')
 const front={x:0,z:0,metres:-100,speed:0}
 for(let i=1;i<60*(target+26)&&pack.some(a=>!Number.isFinite(a.time));i++)
  advance(route,pack,1/60,i/60,front)
 const times=pack.map(a=>a.time).sort((a,b)=>a-b)
 expect(times[0]).toBeLessThan(target)
 expect(times[3]-times[0]).toBeLessThan(10)
 expect(pack.every(a=>a.plan.count>10)).toBe(true)
})
