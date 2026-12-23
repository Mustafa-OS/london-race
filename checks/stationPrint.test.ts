import {readFileSync} from 'node:fs'
import {afterAll,beforeAll,expect,test,vi} from 'vitest'
import * as T from 'three/webgpu'
import {lines} from '../src/game/transit'
import {stationEntrances} from '../src/render/entrances'
import {district,enamel,prints} from '../src/render/stationPrint'
import {entrances} from '../src/world/stations'
import {TileWorld} from '../src/world/tiles'

vi.mock('../src/render/passage',()=>({passage:()=>new T.MeshBasicMaterial()}))
vi.mock('../src/render/shopfronts',()=>({interiors:()=>({display:new T.Texture()})}))

const pages:string[][]=[]
beforeAll(()=>{
 vi.stubGlobal('document',{createElement:()=>{
  const text:string[]=[]
  pages.push(text)
  const pen=new Proxy({fillText:(s:string)=>text.push(s)},{
   get:(o,k)=>k==='fillText'?o.fillText:()=>{}
  })
  return {getContext:()=>pen}
 }})
})
afterAll(()=>vi.unstubAllGlobals())

const read=(path:string)=>JSON.parse(readFileSync('public/'+path,'utf8'))
const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
const names=new Set(lines.flatMap(row=>row.stops))

test('all entrances of a station fit on its local north-up street sheet',()=>{
 for(const name of names){
  const {x,z,keys}=district(name,w)
  expect(keys.length).toBeGreaterThan(0)
  expect(keys.length).toBeLessThanOrEqual(9)
  for(const e of entrances.filter(e=>e.name===name)){
   expect(Math.abs(e.pt[0]-x),name).toBeLessThan(176)
   expect(Math.abs(e.pt[1]-z),name).toBeLessThan(176)
  }
 }
})

test('the same printed atlas serves each entrance, with two boards and an unobstructed approach',()=>{
 for(const name of names)for(const id of district(name,w).keys){
  if(!w.loaded.has(id))w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 }
 const first=pages.length
 const scene=new T.Scene(),show=stationEntrances(scene,w)
 for(const {pt:[x,z]} of entrances)show(new T.Vector3(x,0,z))
 expect(scene.children.length).toBe(entrances.length)
 const materials=new Set<T.Material>()
 for(const root of scene.children){
  const mesh=root.getObjectByName('Enamel') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  materials.add(mesh.material)
  const {position,uv}=mesh.geometry.attributes
  const cards=new Set<string>()
  for(let k=0;k<position.count;k++){
   const x=position.getX(k),y=position.getY(k),z=position.getZ(k)
   if(Math.abs(x)<1&&z> -4.6)expect(y).toBeGreaterThan(2.3)
   for(const [name,[u,v]] of Object.entries(prints))
    if(Math.abs(uv.getX(k)-u)<1e-5&&Math.abs(uv.getY(k)-v)<1e-5)cards.add(name)
  }
  expect([...cards]).toEqual(expect.arrayContaining(['name','area','route']))
 }
 expect(materials.size).toBe(names.size)
 const sheets=pages.slice(first).filter(text=>text.includes('Local streets'))
 expect(sheets).toHaveLength(names.size)
 for(const text of sheets){
  expect(text).toContain('Station entrances')
  expect(text).toContain('Tube services')
  expect(text).toEqual(expect.arrayContaining([...names]))
 }
})

test('a partial map fills in when the last district tile arrives, then stops uploading',()=>{
 const scene=new TileWorld(w.index,w.places)
 const {keys}=district('Westminster',scene)
 const print=enamel('Westminster',scene),texture=print.material.map!
 print.refresh()
 const first=texture.version
 for(const key of keys){
  print.refresh()
  expect(texture.version).toBe(first)
  scene.loaded.set(key,read('tiles/'+key+'/collision.bin'))
 }
 print.refresh()
 expect(texture.version).toBe(first+1)
 scene.loaded.clear()
 print.refresh()
 expect(texture.version).toBe(first+1)
})
