import {expect,test,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {bake} from '../src/render/crowd.worker'
import {crowd,luggage,wardrobe} from '../src/render/crowd'
import {pedestrianFlow} from '../src/world/pedestrians'
import {TileWorld,type Places} from '../src/world/tiles'

const model=(name:string)=>bake(Uint8Array.from(readFileSync('public/materials/people/'+name+'.glb')).buffer,name)

test('one rig can vary skin, hair, shirt and trousers independently',()=>{
 const looks=Array.from({length:120},(_,i)=>wardrobe(i*24))
 for(const channel of ['skin','hair','top','trousers'] as const){
  expect(new Set(looks.map(row=>row[channel].getHex())).size).toBeGreaterThan(5)
 }
 expect(new Set(looks.map(row=>row.face)).size).toBeGreaterThan(3)
 expect(looks[47]).toEqual(wardrobe(47*24))
})

test('casual trousers use the same dye at the ankle as at the knee',async()=>{
 const b=await model('casual-f')
 const dyes=new Set<number>()
 let cuffs=0
 for(let i=0;i<b.position.length/3;i++){
  const y=b.position[i*3+1]
  if(y<.147||y>.74)continue
  dyes.add(b.colour[4*i+3])
  if(y<.3)cuffs++
 }
 expect(cuffs).toBeGreaterThan(0)
 expect(dyes.size).toBe(1)
 expect([...dyes][0]).toBeGreaterThan(0)
})

test('shadow anchors follow each planted sole throughout both gaits and seated poses',async()=>{
 for(const name of ['casual','formal','suit-f']){
  const b=await model(name)
  for(let frame=0;frame<b.frames;frame++)for(const side of [0,1]){
   const feet=new T.Box3(),point=new T.Vector3()
   const at=frame*6+3*side
   for(let i=0;i<b.position.length/3;i++){
    if(b.position[3*i+1]>.11||Number(b.position[3*i]>0)!==side)continue
    const off=frame*8*b.stride+i*4
    const half=T.DataUtils.fromHalfFloat
    feet.expandByPoint(point.set(half(b.poses[off]),half(b.poses[off+1]),half(b.poses[off+2])))
   }
   expect(b.soles[at+1]).toBeCloseTo(feet.min.y,3)
   expect(feet.expandByScalar(.001).containsPoint(point.fromArray(b.soles,at))).toBe(true)
  }
 }
})

test('nearby walkers avoid repeated silhouettes when joining a footway',()=>{
 const places:Places=JSON.parse(readFileSync('public/map/places.json','utf8'))
 const flow=pedestrianFlow(new TileWorld({water:0,tiles:[]},places))
 flow.update(new T.Vector3(-55,10,-12),new T.Vector3(),0,10)
 expect(flow.agents.length).toBeGreaterThan(25)
 expect(flow.agents.some(a=>a.carrying)).toBe(true)
 for(const a of flow.agents)for(const b of flow.agents){
  if(a===b)continue
  const distance=Math.hypot(a.x-b.x,a.z-b.z)
  if(distance<=6)expect(wardrobe(a.style).rig).not.toBe(wardrobe(b.style).rig)
  if(a.carrying&&b.carrying&&distance<12)expect(luggage(a.style)).not.toBe(luggage(b.style))
 }
})

test('the two shoe contacts rotate with the walker and sit on the same grade as the body shadow',async()=>{
 vi.stubGlobal('fetch',async(path:string)=>new Response(readFileSync('public'+path)))
 try{
  const view=crowd(new T.Scene(),1)
  await view.ready()
  const p={x:17,y:6.2,z:4,yaw:1.04,scale:.96,phase:.02,pace:0,style:1,slopeX:.16,slopeZ:-.09}
  view.update([p],new T.Vector3())
  const shadows=view.root.getObjectByName('Footfalls') as T.InstancedMesh
  expect(shadows.count).toBe(3)
  const offsets:number[]=[]
  for(let i=0;i<3;i++){
   const m=new T.Matrix4()
   shadows.getMatrixAt(i,m)
   for(const sign of [0,-1,1]){
    const v=new T.Vector3(sign*.24,0,sign*.49).applyMatrix4(m)
    const x=v.x-p.x,z=v.z-p.z
    expect(v.y-p.y-x*p.slopeX-z*p.slopeZ).toBeCloseTo(.013,5)
    if(!sign)offsets.push(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))
   }
  }
  expect(offsets[0]).toBeCloseTo(0,5)
  expect(offsets[1]).toBeLessThan(-.04)
  expect(offsets[2]).toBeGreaterThan(.04)
 }finally{vi.unstubAllGlobals()}
})
