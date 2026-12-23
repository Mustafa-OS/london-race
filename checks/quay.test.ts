import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {TileWorld} from '../src/world/tiles'
import {unpack} from '../src/world/readTile'
import {quay,spans,guardAt} from '../src/world/quay'
import type {Pavement} from '../src/world/pavement'
test('Victoria Embankment follows the actual river with a clear walk at Westminster Pier',()=>{
 const read=(file:string)=>JSON.parse(readFileSync('public/'+file,'utf8'))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 const floors=new Map<string,Pavement>()
 w.pavement=(i,j)=>floors.get(i+'_'+j)
 for(const key of ['-1_-1','-1_-2']){
  const bytes=Uint8Array.from(readFileSync('public/tiles/'+key+'/near.glb')).buffer
  floors.set(key,unpack(bytes,'near').floor!)
 }
 const pieces=[...spans(w)],scene=new T.Scene()
 const show=quay(scene,w,new T.MeshStandardMaterial())
 const pt=new T.Vector3(-157,4,-131.6)
 show(pt);show(pt)
 expect(scene.children[0].children.length).toBe(2)
 expect(pieces.length).toBeGreaterThan(60)
 for(const {x,y,z} of pieces){
  expect(guardAt(w,x,y,z,.288,1.7)).toBe(true)
  expect(w.wet(x,z)).toBe(false)
 }
 for(let i=0;i<22;i++)expect(guardAt(w,-157-i,4,-131.6-i*.066,.4,1.87)).toBe(false)
})

import {pierGate} from '../src/world/quay'
test('the river path follows the actual shore and a newly installed pier opens a gate',()=>{
 const read=(file:string)=>JSON.parse(readFileSync('public/'+file,'utf8'))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 const floors=new Map<string,Pavement>()
 w.pavement=(i,j)=>floors.get(i+'_'+j)
 for(const key of ['-1_-2','-1_-3','0_-2']){
  const bytes=Uint8Array.from(readFileSync('public/tiles/'+key+'/near.glb')).buffer
  floors.set(key,unpack(bytes,'near').floor!)
  w.loaded.set(key,read('tiles/'+key+'/collision.bin'))
 }
 const scene=new T.Scene()
 const show=quay(scene,w,new T.MeshStandardMaterial()),p=new T.Vector3(-134,6,-420)
 w.expand()
 for(let i=0;i<32;i++)show(p)
 const detail=scene.children.find(m=>m.name==='Thames Path') as T.InstancedMesh
 expect(detail.count).toBeGreaterThan(18)
 const m=new T.Matrix4(),v=new T.Vector3()
 let tested=0
 for(let i=0;i<detail.count;i++){
  detail.getMatrixAt(i,m)
  v.setFromMatrixPosition(m)
  expect(w.wet(v.x,v.z)).toBe(false)
  expect(guardAt(w,v.x,v.y,v.z,.28,1.72)).toBe(true)
  if(Math.abs(v.z+459)<3){
   tested++
   pierGate(w,v.x,v.z)
   const d=detail.count
   show(p)
   expect(detail.count).toBeLessThan(d)
   expect(guardAt(w,v.x,v.y,v.z,.29,1.72)).toBe(false)
   break
  }
 }
 expect(tested).toBe(1)
})

import {fitRail} from '../src/world/quay'
test('the trimmed balustrade meets each side of a 1.78 m walk across a sloping quay',()=>{
 for(const sign of [-1,1]){
  const base={x:1.25*sign,y:5+sign*.05,z:0,u:1,v:0,d:2.5,rise:.1,lamp:true}
  const r=fitRail(base,[[0,2.1,0,-1]])
  expect(r.open).toBeFalsy()
  expect(Math.abs(r.x)-r.d*.5).toBeCloseTo(.927)
  expect(Math.abs(r.x)+r.d*.5).toBeCloseTo(2.5)
  expect(r.y).toBeCloseTo(5+r.x*.04)
  expect(r.rise/r.d).toBeCloseTo(.04)
  expect(r.lamp).toBeFalsy()
  expect(fitRail(base,[[0,0]]).d).toBeCloseTo(1.106)
 }
})
