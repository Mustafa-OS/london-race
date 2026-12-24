import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads,distance} from '../src/game/places'
import {rounds,survey,coursePath,racePath,openingRound} from '../src/game/rounds'
import {flightFrame,itinerary,shotSeconds} from '../src/game/flyover'

const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
const {landmarks}=JSON.parse(readFileSync('public/map/places.json','utf8'))
for(const r of rounds)test('Aerial tour follows one lap of '+r.name,()=>{
 const s=survey(racePath(coursePath(roads,r),r.laps))
 const stops=itinerary(s,r,landmarks)
 expect(stops[0].index).toBe(0)
 expect(stops[0].label).toBe(r.from)
 expect(stops[1].index).toBeGreaterThan(stops[0].index)
 expect(stops[2].index).toBeGreaterThan(stops[1].index)
 expect(stops[2].index).toBeLessThanOrEqual(s.last/r.laps)
 if(r.laps===1)expect(stops[2].label).toBe(r.to)
 if(r===rounds[openingRound])expect(stops[1].label).toBe('Millennium Bridge')
 for(let k=0;k<3;k++){
  const f=flightFrame(stops,shotSeconds*(k+.5))
  expect(f.k).toBe(k)
  expect(distance([stops[k].x,stops[k].z],s.at(stops[k].index))).toBeLessThan(.01)
  expect(distance([f.x,f.z],s.at(stops[k].index))).toBeLessThan(stops[k].label==='Millennium Bridge'?150:.01)
  expect(f.altitude).toBeGreaterThan(120)
  expect(Math.hypot(f.cx-f.x,f.cz-f.z)).toBeLessThan(stops[k].label==='The Shard'?250:stops[k].label==='Millennium Bridge'?205:stops[k].label==='Embankment'?175:150)
 }
})
