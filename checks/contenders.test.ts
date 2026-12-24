import {expect,test} from 'vitest'
import {grid,advance} from '../src/game/pack'
import {survey} from '../src/game/rounds'
const s=survey([[0,0],[0,-800]])
test('Expert and Pro prepare a pass before touching a slower driver and hold the chosen side',()=>{
 for(const mode of ['Expert','Pro'] as const){
  const car=grid(s,mode)[0]
  car.speed=22
  const player={metres:car.metres+17,x:car.x+.1,z:car.z-17,speed:16}
  advance(s,[car],1/60,1,player)
  expect(car.plan.pass).toBe(-1)
  player.x=car.x-.15
  advance(s,[car],1/60,1.1,player)
  expect(car.plan.pass).toBe(-1)
  advance(s,[car],1/60,1.2,player,()=>5)
  expect(car.plan.pass).toBe(0)
 }
})
test('Expert has a competitive midfield with an earned boost advantage remaining',()=>{
 const field=grid(s,'Expert')
 expect(field.filter(a=>a.plan.cruise>25).length).toBeGreaterThanOrEqual(5)
 for(const a of field){
  expect(a.plan.cruise).toBeLessThan(a.plan.boost)
  expect(a.plan.boost).toBeLessThanOrEqual(30)
  expect(a.plan.charge).toBe(0)
 }
})

test('no rival can select a faster cruising gear than the player',()=>{
 for(const level of ['Club','Expert','Pro'] as const){
  const pack=grid(s,level)
  for(const a of pack)expect(a.plan.cruise).toBeLessThanOrEqual(25.8)
 }
})
