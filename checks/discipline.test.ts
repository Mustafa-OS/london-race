import {expect,test} from 'vitest'
import {marshal} from '../src/game/progress'
import {survey} from '../src/game/rounds'
import {sectors} from '../src/game/splits'
import {Car} from '../src/move/car'
import type {TileWorld} from '../src/world/tiles'

test('five consecutive seconds outside the corridor, with no gate credit or paused time',()=>{
 const s=survey([[0,0],[0,-1000]]),m=marshal(s,1)
 const outside=()=>m.update([11,-125],0,20,1/60)
 for(let i=0;i<120;i++)m.update(s.at(i),0,20)
 for(let i=0;i<270;i++)outside()
 expect(m.secondsLeft).toBeCloseTo(.5)
 m.update([0,-122],0,10,1/60)
 expect(m.secondsLeft).toBe(5)
 for(let i=0;i<300;i++)outside()
 expect(m.penalty).toBe(false)
 expect(m.passed).toBe(0)
 outside()
 expect(m.penalty).toBe(true)
 m.reset(75)
 expect(m.metres).toBeLessThanOrEqual(65)
 expect(m.off).toBe(false)
 expect(m.penalty).toBe(false)
})
test('a penalty can rewind gates, a lap and sector times without advancing a trailing driver',()=>{
 const s=survey([[0,0],[0,-900],[0,-1800]]),m=marshal(s,2),times=sectors(m.gates.length,2)
 for(let i=0;i<=1200;i++){m.update(s.at(i),0,20);times.cross(m.passed,i/20)}
 expect(m.lap).toBe(2)
 m.reset(425)
 times.rewind(m.passed)
 expect(m.metres).toBeLessThanOrEqual(415)
 expect(m.lap).toBe(1)
 expect(times.stamps).toHaveLength(1)
 m.reset(800)
 expect(m.metres).toBeLessThan(415)
 for(let i=m.index;i<=s.last;i++){m.update(s.at(i),0,20);times.cross(m.passed,60+i/20)}
 expect(times.stamps).toHaveLength(6)
 expect(m.remaining).toBe(0)
})
test('event boost engages on its own and keeps pulling at the ordinary top speed',()=>{
 const w={readyAt:()=>true,surface:()=>({y:8,kind:1}),solid:()=>false} as unknown as TileWorld
 const c=new Car(w)
 const input={throttle:1,steer:0,brake:0,handbrake:false,boost:false}
 c.boost.reset(true)
 for(let i=0;i<400;i++)c.step(input)
 expect(c.speed).toBeCloseTo(25.8)
 c.boost.add()
 for(let i=0;i<150;i++){
  c.step({...input,throttle:0,boost:true})
  expect(c.boost.active).toBe(true)
  expect(c.speed).toBeLessThanOrEqual(30)
 }
 expect(c.speed).toBe(30)
 expect(c.boost.charge).toBe(0)
 c.step(input)
 expect(c.speed).toBeGreaterThan(29)
 c.boost.add()
 c.step({...input,boost:true,brake:1})
 expect(c.boost.active).toBe(false)
 expect(c.boost.charge).toBe(2.5)
 c.clearMotion()
 c.step({...input,throttle:0,boost:true})
 expect(c.speed).toBeGreaterThan(0)
})

test('rejoins down the same straight without credit while off course or skipping an unseen gate',()=>{
 const s=survey([[0,0],[0,-1000]]),m=marshal(s,1)
 for(let t=0;t<=20;t++)m.update(s.at(t),0,15,1/60)
 for(let t=1;t<=210;t++){
  m.update([11,-20-t/3],0,20,1/60)
  expect(m.metres).toBe(20)
  expect(m.off).toBe(true)
 }
 expect(m.rejoin).toBeGreaterThan(90)
 expect(m.passed).toBe(0)
 m.update([8,-90],0,20,1/60)
 expect(m.off).toBe(false)
 expect(m.secondsLeft).toBe(5)
 expect(m.metres).toBe(90)
 for(let t=1;t<=200;t++)m.update([11,-90-t/3],0,20,1/60)
 m.update([0,-157],0,20,1/60)
 expect(m.passed).toBe(0)
 expect(m.off).toBe(true)
 expect(m.rejoin).toBe(m.gates[0])
})
test('a stationary player cannot build up rejoin distance by waiting',()=>{
 const m=marshal(survey([[0,0],[0,-1000]]),1)
 for(let t=1;t<=260;t++)m.update([12,0],0,0,1/60)
 m.update([0,-90],0,15,1/60)
 expect(m.metres).toBe(0)
 expect(m.off).toBe(true)
})
