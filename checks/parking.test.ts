import {expect,test} from 'vitest'
import {Vector3} from 'three/webgpu'
import {stock,bodyGeometry} from '../src/world/parking'
import {bike} from '../src/move/bike'
import type {TileWorld} from '../src/world/tiles'

test('docked bikes are stable, evenly spaced, and never include the rider',()=>{
 const w={loaded:new Map([['0_0',{props:[['dock',4,5.2,3,0,0],['sport',61,7,9,1,0]]}]])} as unknown as TileWorld
 const a=stock(w,new Vector3(),12),b=stock(w,new Vector3(2,0,3),80)
 expect(a.length).toBe(4)
 expect(new Set(a.map(s=>s.id)).size).toBe(4)
 expect(b).toEqual([...a,expect.objectContaining({mode:'sport',angle:1})])
 for(let j=1;j<a.length;j++){
  expect(a[j].position.distanceTo(a[j-1].position)).toBeGreaterThan(.78)
 }
 const body=bodyGeometry(bike().root)
 expect(body.boundingBox!.max.y).toBeLessThan(1.27)
 expect(body.boundingBox!.min.y).toBeCloseTo(0,1)
 expect(body.index!.count).toBeGreaterThan(1000)
})
