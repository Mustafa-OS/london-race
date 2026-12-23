import {expect,test} from 'vitest'
import {Threshold} from '../src/game/threshold'
import {entrances} from '../src/world/stations'
const idle={throttle:0,brake:0,steer:0,handbrake:false}
test('the camera follows the constructed flight in either direction at every entrance',()=>{
 for(const site of entrances){
  const inside=new Threshold(site,true,6)
  const outside=new Threshold(site,false,6)
  expect(inside.v).toBe(2.52)
  expect([inside.pose.x,inside.pose.z]).toEqual(site.exit)
  expect(inside.pose.y).toBe(7.64)
  expect(outside.pose.y).toBeCloseTo(site.type==='steps'?7.64-4.51*.172/.301:7.64)
  expect(outside.pose.yaw-inside.pose.yaw).toBeCloseTo(Math.PI)
  for(const t of [inside,outside]){
   let y=t.pose.y
   for(let n=0;n<241&&!t.through;n++){
    t.advance(1/60,idle)
    expect(Math.abs(t.pose.y-y)).toBeLessThan(.046)
    y=t.pose.y
   }
   expect(t.through).toBe(true)
  }
  expect(outside.v).toBeCloseTo(inside.outer)
  expect(inside.v).toBeCloseTo(outside.inner)
 }
})
test('stop, step back and look, then resume on the same riser',()=>{
 const t=new Threshold(entrances[2],true,0)
 t.advance(1.79,idle)
 const before=t.distance
 t.advance(.23,{...idle,brake:1,pan:1})
 expect(t.guided).toBe(false)
 expect(t.distance).toBeLessThan(before)
 const hold=t.distance
 t.advance(4,idle)
 expect(t.distance).toBe(hold)
 t.paused=true
 t.advance(3,{...idle,throttle:1,run:true})
 expect(t.distance).toBe(hold)
 t.guided=true;t.paused=false
 t.advance(3,idle)
 expect(t.through).toBe(true)
})
