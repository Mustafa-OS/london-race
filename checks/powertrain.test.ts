import {expect,test} from 'vitest'
import {transmission} from '../src/ui/powertrain'

test('gear changes unload the engine, hold the new gear near its shift point and reset for reverse',()=>{
 const hatch=transmission()
 const before=hatch(0,11,'hatch',1,0)
 const shift=hatch(.1,11.4,'hatch',1,0)
 expect(before.gear).toBe(0)
 expect(shift.gear).toBe(1)
 expect(shift.firing).toBeLessThan(before.firing)
 expect(shift.load).toBeLessThan(.5)
 for(let t=.15;t<3;t+=.05){
  expect(hatch(t,11+Math.sin(t*10)*.5,'hatch',1,0).gear).toBe(1)
 }
 expect(hatch(4,6,'hatch',1,0).gear).toBe(0)
 expect(hatch(6,14,'hatch',1,0).gear).toBe(1)
 expect(hatch(6.05,-3,'hatch',1,0).gear).toBe(0)
})

test('electric motor pitch stays continuous and petrol, diesel and outboards sound different',()=>{
 const voice=transmission()
 let f=0
 for(let speed=0;speed<=30;speed++){
  const next=voice(speed,speed,'electric',1,0).firing
  expect(next).toBeGreaterThan(f)
  f=next
 }
 const pitches=['hatch','sport','taxi','boat','electric'] as const
 expect(new Set(pitches.map(mode=>voice(32,7,mode,.7,0).firing)).size).toBe(5)
})
