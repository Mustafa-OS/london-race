import {expect,test} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import {DataUtils,Vector3} from 'three'
import {bake} from '../src/render/crowd.worker'
import {walkCycle} from '../src/render/pedestrianStride'

test('street and platform shoes land, stay planted in world space and clear the pavement while swinging',async()=>{
 const folder='public/materials/people/'
 const models=readdirSync(folder).filter(file=>file.endsWith('.glb'))
 expect(models.length).toBe(10)
 for(const file of models){
  const b=await bake(Uint8Array.from(readFileSync(folder+file)).buffer,file.slice(0,-4))
  const half=DataUtils.fromHalfFloat
  // Validate both cheering gestures for every body. Hands must rise above
  // the head while shoes remain on the floor throughout the transition.
  expect(b.cheers.length).toBe(6*8*b.stride)
  expect(b.cheers.byteOffset).toBe(b.poses.byteLength)
  expect(b.cheers.buffer).toBe(b.poses.buffer)
  expect(b.cheerSoles.buffer).toBe(b.soles.buffer)
  for(let f=0;f<6;f++){
   expect(b.cheerSoles[6*f+1],file).toBeLessThan(.025)
   expect(b.cheerSoles[6*f+4],file).toBeLessThan(.025)
   if(f%3===0)continue
   let top=0
   for(let i=0;i<b.position.length/3;i++)top=Math.max(top,half(b.cheers[f*8*b.stride+4*i+1]))
   expect(top,file).toBeGreaterThan(1.81)
   expect(top,file).toBeLessThan(2.48)
  }
  const walk=4 // four idle samples precede the sixteen walking poses
  let minGap=Infinity,drift=0
  const soles=[0,0],toe=new Vector3(),root=new Vector3()
  const ground=new Float32Array(16*3).fill(Infinity)
  for(let j=0;j<16;j++){
   const offset=6*(walk+j),left=j<8
   expect(b.soles[offset+(left?4:1)],file).toBeLessThan(.003)
   if(j%8>=2&&j%8<=5)expect(b.soles[offset+(left?1:4)],file).toBeGreaterThan(.02)
  }
  for(let i=0;i<b.position.length/3;i++){
   if(b.position[3*i+1]>.11)continue
   const side=Number(b.position[3*i]>0)
   for(let j=0;j<16;j++){
    const at=(walk+j)*8*b.stride+i*4
    minGap=Math.min(minGap,(side?1:-1)*half(b.poses[at]))
    // The worker sends only sixteen keys. The shader interpolates
    // vertices between them, including the last-to-first rollover.
    const next=(walk+(j+1)%16)*8*b.stride+i*4
    const a=half(b.poses[at+1]),c=half(b.poses[next+1])
    for(let t=1;t<4;t++){
     const sample=3*j+t-1
     ground[sample]=Math.min(ground[sample],a+(c-a)*t/4)
    }
   }
   if(b.position[3*i+1]>.011)continue
   // Measure the same sole vertices at each stage of flat support.
   // Translation comes from the street walk cycle, just like in game.
   const base=(walk+(side?2:10))*8*b.stride+4*i
   root.set(half(b.poses[base]),half(b.poses[base+1]),half(b.poses[base+2]))
   if(root.y>.011)continue
   soles[side]++
   for(let j=1;j<4;j++){
    const k=base+j*8*b.stride
    toe.set(half(b.poses[k]),half(b.poses[k+1]),half(b.poses[k+2])+walkCycle*j/16)
    drift=Math.max(drift,toe.distanceTo(root))
   }
  }
  expect(Math.min(...soles),file).toBeGreaterThan(35)
  expect(minGap,file).toBeGreaterThan(.005)
  expect(drift,file).toBeLessThan(.009)
  expect(Math.max(...ground),file).toBeLessThan(.005)
 }
})
