import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {TileWorld,type Point} from '../src/world/tiles'
import {Roads,project} from '../src/game/places'
import {arrive} from '../src/game/travel'
import {Car} from '../src/move/car'
const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'))
const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
const roads=new Roads(json('/map/roads.json'))
test('map round trip, routes and safe travel to every landmark',async()=>{
 const car=new Car(w)
 expect(w.places.stations.length).toBe(30)
 for(const p of Object.values(w.places.landmarks)){
  const view=project(1000,700,.329,98,152)
  const [x,z]=view.toWorld(...view.toMap(...p))
  expect(Math.hypot(x-p[0],z-p[1])).toBeLessThan(2)
  const path=roads.route([45,-7],p)
  expect(path.length).toBeGreaterThan(0)
  await arrive(car,p)
  const q=car.position
  expect(w.wet(q.x,q.z)||w.solid(q.x,q.z,2)).toBe(false)
  expect(q.y).toBe(w.heightAt(q.x,q.z))
  expect(car.speed).toBe(0)
  expect((q.x-p[0])*Math.sin(car.angle)+(q.z-p[1])*Math.cos(car.angle)).toBeGreaterThan(0)
 }
},30000)
