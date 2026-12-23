import {test,expect} from 'vitest'
import {entrance,houseDoors,canopy,hopper,sillPlanter,mansion} from '../src/world/frontage'

test('wide terraces keep a separate entrance for each group of bays',()=>{
 for(let n=8;n<24;n++){
  const doors=[...houseDoors(n,1,245,2.4,14)]
  expect(doors.length).toBe(Math.round(n/3))
  for(let j=0;j<doors.length;j++){
   expect(doors[j]).toBeGreaterThanOrEqual(0)
   expect(doors[j]).toBeLessThan(n)
   if(j)expect(doors[j]-doors[j-1]).toBeGreaterThanOrEqual(2)
  }
  expect(houseDoors(n,5,245,1.7,22).size).toBe(1)
 }
})

test('joinery stays attached to narrow footways and wide stucco entrances have porticoes',()=>{
 const lengths:number[]=[]
 for(const space of [1.12,3.2]){
  const extents:number[]=[]
  const panes:number[]=[]
  entrance((_,s,y,w,h,d,f)=>{extents.push(f+d*.5);expect(w*h*d).toBeGreaterThan(0)},
   (s,y,width,height)=>panes.push(width*height),0,4.56,7.89,2.53,space,1324,0,0xaf8b70,0xf5c062)
  expect(panes.length).toBeGreaterThan(0)
  expect(extents.length).toBeGreaterThan(33)
  expect(Math.max(...extents)).toBeLessThan(space)
  lengths.push(Math.max(...extents))
 }
 expect(lengths[1]-lengths[0]).toBeGreaterThan(.66)
})

test('shop arms, plants, hoppers and mansion bays use finite physical sections',()=>{
 let count=0
 const box=(_:boolean,...values:(number|undefined)[])=>{
  expect(values.every(Number.isFinite)).toBe(true)
  expect(values.slice(2,5).every(d=>d!>0)).toBe(true)
  count++
 }
 canopy(box,2,4,2.7,12,0x385640)
 hopper(box,1,2,17,12)
 sillPlanter(box,1,2,1.2,.28,223)
 mansion(box,0,5,18,2.48,9,1321,0x654542)
 expect(count).toBeGreaterThan(68)
})
