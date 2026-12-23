import {readFileSync} from 'node:fs'
import {afterEach,expect,test,vi} from 'vitest'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {bike,parkedBike} from '../src/move/bike'
import {bodyGeometry} from '../src/world/parking'
import type {Car} from '../src/move/car'

function ride(){
 const load=vi.spyOn(GLTFLoader.prototype,'loadAsync').mockImplementation(path=>{
  const bytes=readFileSync('public'+path)
  return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
 })
 const model=bike()
 const obj=(name:string)=>model.root.getObjectByName(name)!
 const point=(name:string)=>obj(name).getWorldPosition(new T.Vector3())
 const tick=(speed:number,steer=0,braking=false)=>{
  model.update({speed,steer} as Car,1/60,braking)
  model.root.updateMatrixWorld(true)
 }
 return {model,obj,point,tick,load}
}
afterEach(()=>vi.restoreAllMocks())

test('parked bikes preserve street-scale wheels and the open basket without rider or effects',()=>{
 const compact=parkedBike(),full=bike().root
 for(const frame of [compact,full]){
  const body=bodyGeometry(frame),b=body.boundingBox!
  expect(Math.abs(b.min.y)).toBeLessThan(.001)
  expect(b.max.y).toBeGreaterThan(1)
  expect(b.max.y).toBeLessThan(1.27)
  expect(Math.abs(b.max.x)).toBeLessThan(.38)
  expect(b.min.z).toBeLessThan(-.89)
  expect(b.max.z).toBeGreaterThan(.89)
  expect(body.index!.count/3).toBeLessThan(frame===compact?6000:60000)
  expect(frame.getObjectByName('Basket')).toBeDefined()
 }
 expect(compact.getObjectByName('Rider')).toBeUndefined()
})

test('loading is deferred and the animated rider never enters the parking geometry',async()=>{
 const {model,tick,load,obj}=ride()
 tick(0)
 const before=bodyGeometry(model.root)
 expect(load).not.toHaveBeenCalled()
 await Promise.all([model.ready(),model.ready()])
 expect(load).toHaveBeenCalledTimes(1)
 expect(obj('Rider').getObjectByName('Person')).toBeInstanceOf(T.SkinnedMesh)
 const after=bodyGeometry(model.root)
 expect(after.index!.count).toEqual(before.index!.count)
 expect(after.boundingBox!.max.y).toBeLessThan(1.27)
})

test('pedals counter-rotate, feet follow the cranks and hands stay with the grips under steering',async()=>{
 const {model,obj,point,tick}=ride()
 await model.ready()
 const fingers=['L','R'].map(side=>{
  tick(0)
  return obj('Grip'+side).worldToLocal(point('Index3'+side))
 })
 const normal=new T.Vector3(0,1,0)
 let top=0,bottom=Infinity
 for(let i=0;i<120;i++){
  tick(7,Math.sin(i/12))
  const axle=point('Crank')
  expect(point('PedalL').lerp(point('PedalR'),.5).distanceTo(axle)).toBeLessThan(1e-5)
  const height=model.root.worldToLocal(point('PedalL')).y
  top=Math.max(top,height);bottom=Math.min(bottom,height)
  for(const [k,side] of ['L','R'].entries()){
   const pad=obj('Pedal'+side),grip=obj('Grip'+side)
   const ankle=pad.worldToLocal(point('Foot'+side))
   expect(Math.abs(ankle.x)).toBeLessThan(.002)
   expect(Math.abs(ankle.z-.108)).toBeLessThan(.003)
   expect(Math.abs(ankle.y-.038)).toBeLessThan(.003)
   expect(normal.clone().transformDirection(pad.matrixWorld).dot(normal.clone().transformDirection(model.root.matrixWorld))).toBeGreaterThan(.999)
   const finger=grip.worldToLocal(point('Index3'+side))
   expect(finger.distanceTo(fingers[k])).toBeLessThan(.003)
   expect(finger.length()).toBeLessThan(.065)
  }
 }
 expect(top-bottom).toBeGreaterThan(.31)
})

test('rolling, braking and coasting maintain tyre contact and independent crank motion',()=>{
 const {obj,tick}=ride()
 tick(4)
 const angle=obj('Crank').rotation.x,back=obj('Rear wheel').rotation.x
 tick(4,.6,true)
 expect(obj('Crank').rotation.x).toBeCloseTo(angle,5)
 expect(obj('Rear wheel').rotation.x).toBeLessThan(back)
 for(let i=0;i<40;i++)tick(10,.75)
 for(const name of ['Front wheel','Rear wheel']){
  const b=new T.Box3().setFromObject(obj(name),true)
  expect(Math.abs(b.min.y)).toBeLessThan(.005)
 }
})

test('the actual shoe soles land on both pedal pads and the frame clears the front mudguard',async()=>{
 const {model,obj,tick}=ride()
 await model.ready()
 const person=obj('Person') as T.SkinnedMesh
 const frame=obj('Step-through chassis') as T.Mesh
 const v=new T.Vector3(),inv=new T.Matrix4()
 for(let i=0;i<80;i++){
  tick(9,Math.cos(i/10))
  if(i%4)continue
  for(const side of ['L','R']){
   const pad=obj('Pedal'+side)
   inv.copy(pad.matrixWorld).invert().multiply(person.matrixWorld)
   let sole=Infinity
   for(let j=0;j<person.geometry.attributes.position.count;j++){
    if(person.geometry.attributes.position.getY(j)>.025)continue
    person.getVertexPosition(j,v).applyMatrix4(inv)
    if(Math.abs(v.x)<.048&&Math.abs(v.z)<.044)sole=Math.min(sole,v.y)
   }
   expect(Math.abs(sole-.012)).toBeLessThan(.002)
  }
  inv.copy(obj('Front wheel').matrixWorld).invert().multiply(frame.matrixWorld)
  let clearance=Infinity
  for(let j=0;j<frame.geometry.attributes.position.count;j++){
   frame.getVertexPosition(j,v).applyMatrix4(inv)
   if(Math.abs(v.x)<.041)clearance=Math.min(clearance,Math.hypot(v.y,v.z)-.386)
  }
  expect(clearance).toBeGreaterThan(.007)
 }
})
