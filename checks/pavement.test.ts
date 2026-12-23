import {expect,test} from 'vitest'
import {paving,underfoot} from '../src/world/pavement'
import {readFileSync} from 'node:fs'
import {unpack} from '../src/world/readTile'

test('sample identical triangle heights at raised edges and separate levels',()=>{
 const p:number[]=[],i:number[]=[],c:number[]=[]
 for(const [left,right,h,slot] of [[0,6,0,11],[6,9,.14,14],[0,9,-5,11],[9,20,0,16]]){
  const k=p.length/3
  for(const [x,z] of [[left,0],[right,0],[right,10],[left,10]]){
   p.push(x,h+.03*x-.06*z,z)
   c.push(0,0,0,slot)
  }
  i.push(k,k+1,k+2,k,k+2,k+3)
 }
 const data=paving(new Float32Array(p),new Uint32Array(i),new Uint8Array(c))
 expect(underfoot(data,8,4)?.finish).toBe(14)
 expect(underfoot(data,8,4)?.y).toBeCloseTo(.14,4)
 expect(underfoot(data,8,4,-4.9)?.y).toBeCloseTo(-5)
 expect(underfoot(data,8,4)?.slopeX).toBeCloseTo(.03)
 expect(underfoot(data,8,4)?.slopeZ).toBeCloseTo(-.06)
 expect(underfoot(data,12,6)?.finish).toBe(16)
 expect(underfoot(data,25,6)).toBeUndefined()
})

test('real street has a continuous cross section from slab to carriageway',()=>{
 const mesh=unpack(Uint8Array.from(readFileSync('public/tiles/7_-7/near.glb')).buffer,'near')
 const data=paving(mesh.positions,mesh.index,mesh.colors)
 const s=Array.from({length:81},(_,i)=>underfoot(data,204.01+(i-40)/10,134.28,15))
 expect(s[40]?.finish).toBe(11)
 expect(s.some(p=>p?.finish===15)).toBe(true)
 expect(s.some(p=>p?.finish===14)).toBe(true)
 expect(s.every(p=>p&&Number.isFinite(p.y))).toBe(true)
 expect(data.addresses.byteLength).toBeLessThan(500000)
})

test('grass clumps follow the triangle grade and stop at stone path edges',async()=>{
 const {tuft,lawn}=await import('../src/render/meadow')
 const geo=tuft()
 expect(geo.index!.count).toBeGreaterThan(1200)
 const p=[0,0,0,3,.09,0,3,.09,8,0,0,8]
 const ground=paving(new Float32Array(p),new Uint32Array([0,1,2,0,2,3]),new Uint8Array(Array(4).fill([0,0,0,16]).flat()))
 const world={pavement:()=>ground,terrainVersion:0}
 expect(lawn(world,2.4,5)?.slopeX).toBeCloseTo(.03)
 expect(lawn(world,2.6,5)).toBeUndefined()
 expect(lawn(world,4,5)).toBeUndefined()
})
