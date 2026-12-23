import {expect,test} from 'vitest'
import {elevations,frontRailings} from '../src/world/facades'
import {highStreet} from '../src/world/trade'

const face=(style:number,seed:number,trade=0,length=54)=>
 [0,0,length,0,10,10.6,29,10,style,0x035a4338,0xd7cca3,5,trade,seed,1,0,0,0,3,0]

test('a shop window on each side of a doorway looks into a different part of the same set',()=>{
 const [glass]=elevations([face(0,0,3,7)])
 const displays:number[][]=[]
 for(let i=0;i<glass.tint.length;i+=4){
  const slot=glass.tint[i+3]
  if(slot>=25&&slot<=27)displays.push([slot,glass.tint[i],glass.tint[i+2]])
 }
 expect(displays).toHaveLength(2)
 expect(displays[0][0]).toBe(displays[1][0])
 expect(displays[0][1]).not.toBe(displays[1][1])
 expect(displays[0][2]).toBe(displays[1][2])
})

test('long mansion and office blocks get several entrances with matching gaps in the area fence',()=>{
 for(const style of [0,1,2,3]){
  const data=face(style,147,0,83)
  const rails:number[][]=[]
  frontRailings([data],(...segment)=>rails.push(segment))
  const strips=rails.filter(r=>r[6]>.45)
  expect(strips.length).toBeGreaterThan(2)
  let length=0
  const trim=elevations([data]).filter(b=>b.range>0)
  for(const [x,z,u,v,y0,y1,r] of strips){
   expect(z-r).toBeCloseTo(-.965)
   expect(v).toBeCloseTo(z)
   expect(y0).toBeCloseTo(10+.6*x/83)
   expect(y1).toBeCloseTo(10+.6*u/83)
   length+=u-x
  }
  let visible=0
  for(const {pose} of trim)for(let i=0;i<pose.length;i+=8){
   if(Math.abs(pose[i+2]+.83)>.001||Math.abs(pose[i+7]-.27)>.001)continue
   visible+=pose[i+3]
   const x=pose[i]
   expect(strips.some(([a,,b])=>a<x&&x<b)).toBe(true)
  }
  expect(visible).toBeCloseTo(length)
 }
})

test('rail strips keep the correct side of an oblique wall and exclude sites without a fence',()=>{
 const front=face(3,147)
 front[2]=32.4
 front[3]=43.2
 const strips:number[][]=[]
 frontRailings([front],(...r)=>strips.push(r))
 expect(strips.some(r=>r[6]===.201)).toBe(true)
 for(const [x,z,u,v,,,radius] of strips){
  expect(.8*x-.6*z).toBeCloseTo(radius===.201?.899:radius)
  expect(.8*u-.6*v).toBeCloseTo(radius===.201?.899:radius)
 }
 const unavailable=[[7,13],[8,5],[12,2],[14,0],[18,1.4],[19,3]].map(([i,v])=>{
  const f=front.slice()
  f[i]=v
  return f
 })
 const blocked:number[][]=[]
 frontRailings(unavailable,(...r)=>blocked.push(r))
 expect(blocked).toHaveLength(0)
})

test('shop doors and display cases use independent glazing and tall windows gain fanlights',()=>{
 for(const trade of [1,2,3]){
  const f=face(3,17,trade,46)
  f[16]=2
  const [glass]=elevations([f])
  const panes=Array.from(glass.tint).filter((_,i)=>i%4===3)
  expect(panes.some(id=>id>=16&&id<31)).toBe(true)
  expect(panes.some(id=>id===32)).toBe(true)
  expect(panes.some(id=>id===33)).toBe(true)
  for(const [i,id] of panes.entries())if(id>=16&&id<=32){
   expect(glass.pose[i*8+6]).toBeLessThanOrEqual(3.1)
   if(id===32)expect(glass.pose[i*8+3]).toBeLessThanOrEqual(2.1)
  }
 }
})

test('upper bays have grouped window patterns and a distinct principal opening',()=>{
 for(const style of [0,1,2,3]){
  const [glass]=elevations([face(style,91)])
  const widths=new Set<number>(),layouts=new Set<number>()
  for(let j=0;j<glass.pose.length;j+=8){
   if(glass.pose[j+1]<15||glass.pose[j+1]>17||glass.tint[j/2+3]>=80)continue
   widths.add(glass.pose[j+3])
   layouts.add(glass.tint[j/2+2]&3)
  }
  expect(widths.size).toBeGreaterThan(1)
  expect(layouts.size).toBeGreaterThan(1)
 }
})

test('boutiques sharing a sightline avoid repeated clothes rails in different colours',()=>{
 const shop=highStreet()
 const choices=[shop(0,0,1,1),shop(10,0,1,4),shop(0,14,1,7)]
 expect(choices.filter(p=>[0,3,6].includes(p.scene))).toHaveLength(1)
})

test('a glass lobby has a continuous view into reception across both door leaves',()=>{
 for(const style of [5,6]){
  const [glass]=elevations([face(style,137)])
  const slots=glass.tint.filter((_,i)=>i%4===3)
  expect(Array.from(slots).filter(id=>id===34)).toHaveLength(1)
  expect(slots).toContain(33)
 }
})
