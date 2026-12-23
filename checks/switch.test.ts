import {test,expect} from 'vitest'
import {canSwap,boatStep,optionsAt,tunings} from '../src/move/options'
import {Car} from '../src/move/car'
import {TileWorld} from '../src/world/tiles'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three/webgpu'
const read=(p:string)=>JSON.parse(readFileSync('public'+p,'utf8'))
test('all swaps require a matching offer, no midriver swap',()=>{
 for(const a of ['boat','bike','hatch','sport','taxi','electric'] as const)for(const b of ['boat','bike','hatch','sport','taxi','electric'] as const){
  expect(canSwap(a,b,[a,b])).toBe(a!==b)
  expect(canSwap(a,b,[])).toBe(false)
 }
 expect(optionsAt([350,250],[])).toEqual([])
 expect(new Set(Object.values(tunings).map(v=>v.turn)).size).toBe(6)
})
test('boat ignores decks under mapped bridges and Millennium admits only bikes',async()=>{
 const w=new TileWorld(read('/tiles/index.json'),read('/map/places.json'),async path=>read(path))
 const c=new Car(w)
 const input={throttle:1,steer:0,brake:0,handbrake:false}
 for(const [x,z] of [[-35,-12],[150,-653],[457,-825],[1050,-986],[1300,-990],[1554,-1030],[1810,-965],[2055,-962],[2285,-888],[3173,-615]]){
  const p=new Vector3(x,1.2,z)
  expect(w.wet(x,z)).toBe(true)
  c.kind='boat';c.position.copy(p);c.speed=25
  boatStep(c,input)
  expect(c.position.distanceTo(p)).toBeGreaterThan(.4)
  expect(c.speed).toBeLessThanOrEqual(25)
 }
 c.position.set(1552.3,10,-916)
 w.update(c.position,{x:0,z:0});await w.settled()
 c.kind='car';c.angle=-.0145;c.speed=6
 c.step(input);expect(c.speed).toBeLessThan(0)
 c.kind='bike';c.tune=tunings.bike;c.speed=0
 for(let i=0;i<1300;i++)c.step(input)
 expect(c.speed).toBeLessThanOrEqual(13)
 expect(c.position.z).toBeLessThan(-1170)
})
