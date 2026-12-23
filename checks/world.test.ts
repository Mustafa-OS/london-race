import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {TileWorld, guardSpeed} from '../src/world/tiles'
import {relative} from '../src/world/origin'
import {Vector3} from 'three/webgpu'
const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'))
test('30 m/s crossing both ways, two retries and bounded residency',async()=>{
 let failures=0
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>{
  if(failures<2){failures++;throw Error('retry')}
  return json(path)
 })
 const p=new Vector3(-3700,0,-600)
 expect(guardSpeed(30,w.readyAt(p))).toBeLessThan(30)
 for(const dir of [1,-1]){
  for(let n=0;n<700;n++){
   w.update(p,new Vector3(dir*30,0,0))
   await w.settled()
   expect(w.readyAt(p)).toBe(true)
   expect(Number.isFinite(w.heightAt(p.x,p.z))).toBe(true)
   expect(w.loaded.size).toBeLessThan(90)
   p.x+=dir*10
  }
 }
 expect(failures).toBe(2)
 expect(process.memoryUsage().rss).toBeLessThan(3e9)
})
test('stationary position at 9 km',()=>{
 const p=new Vector3(9000.0012,0,0)
 expect(relative(p).distanceTo(relative(p.clone()))).toBeLessThan(.001)
 expect(Math.abs(Math.fround(relative(p).x)-relative(p).x)).toBeLessThan(.001)
})
