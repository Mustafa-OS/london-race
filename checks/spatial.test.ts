import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {unpack} from '../src/world/readTile'
import {atRoads} from '../src/world/proximity'
import {clearance} from '../src/world/clearance'
import {TileWorld} from '../src/world/tiles'
const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'))
test('collision index retains every road whose kerb can reach the sample, in original order',()=>{
 for(const id of ['-1_-1','-4_-5','6_-5','0_0']){
  const roads:number[][]=json('/tiles/'+id+'/collision.bin').roads
  const [ox,oz]=id.split('_').map(s=>+s*250)
  for(let x=ox;x<ox+250;x+=10)for(let z=oz;z<oz+250;z+=10){
   const touches=([a,b,u,v,r]:number[])=>x>=Math.min(a,u)-r&&x<=Math.max(a,u)+r&&z>=Math.min(b,v)-r&&z<=Math.max(b,v)+r
   expect(atRoads(x,z,roads).filter(touches)).toEqual(roads.filter(touches))
  }
 }
})
test('all landmark parking searches finish on a clear road without the radial fallback',async()=>{
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 let calls=0
 const original=w.surface.bind(w)
 w.surface=(...args)=>{calls++;return original(...args)}
 for(const [x,z] of Object.values(w.places.landmarks)){
  w.update({x,z},{x:0,z:0});await w.settled()
  calls=0
  const p=w.safeSpotNear(x,z)
  expect(calls).toBeLessThan(500)
  expect(w.surface(p.x,p.z).kind).toBe(0)
  expect(w.solid(p.x,p.z,2.2)||w.wet(p.x,p.z)).toBe(false)
 }
})
test('worker packets preserve indices, bounds and attributes when transferred',()=>{
 const data=Uint8Array.from(readFileSync('public/tiles/0_0/near.glb')).buffer
 const tile=unpack(data,'near')
 const copy=structuredClone(tile,{transfer:[data,tile.uv.buffer]})
 expect(tile.positions.byteLength).toBe(0)
 expect(copy.colors.length).toBe(copy.bounds.count*4)
 expect(copy.positions.length).toBe(copy.bounds.count*3)
 expect(copy.uv.length).toBe(copy.bounds.count*2)
 expect(copy.index.every(i=>i<copy.bounds.count)).toBe(true)
 expect(()=>unpack(new ArrayBuffer(32),'near')).toThrow()
})

test('camera rays reject empty blocks without skipping corners or concave buildings',()=>{
 const world=new TileWorld(json('/tiles/index.json'),json('/map/places.json'))
 const walls:[number,number][][]=[[[12,16],[20,16],[20,40],[34,40],[34,51],[12,51]],
  [[70,20],[79,35],[56,35]]]
 world.loaded.set('0_0',{walls,roads:[],heights:[]})
 expect(world.solid(14,29,.55)).toBe(true)
 expect(world.solid(29,29,.55)).toBe(false)
 expect(world.solid(29,39.47,.55)).toBe(true)
 expect(world.solid(29,39.47,.12)).toBe(false)
 expect(world.solid(34.38,51.38,.55)).toBe(true)
 expect(world.solid(34.4,51.4,.55)).toBe(false)
 expect(world.solid(70,19.6,.55)).toBe(true)
 expect(world.solid(70,30,.12)).toBe(true)
 world.loaded.set('0_0',{walls:[],roads:[],heights:[]})
 expect(world.solid(70,30,.12)).toBe(false)
})

test('Hyde Park Corner arches admit walkers between stone piers',async()=>{
 const world=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 world.update({x:-2110,z:-180},{x:0,z:0})
 await world.settled()
 const {blocked}=clearance(world,()=>[])
 for(const [x,z] of [[-2055,-155],[-2055,-142],[-2183,-215],[-2172,-220],[-2150,-227],[-2138,-232]]){
  expect(world.solid(x,z,.25),[x,z].join()).toBe(true)
  expect(blocked(x,world.heightAt(x,z),z,.27,1.76)).toBe(true)
 }
 for(const [x,z] of [[-2055,-148.6],[-2178.4,-217.1],[-2160.3,-223.6],[-2142.7,-230.2]]){
  expect(world.solid(x,z,.25),[x,z].join()).toBe(false)
  expect(blocked(x,world.heightAt(x,z),z,.27,1.76),[x,z].join()).toBe(false)
 }
})

test('the park parapets follow the decks with a clear centre path',()=>{
 const world=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 const {blocked}=clearance(world,()=>[])
 for(const [x,y,z,a,r] of [[-970.91,3.54,-151.35,-1.219,1.786],[-3578.36,20.359,-518.3,1.13,9.179]]){
  expect(blocked(x,y,z,.27,1.76)).toBe(false)
  for(const s of [-1,1])expect(blocked(x+s*r*Math.sin(a),y,z+s*r*Math.cos(a),.27,1.76)).toBe(true)
 }
})

