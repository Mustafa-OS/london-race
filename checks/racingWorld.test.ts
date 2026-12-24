import {test,expect,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {conditions,climate,waterFilm,rain,day,night} from '../src/render/climate'
import {TileWorld,towerCoords} from '../src/world/tiles'
import {clearance} from '../src/world/clearance'
import {coursePath,rounds,survey} from '../src/game/rounds'
import {Roads} from '../src/game/places'
import {ramps} from '../src/world/ramps'
import {MeshBasicMaterial} from 'three/webgpu'

test('every weather change reaches its authored grip and light state, cycling only while driving',()=>{
 const storage=new Map()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v)})
 try{
  const air=climate()
  expect(air.key).toBe('sunset')
  air.set('clear',true)
  expect(day.value).toBe(1)
  expect(air.update(0,false)).toBe(0)
  air.set('shower')
  const partial=air.update(.23,true)
  expect(partial).toBeGreaterThan(0)
  expect(partial).toBeLessThan(1)
  expect(air.update(10,true)).toBe(1)
  expect(rain.value).toBe(1)
  air.set('shifting',true)
  air.update(90,false)
  expect(night.value).toBe(0)
  air.update(81,true)
  expect(night.value).toBe(1)
  expect(waterFilm.value).toBe(conditions.midnight.wet)
  air.save()
  expect(climate().key).toBe('shifting')
  air.set('sunset',true)
 }finally{vi.unstubAllGlobals()}
})

const read=(path:string)=>JSON.parse(readFileSync('public/'+path,'utf8'))
test('Tower Bridge Road lines up with the kerbs and collision across the full northern approach',()=>{
 const path=coursePath(new Roads(read('map/roads.json')),rounds.find(r=>r.id==='city')!)
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 for(const id of ['12_-4','13_-4','12_-3','13_-3'])w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const {blocked}=clearance(w,()=>[])
 const data=survey(path)
 let last=0,count=0
 for(const [x,z] of data.points){
  const {s,u}=towerCoords(x,z)
  if(x<3100||s< -231||s> -163)continue
  const y=w.heightAt(x,z)
  expect(Math.abs(u-12.72*(s+163)/69)).toBeLessThan(.4)
  if(last)expect(Math.abs(y-last)).toBeLessThan(.05)
  expect(blocked(x,y+.1,z,2.2,1.26)).toBe(false)
  last=y;count++
 }
 expect(count).toBeGreaterThan(65)
 const geo=ramps(new MeshBasicMaterial(),new MeshBasicMaterial()).geometry
 const p=geo.attributes.position
 let edges=0
 for(let i=0;i<p.count;i++){
  const {u,s}=towerCoords(p.getX(i),p.getZ(i))
  if(Math.abs(s+232)<.04&&Math.abs(p.getY(i)-10.17)<.015&&Math.abs(Math.abs(u+12.72)-5.79)<.02)edges++
 }
 expect(edges).toBeGreaterThanOrEqual(2)
})

test('Lancaster Place crosses the underpass on both halves of Waterloo Bridge',()=>{
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 w.loaded.set('0_-5',read('tiles/0_-5/collision.bin'))
 const {blocked}=clearance(w,()=>[])
 for(const side of [-5,5]){
  let last=14.7
  for(let s=-117;s<6;s++){
   const x=175+.475*s+.88*side,z=-1065+.88*s-.475*side
   const y=w.surface(x,z,last).y
   expect(Math.abs(y-last)).toBeLessThan(.15)
   expect(blocked(x,y+.13,z,1.08,1.28)).toBe(false)
   last=y
  }
 }
})
