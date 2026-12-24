import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads,distance} from '../src/game/places'
import {coursePath,racePath,rounds,survey} from '../src/game/rounds'
import {marshal,paceNotes,speeds,recoveryDelay} from '../src/game/progress'
import {direction} from '../src/game/race'
import type {Point} from '../src/world/tiles'
const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
describe('closed London roads',()=>{
 it.each(rounds)('$name uses ordered gates on every lap',r=>{
  const p=coursePath(roads,r)
  expect(p[0]).toEqual(r.start)
  expect(p.at(-1)).toEqual(r.end)
  if(r.laps>1)expect(distance(r.start,r.end)).toBe(0)
  const s=survey(racePath(p,r.laps)),m=marshal(s,r.laps)
  expect(m.update(r.end,0,10)).toBe(false)
  expect(m.passed).toBe(0)
  expect(s.total).toBeGreaterThan(600)
  const lap=s.last/r.laps
  let done=false
  for(let i=0;i<=s.last;i++){
   if(i===lap&&r.laps>1)expect(m.lap).toBe(1)
   done=m.update(s.at(i),direction(s.at(i-1),s.at(i+1)),20)
   if(done)expect(i).toBe(s.last)
  }
  expect(done).toBe(true)
  expect(m.lap).toBe(r.laps)
  expect(m.remaining).toBe(0)
 })
 it('rejects cuts, detects a reverse heading and recovers behind the car',()=>{
  const s=survey([[0,0],[0,-200],[200,-200],[200,0],[0,0]]),m=marshal(s,1)
  for(let i=0;i<=80;i++)m.update(s.at(i),0,12)
  m.update(s.at(81),Math.PI,10)
  expect(m.wrong).toBe(true)
  m.update([200,-100],0,15)
  expect(m.off).toBe(true)
  expect(m.reset()).toBe(73)
  expect(m.passed).toBe(0)
  expect(m.off).toBe(false)
 })
 it('only suggests recovery after sustained throttle without progress',()=>{
  let t=0
  for(let frame=0;frame<80;frame++)t=recoveryDelay(t,1/60,-.05,1,false)
  expect(t).toBeLessThan(1.5)
  for(let frame=0;frame<20;frame++)t=recoveryDelay(t,1/60,.03,1,false)
  expect(t).toBeGreaterThan(1.5)
  expect(recoveryDelay(t,1/60,0,0,false)).toBe(0)
  expect(recoveryDelay(t,1/60,0,1,true)).toBe(0)
  expect(recoveryDelay(t,1/60,3,1,false)).toBe(0)
  expect(recoveryDelay(0,5,0,1,false)).toBeLessThan(.1)
 })
 it('anticipates right and left bends and moves braking earlier in rain',()=>{
  const p:Point[]=[[0,0],[0,-90],[90,-90],[90,-200]],s=survey(p),notes=paceNotes(s)
  expect(notes.map(t=>Math.sign(t.bend))).toEqual([1,-1])
  expect(speeds(s,11)[70]).toBeLessThan(speeds(s,17)[70])
 })
})
