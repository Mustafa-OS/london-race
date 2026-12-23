import {test,expect} from 'vitest'
import {advance} from '../src/world/traffic'
test('bus leaves two metres from the parked bumper',()=>{
 let x=-96
 for(let i=0;i<2400;i++){
  const next=advance(x,0,1/60)
  expect(next-x).toBeLessThanOrEqual(9/60+.0001)
  x=next
 }
 expect(x).toBeLessThanOrEqual(-6-2-2)
 expect(x).toBeGreaterThan(-11)
})
