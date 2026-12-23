import {expect,test} from 'vitest'
import {highStreet} from '../src/world/trade'

test('neighbouring shops keep distinct names and have appropriate window displays',()=>{
 const shop=highStreet()
 for(const trade of [1,2,3]){
  const row=Array.from({length:8},(_,i)=>shop(10,9*i,trade,368))
  expect(new Set(row.map(p=>p.name)).size).toBe(8)
  for(let i=1;i<row.length;i++)expect(row[i].scene).not.toBe(row[i-1].scene)
  expect(shop(700,400,trade,368)).toEqual(row[0])
  for(const {scene,etching} of row){
   expect(scene).toBeGreaterThanOrEqual([0,0,12,9][trade])
   expect(scene).toBeLessThan([0,9,15,12][trade])
   expect(etching>=211&&etching<=217).toBe(true)
  }
 }
})
