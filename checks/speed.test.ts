import {test,expect} from 'vitest'
import {summarise} from './speed'
test('average and slowest 1%',()=>{
 const r=summarise([...Array(99).fill(10),50])
 expect(r.fps).toBeCloseTo(96.2,1)
 expect(r.low1).toBeCloseTo(20,1)
})
