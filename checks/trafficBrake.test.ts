import {expect,test} from 'vitest'
import {advance,followSpeed,grid} from '../src/game/pack'
import {survey} from '../src/game/rounds'
import {controls} from '../src/move/input'
import {vi} from 'vitest'

test('the field queues behind a car stopped in a narrow gate without touching its bumper',()=>{
 const s=survey([[0,0],[0,-310]])
 for(const mode of ['Club','Expert','Pro'] as const){
  const pack=grid(s,mode)
  for(let t=1;t<=12*60;t++){
   advance(s,pack,1/60,t/60,{metres:155,x:0,z:-155,speed:0},i=>i>160?Infinity:Math.max(0,147-i))
   expect(Math.max(...pack.map(a=>a.metres))).toBeLessThan(150)
  }
  const front=pack.reduce((a,b)=>a.metres>b.metres?a:b)
  expect(front.metres).toBeGreaterThan(145)
  expect(front.speed).toBeLessThan(.1)
  for(let t=721;t<=24*60;t++)advance(s,pack,1/60,t/60,{metres:300,x:12,z:-300,speed:0},()=>0)
  expect(pack.every(a=>a.metres>161)).toBe(true)
 }
})
test('leaves a consistent margin when following through a narrow road',()=>{
 expect(followSpeed(20,7,15)).toBeGreaterThan(20)
 expect(followSpeed(20,5,15)).toBeLessThan(20)
 expect(followSpeed(-4,4,15)).toBe(0)
 expect(followSpeed(0,20,15)).toBeGreaterThan(followSpeed(0,15,15))
})
test('pressing recover does not also swing the camera round',()=>{
 const read=controls(new EventTarget())
 let pressed=3
 vi.stubGlobal('navigator',{getGamepads:()=>[{axes:[0,0,0],buttons:Array.from({length:12},(_,i)=>({pressed:i===pressed,value:0}))}]})
 try{
  expect(read().rear).toBe(false)
  pressed=11
  expect(read().rear).toBe(true)
 }finally{vi.unstubAllGlobals()}
})

test('low-speed lock unwinds sooner without increasing steering at speed',async()=>{
 const {Car}=await import('../src/move/car')
 const world={readyAt:()=>true,solid:()=>false,surface:()=>({y:5,kind:1})}
 function steer(speed:number){
  const c=new Car(world as unknown as import('../src/world/tiles').TileWorld)
  c.steer=-1;c.angle=0;c.speed=speed
  c.step({steer:1,throttle:0,brake:0,handbrake:false})
  return c
 }
 const slow=steer(5),fast=steer(24)
 expect(slow.steer).toBeGreaterThan(fast.steer)
 expect(fast.steer).toBeCloseTo(-1+2*fast.tune.response)
 expect(fast.angle).toBeCloseTo(-fast.steer*fast.tune.turn*Math.tanh(fast.speed/5)/(1+fast.speed*.027)/60,8)
})

test('rivals have to collect their own boost and budget it across a sprint',()=>{
 const course=survey([[0,0],[0,-850]])
 const pack=grid(course,'Expert')
 const spent=new Map(pack.map(a=>[a.k,0]))
 const first=pack[0].plan.supply.cells
 for(let t=1;t<=60*15;t++){
  advance(course,pack,1/60,t/60,{metres:0,x:30,z:0,speed:0})
  for(const a of pack){
   const {plan}=a
   const used=spent.get(a.k)!+(plan.active?1/60:0)
   spent.set(a.k,used)
   if(!plan.count)expect(plan.active).toBe(false)
   if(a.metres<first[0].at[1]*-1-3)expect(plan.charge).toBe(0)
   expect(used+plan.charge).toBeLessThanOrEqual(plan.count*2.5+.000001)
   expect(a.speed).toBeLessThanOrEqual(30)
  }
 }
 expect(pack.every(a=>a.plan.count>=1)).toBe(true)
 expect([...spent.values()].every(s=>s>1)).toBe(true)
})
