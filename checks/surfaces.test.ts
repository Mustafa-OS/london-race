import {test,expect} from 'vitest'
import {palette} from '../src/world/palette'
import {depthField} from '../src/render/puddles'
import {readFileSync} from 'node:fs'
import {finishes} from '../src/render/surfaceAtlas'

test('surface selection preserves index winding, explicit channels and pane UVs',()=>{
 const color=new Uint8Array(4*12)
 for(let i=0;i<4;i++){
  color.set([28,28,33,255],i*4)
  color.set([23,29,41,255],16+i*4)
  color.set([28,28,33,5],32+i*4)
 }
 const indices=Uint32Array.of(0,1,2,2,3,0,4,5,6,6,7,4,8,9,10,10,11,8)
 const {dry,uv}=palette(color,indices,true)
 expect(dry).toBe(12)
 expect([...uv.slice(8,16)]).toEqual([0,0,0,255,255,255,255,0])
 expect([...indices.slice(dry)]).toEqual([2,3,0,0,1,2])
 expect(color[3]).toBe(11)
 expect(color[35]).toBe(5)
})
test('wet patches stay in place and packed arrays have every image',()=>{
 const a=depthField(),b=depthField()
 expect(Buffer.from(a.image.data!).equals(Buffer.from(b.image.data!))).toBe(true)
 expect(new Set(a.image.data!).size).toBeGreaterThan(200)
 for(const [name] of finishes)for(const channel of ['color','normal','rough']){
  expect(readFileSync('public/materials/'+name+'/'+channel+'.jpg').length).toBeGreaterThan(1000)
 }
})
