import {test,expect} from 'vitest'
import {overlap} from '../src/game/contact'
const base={x:0,z:0,y:0,speed:25,w:1,l:2.3,angle:0}
test('bumper approach transfers speed, including when the player is struck from behind',()=>{
 const slow={...base,z:-4.45,speed:10}
 const front=overlap(base,slow)!,rear=overlap(slow,base)!
 expect(front.depth).toBeCloseTo(.15)
 expect(front.closing).toBe(15)
 expect(front.playerSpeed).toBeLessThan(25)
 expect(front.rivalSpeed).toBeGreaterThan(10)
 expect(rear.playerSpeed).toBeCloseTo(front.rivalSpeed)
 expect(rear.nz).toBe(-front.nz)
})
test('side-by-side, bridge separation and exiting contact',()=>{
 expect(overlap(base,{...base,x:2.05})).toBeUndefined()
 expect(overlap(base,{...base,y:3})).toBeUndefined()
 expect(overlap(base,{...base,z:-4,speed:29})!.closing).toBe(0)
 const glance=overlap({...base,slip:-.15},{...base,x:1.91})!
 expect(glance.closing).toBeGreaterThan(3)
 expect(glance.side).toBe(-1)
 expect(glance.playerSpeed).toBeLessThan(base.speed)
})
test('rotating both cars preserves depth and speed, including opposite approaches',()=>{
 for(let i=0;i<90;i++){
  const angle=i/13
  const hit=overlap({...base,angle},{...base,x:-4*Math.sin(angle),z:-4*Math.cos(angle),angle:angle+Math.PI})!
  expect(hit.depth).toBeCloseTo(.6)
  expect(hit.closing).toBeCloseTo(50)
  expect(hit.playerSpeed).toBeGreaterThanOrEqual(-7)
  expect(hit.rivalSpeed).toBeGreaterThanOrEqual(0)
 }
})
