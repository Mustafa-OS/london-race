import {expect,test} from 'vitest'
import * as T from 'three/webgpu'
import {sections} from '../src/render/sections'

test('culling banks retain every oriented triangle and enclose all vertices across seams',()=>{
 const g=new T.BufferGeometry()
 const p=new T.Int16BufferAttribute([-32767,0,0, 32767,0,0, -31777,500,12, 32000,631,0, 12000,3,1302],3,true)
 g.setAttribute('position',p)
 g.setIndex([0,2,1,1,3,4,4,3,0,0,2,1])
 const input=g.index!.array,parts=sections(g,4,2)
 expect(parts.length).toBeGreaterThan(1)
 const keys=(idx:ArrayLike<number>)=>Array.from({length:idx.length/3},(_,i)=>[idx[i*3],idx[i*3+1],idx[i*3+2]].join('/'))
 expect(parts.flatMap(m=>keys(m.index!.array)).sort()).toEqual(keys(input).sort())
 for(const part of parts){
  expect(part.attributes.position).toBe(p)
  for(const k of part.index!.array){
   const point=new T.Vector3().fromBufferAttribute(p,k)
   expect(part.boundingBox!.containsPoint(point)).toBe(true)
   expect(point.distanceTo(part.boundingSphere!.center)).toBeLessThanOrEqual(part.boundingSphere!.radius+1e-8)
  }
 }
})
