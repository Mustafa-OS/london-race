import {expect,test} from 'vitest'
import {kerbside} from '../src/world/kerbside'
import type {TileWorld} from '../src/world/tiles'

test('extra club hires keep junction approaches clear across tile and height boundaries',()=>{
 const mock={loaded:new Map([
  ['0_0',{roads:[[0,20,250,20,6,0,3,3],[247,0,247,25,5.5,0,3,3]]}],
  ['1_0',{roads:[[250,20,264,20,5,0,3,3]]}]
 ])} as unknown as TileWorld
 const clear=kerbside(mock,251,20)
 expect(clear(251,3,20)).toBe(false)
 expect(clear(247,3,24.6)).toBe(false)
 expect(clear(249,3,23.6)).toBe(false)
 expect(clear(237,3,24.9)).toBe(true)
 expect(clear(238,9,20)).toBe(true)
})
