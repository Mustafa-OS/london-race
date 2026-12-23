import {test,expect} from 'vitest'
import {elevations} from '../src/world/facades'
import {unpack} from '../src/world/readTile'
import {readFileSync} from 'node:fs'

test('all eight kits generate different elevations from the same wall, including physical reveals',()=>{
 const counts=new Set<string>()
 for(let style=0;style<8;style++){
  const face=[0,0,12,0,10,10.2,31,10,style,0x035a4338,0xd7cca3,6,0,324,1,1]
  const output=elevations([face])
  expect(output.length).toBeGreaterThanOrEqual(3)
  expect(output[0].range).toBe(0)
  const centres=output[0].pose.filter((_,i)=>i%8===2)
  expect(centres.some(z=>z<0)).toBe(true)
  expect(output[0].tint[3]%8).toBe(style)
  counts.add([output[0].pose[3],output[0].pose[6],output[0].tint[3]%8].join(','))
  for(const batch of output){
   expect(batch.tint.length*2).toEqual(batch.pose.length)
   expect(batch.pose.every(Number.isFinite)).toBe(true)
   for(let i=0;i<batch.pose.length;i+=8){
    const p=batch.pose
    expect(p[i+3]>0&&p[i+6]>0).toBe(true)
    expect(p[i+7]>0).toBe(batch.range>0)
    expect(Math.hypot(p[i+4],p[i+5])).toBeCloseTo(1)
   }
  }
 }
 expect(counts.size).toBe(8)
})

test('the pilot carries signs, windows, kerbs and paint on separate surfaces',()=>{
 const d=Uint8Array.from(readFileSync('public/tiles/-4_-4/near.glb')).buffer
 const {fronts,colors,index,dry}=unpack(d,'near')
 expect(fronts[0].tint.filter((v,i)=>i%4===3&&v>=80&&v<144).length).toBeGreaterThan(15)
 expect(fronts[0].tint.some((v,i)=>i%4===3&&v<8)).toBe(true)
 expect(fronts[0].tint.some((v,i)=>i%4===3&&v>=16&&v<36)).toBe(true)
 expect(index.subarray(dry).some(i=>colors[4*i+3]===31)).toBe(true)
 expect(index.subarray(0,dry).some(i=>colors[4*i+3]===15)).toBe(true)
})
