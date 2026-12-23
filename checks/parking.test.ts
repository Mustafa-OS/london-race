import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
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

test('stepped locks follow the grade, preserving all six bike positions',()=>{
 const props=[['extension',4,5.1,3,0,0],['dock2',5.6,5.2,3,0,0],['extension',7.2,5.3,3,0,0]]
 const w={loaded:new Map([['0_0',{props}]])} as unknown as TileWorld
 const rows=stock(w,new Vector3(),15)
 expect(rows).toHaveLength(6)
 expect(new Set(rows.map(s=>s.id)).size).toBe(6)
 for(let i=0;i<6;i++){
  expect(rows[i].position.x).toBeCloseTo(3.6+.8*i)
  expect(rows[i].position.y).toBeCloseTo(5.1+Math.floor(i/2)*.1)
 }
})

test('every advertised hire site has a physical rack and bikes in its loaded tile',()=>{
 const places=JSON.parse(readFileSync('public/map/places.json','utf8'))
 const files=new Map<string,{props:[string,number,number,number,number,number][]}>()
 expect(places.docks.length).toBeGreaterThanOrEqual(146)
 const unique=new Set()
 for(const [x,z] of places.docks){
  const choices=[]
  for(let i=Math.floor((x-1)/250);i<=Math.floor((x+1)/250);i++){
   for(let j=Math.floor((z-1)/250);j<=Math.floor((z+1)/250);j++){
    const key=i+'_'+j
    if(!files.has(key))files.set(key,JSON.parse(readFileSync('public/tiles/'+key+'/collision.bin','utf8')))
    for(const [k,u,,v] of files.get(key)!.props)if((k==='dock'||k==='dock2')&&Math.hypot(x-u,z-v)<.9)choices.push(k+u+'/'+v)
   }
  }
  expect(choices).toHaveLength(1)
  unique.add(choices[0])
  const bikes=stock({loaded:files} as unknown as TileWorld,new Vector3(x,0,z),1)
  expect(bikes.length).toBeGreaterThanOrEqual(2)
 }
 expect(unique.size).toBe(places.docks.length)
})
