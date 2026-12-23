import {describe,test,expect} from 'vitest'
import {Vector3} from 'three/webgpu'
import {controls} from '../src/move/input'
import {Foot,stepOut,safeFeet,nearbyRide,type WalkSpace} from '../src/move/onFoot'
import type {Parked} from '../src/world/parking'

const ground:WalkSpace={floor:()=>0,blocked:()=>false}
const car:Parked={id:'test',mode:'sport',angle:0,position:new Vector3()}
const idle={forward:0,side:0,run:false,jump:false}
const run={...idle,forward:1,run:true}
const forward={...idle,forward:1}
function walk(space:WalkSpace=ground){
 const p=new Vector3()
 const f=new Foot(p,space)
 f.start(p,0)
 return f
}

describe('dismount',()=>{
 test('prefers the driver side, tries the other side on a wall and never puts you through it',()=>{
  expect(stepOut(ground,car)?.x).toBeCloseTo(1.56)
  const wall={...ground,blocked:(x:number)=>x>.71&&x<1.44}
  expect(stepOut(wall,car)?.x).toBeCloseTo(-1.56)
  expect(stepOut({...ground,blocked:()=>true},car)).toBeUndefined()
  expect(stepOut(ground,{...car,angle:Math.PI/2})?.z).toBeCloseTo(-1.56)
 })
 test('checks sole support on the edge and does not leave a boat midstream',()=>{
  const edge={...ground,floor:(x:number)=>x>1.72?undefined:0}
  expect(safeFeet(edge,1.54,0,0)).toBeUndefined()
  expect(stepOut(edge,car)?.x).toBeLessThan(0)
  expect(stepOut({...ground,floor:()=>undefined},{...car,mode:'boat'})).toBeUndefined()
 })
 test('only reachable, same-level parked vehicles, measuring distance to the hull',()=>{
  const boat:Parked={...car,mode:'boat',id:'pier',position:new Vector3(0,-1.12,0)}
  expect(nearbyRide(new Vector3(2.56,0,0),[boat])?.id).toBe('pier')
  expect(nearbyRide(new Vector3(0,9,0),[boat])).toBeUndefined()
  expect(nearbyRide(new Vector3(3,0,4),[car])).toBeUndefined()
  expect(nearbyRide(new Vector3(2,0,0),[car],undefined,x=>x>1.13&&x<1.46)).toBeUndefined()
  const two={...car,id:'new',position:new Vector3(0,0,3)}
  expect(nearbyRide(new Vector3(1.73,0,1.5),[car,two],two.id)).toBe(two)
 })
})
describe('foot motion at fixed rate',()=>{
 test('a quick space tap between two frames is consumed exactly once',()=>{
  const target=new EventTarget(),read=controls(target)
  for(const type of ['keydown','keyup'])target.dispatchEvent(Object.assign(new Event(type),{code:'Space'}))
  expect(read().handbrake).toBe(true)
  expect(read().handbrake).toBe(false)
 })
 test('walk and run targets, camera-relative steering, no diagonal boost',()=>{
  const f=walk()
  for(let i=0;i<90;i++)f.step(forward,0)
  expect(f.pace).toBeCloseTo(1.69)
  for(let i=0;i<90;i++)f.step({...run,side:1},Math.PI/2)
  expect(f.pace).toBeCloseTo(5.85)
  expect(f.facing).toBeCloseTo(Math.PI/4)
  expect(f.feet.x).toBeLessThan(-5)
  for(let i=0;i<20;i++)f.step(idle,0)
  expect(f.pace).toBeLessThan(.01)
 })
 test('follows kerbs and slopes, stopping at walls, drops, deep water and high steps',()=>{
  const f=walk({...ground,floor:(_x,z)=>z< -3.5?2:z< -1?.17-z*.1:0})
  for(let i=0;i<80;i++)f.step(run,0)
  expect(f.feet.z).toBeLessThan(-3.39)
  expect(f.feet.z).toBeGreaterThanOrEqual(-3.5)
  expect(f.feet.y).toBeCloseTo(.17-f.feet.z*.1)
  for(const floor of [()=>-2,()=>undefined]){
   const g=walk({...ground,floor:(_x,z)=>z< -1?floor():0})
   for(let i=0;i<60;i++)g.step(run,0)
   expect(g.feet.z).toBeGreaterThanOrEqual(-1)
  }
  const h=walk({...ground,blocked:(_x,_y,z,r)=>z-r< -2})
  for(let i=0;i<100;i++)h.step({...run,side:1},0)
  expect(h.feet.z).toBeGreaterThan(-1.73)
  expect(h.feet.x).toBeGreaterThan(4)
 })
 test('overhead obstacles stop upward movement',()=>{
  const f=walk({...ground,blocked:(_x,y,_z,_r,h)=>y+h>=2.16})
  for(let i=0;i<50;i++){
   f.step({...idle,jump:true},0)
   expect(f.feet.y).toBeLessThan(.41)
  }
  expect(f.grounded).toBe(true)
 })
 test('jump arc clears a low wall, lands, needs a fresh press and reset cancels carry-over',()=>{
  const f=walk({...ground,blocked:(_x,y,z)=>y<.46&&z< -1&&z> -1.9})
  let apex=0,count=0
  for(let i=0;i<96;i++){
   const before=f.grounded
   f.step({...run,jump:true},0)
   if(before&&!f.grounded)count++
   apex=Math.max(apex,f.feet.y)
  }
  expect(count).toEqual(1)
  expect(apex).toBeGreaterThan(.74)
  expect(f.feet.z).toBeLessThan(-3)
  expect(f.grounded).toBe(true)
  expect(f.feet.y).toBe(0)
  f.start(new Vector3(2,22,17),2)
  expect(f.velocity.length()).toBe(0)
  expect(f.floorY).toEqual(22)
 })
})
