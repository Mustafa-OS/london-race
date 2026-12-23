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
