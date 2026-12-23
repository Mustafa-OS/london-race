import {test,expect} from 'vitest'
import * as T from 'three/webgpu'
import {prepareDistrict} from '../src/render/arrival'

test('the station streams one nearby mesh per frame and skips evicted and already resident tiles',()=>{
 const root=new T.Group(),loaded=new Set<T.BufferGeometry>(),attributes:number[]=[]
 const tile=(x:number)=>{
  const m=new T.Mesh(new T.BoxGeometry())
  m.position.x=x
  root.add(m)
  return m
 }
 const near=tile(0),mid=tile(250),far=tile(1000),old=tile(-250),dropped=tile(-500)
 loaded.add(old.geometry)
 const mock={backend:{isWebGPUBackend:true},_geometries:{
  has:(g:T.BufferGeometry)=>loaded.has(g),
  initGeometry:(g:T.BufferGeometry)=>loaded.add(g),
  updateAttribute:(_:unknown,t:number)=>attributes.push(t)
 }}
 const work=prepareDistrict(mock as unknown as T.WebGPURenderer,root,32,0)!
 root.remove(dropped)
 expect(work()).toBe(true)
 expect(loaded.has(near.geometry)).toBe(true)
 expect(loaded.has(mid.geometry)).toBe(false)
 expect(attributes).toEqual([1,1,1,2])
 expect(work()).toBe(true)
 expect(work()).toBe(false)
 expect(loaded.has(mid.geometry)).toBe(true)
 expect(loaded.has(far.geometry)).toBe(false)
 expect(loaded.has(dropped.geometry)).toBe(false)
 expect(attributes.length).toBe(8)
 mock.backend.isWebGPUBackend=false
 expect(prepareDistrict(mock as unknown as T.WebGPURenderer,root,32,0)).toBeUndefined()
})
