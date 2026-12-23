import {expect,test} from 'vitest'
import {detailLevel} from '../src/world/tiles'

test('approaching the city preserves ranges and turning back retains detailed tiles',()=>{
 for(const [radius,level,outer] of [[500,'near','mid'],[1500,'mid','far'],[2580,'far','']] as const){
  expect(detailLevel(radius-.05,outer)).toBe(level)
  expect(detailLevel(radius+.05)).toBe(outer)
  expect(detailLevel(radius+89.9,level)).toBe(level)
  expect(detailLevel(radius+90,level)).toBe(outer)
 }
 expect(detailLevel(8000,'near')).toBe('')
 expect(detailLevel(800,'near')).toBe('mid')
})
