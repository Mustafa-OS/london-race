import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Roads,distance} from '../src/game/places'
import {rounds,coursePath,racePath,survey} from '../src/game/rounds'
import {Boost,capacity,pads} from '../src/game/boost'
import {Car} from '../src/move/car'
import type {TileWorld} from '../src/world/tiles'
import {grid} from '../src/game/pack'
import {classification} from '../src/ui/tower'
import {shadowProfile} from '../src/render/sunPatch'

test('charge pads are unique by lap, in order and only earned by driving through them',()=>{
 const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8'))).surface()
 for(const r of rounds){
  const s=survey(racePath(coursePath(roads,r),r.laps))
  const pickups=pads(s)
  expect(pickups.cells.length).toBeGreaterThanOrEqual(3)
  for(const [i,cell] of pickups.cells.entries()){
   const [x,z]=cell.at
   if(i)expect(s.metres[cell.index]-s.metres[pickups.cells[i-1].index]).toBeGreaterThanOrEqual(183)
   expect(pickups.collect(0,cell.at,false)).toBe(false)
   expect(pickups.collect(cell.index,cell.at,true)).toBe(false)
   expect(pickups.collect(cell.index,[x+3,z],false)).toBe(false)
   expect(pickups.collect(cell.index,cell.at,false)).toBe(true)
   expect(pickups.collect(cell.index,cell.at,false)).toBe(false)
  }
 }
})

test('collecting near capacity reports only the seconds actually stored',()=>{
 const charge=new Boost()
 expect(charge.add()).toBe(2.5)
 expect(charge.add()).toBe(2.5)
 expect(charge.add()).toBe(0)
 for(let i=0;i<60;i++)charge.step(true,15)
 expect(charge.add()).toBeCloseTo(1)
})

test('boost adds acceleration, holds charge at the speed limit and clears between races',()=>{
 const w={readyAt:()=>true,surface:()=>({y:8,kind:1}),solid:()=>false} as unknown as TileWorld
 const normal=new Car(w),fast=new Car(w)
 for(let i=0;i<4;i++)fast.boost.add()
 expect(fast.boost.charge).toBe(capacity)
 const input={throttle:1,steer:0,brake:0,handbrake:false,boost:true}
 for(let i=0;i<60;i++){
  normal.step(input);fast.step(input)
 }
 expect(fast.speed).toBeGreaterThan(normal.speed*1.5)
 expect(fast.boost.charge).toBeCloseTo(capacity-1,4)
 for(let i=0;i<200;i++)fast.step(input)
 expect(fast.speed).toBe(30)
 const remaining=fast.boost.charge
 expect(remaining).toBeGreaterThan(0)
 fast.step(input)
 expect(fast.boost.charge).toBe(remaining)
 fast.boost.reset()
 expect(fast.boost).toEqual(new Boost())
})

test('timing tower orders eight cars without changing the simulation order',()=>{
 const pack=grid(survey([[0,0],[100,0]]),'Pro')
 expect(classification(pack,0)[7].name).toBe('You')
 expect(classification(pack,60)[0].name).toBe('You')
 pack[2].time=10
 expect(classification(pack,100,11)[0].name).toBe('Iris')
 expect(classification(pack,100,11)[1].name).toBe('You')
 expect(pack[0].name).toBe('Luca')
})
test('vehicle shadows enclose the body and project away from the sun at every heading',()=>{
 for(let i=0;i<120;i++){
  const a=i*Math.PI/60
  const points=shadowProfile(1,2.3,1.25,a,2.1)
  expect(points.length).toBeLessThanOrEqual(32)
  expect(Math.max(...points.map(q=>distance(q,[0,0])))).toBeGreaterThan(2.6)
  expect(Math.max(...points.map(([x,z])=>Math.cos(a)*x+Math.sin(a)*z))).toBeGreaterThan(2.5)
 }
})
