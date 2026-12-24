import {afterEach,beforeEach,expect,test,vi} from 'vitest'
import * as T from 'three/webgpu'
import {climate,conditions,cycleLength,day,gripLoss,mist,night,rain,shower,waterFilm,weatherKeys} from '../src/render/climate'
import {resurfacing} from '../src/render/resurfacing'
import {tyreSpray} from '../src/render/tyreSpray'
import type {Car} from '../src/move/car'

vi.mock('../src/render/post',()=>({radial:()=>null}))
beforeEach(()=>{vi.stubGlobal('localStorage',{getItem:()=>null})})
afterEach(()=>{climate().set('sunset',true);vi.unstubAllGlobals()})

const weather=()=>[day.value,night.value,rain.value,waterFilm.value,mist.value]
test('wet grip and visibility follow the same timeline at different frame rates, including after a pause',()=>{
 const air=climate()
 for(const scene of weatherKeys){
  air.set(scene,true)
  expect(air.update(0,false)).toBeCloseTo(gripLoss(scene))
 }
 air.set('shifting',true)
 const sequence=[]
 for(let s=1;s<=cycleLength;s++){
  const grip=air.update(1,true)
  expect(grip).toBeGreaterThanOrEqual(0)
  expect(grip).toBeLessThanOrEqual(1)
  sequence.push(weather())
  air.update(29,false)
  expect(weather()).toEqual(sequence.at(-1))
 }
 expect(sequence.at(-1)).toEqual([0,0,0,1,0])
 expect(sequence[20][2]).toBe(conditions.sunshower.rain)
 expect(sequence[151][2]).toBe(0)
 expect(sequence[151][3]).toBeGreaterThan(.9)
 expect(sequence[151][4]).toBe(1)
 expect(sequence[220][3]).toBe(0)
 for(const target of sequence){
  for(let i=0;i<60;i++)air.update(1/60,true)
  weather().forEach((v,k)=>expect(v).toBeCloseTo(target[k],7))
 }
})

test('moving rain wraps in world space and scales with the forecast',()=>{
 const air=climate(),scene=new T.Scene(),step=shower(scene)
 const camera=new T.Vector3(1600,9,-103),v=new T.Vector3(35,0,-23)
 const lines=scene.children[0] as T.LineSegments
 air.set('shower',true)
 step(camera,v,1/60)
 const {attributes,drawRange}=lines.geometry
 const count=drawRange.count,first=attributes.position.getX(0)
 expect(lines.visible).toBe(true)
 expect(attributes.position.getY(1)).toBeGreaterThan(attributes.position.getY(0))
 camera.x+=.1;step(camera,v,0)
 expect(attributes.position.getX(0)).toBeCloseTo(first,4)
 camera.set(-3600,11,1500);step(camera,v,.03)
 for(let j=0;j<count;j+=2){
  if(Math.abs(attributes.position.getX(j)-camera.x)>24)throw Error('drop outside rain volume')
 }
 air.set('sunshower',true);step(camera,v,1/60)
 expect(drawRange.count).toBeGreaterThan(0)
 expect(drawRange.count).toBeLessThan(count)
 air.set('fog',true);step(camera,v,1/60)
 expect(lines.visible).toBe(false)
})

test('wake responds to brake lamps and boost, vanishes on a clean dry run, respects the spray setting',()=>{
 const air=climate(),platform=new T.Group()
 const step=tyreSpray(platform,'sport')
 const c={speed:30,slip:0,angle:0,longitudinal:0,lateral:0,boost:{intensity:0}} as Car
 const plume=platform.children[0] as T.Mesh
 const colour=plume.geometry.attributes.color
 air.set('midnight',true);step(c,1/60,true)
 expect(plume.visible).toBe(true)
 const light=()=>Array.from({length:colour.count},(_,i)=>colour.getX(i)-colour.getZ(i)).reduce((a,b)=>a+b)
 const baseline=light()
 c.longitudinal=-10;step(c,0,true)
 expect(light()).toBeGreaterThan(baseline)
 c.boost.intensity=1;step(c,0,true)
 expect(light()).toBeLessThan(baseline)
 air.set('clear',true);step(c,.016,true)
 expect(plume.visible).toBe(false)
 c.slip=.4;step(c,.016,true)
 expect(plume.visible).toBe(true)
 step(c,.016,false)
 expect(plume.visible).toBe(false)
})

test('road repairs have distinct sealant and exposed aggregate, stable across reloads and filtered at speed',()=>{
 const map=resurfacing(),other=resurfacing()
 expect(map.wrapS).toBe(T.RepeatWrapping)
 expect(map.wrapT).toBe(T.RepeatWrapping)
 expect(map.generateMipmaps).toBe(true)
 const bytes=map.image.data!
 let asphalt=0,seams=0,aggregate=0
 for(let i=0;i<bytes.length;i+=4){
  if(bytes[i]===128)asphalt++
  if(bytes[i+1]>128)seams++
  if(bytes[i+2]>128)aggregate++
 }
 expect(asphalt).toBeGreaterThan(bytes.length/8)
 expect(seams).toBeGreaterThan(500)
 expect(aggregate).toBeGreaterThan(seams)
 expect(bytes.every((v,i)=>v===other.image.data![i])).toBe(true)
})

test('two room members get the same driving conditions despite loading and pause time',()=>{
 const air=climate()
 air.set('shifting',true)
 air.update(.1,true,false,-2.1)
 expect(weather()).toEqual([0,0,0,1,0])
 air.update(.1,false,false,120)
 const paused=weather()
 expect(rain.value).toBe(1)
 air.update(.016,true,false,120+cycleLength)
 expect(weather()).toEqual(paused)
})
