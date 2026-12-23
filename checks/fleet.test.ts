import {readFileSync} from 'node:fs'
import {expect,test,vi,afterEach} from 'vitest'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {motorist} from '../src/render/motorist'
import {dimensions,type Model} from '../src/render/coachwork'

afterEach(()=>vi.restoreAllMocks())
const read=(path:string)=>Uint8Array.from(readFileSync('public/'+path)).buffer
for(const [mode,d] of Object.entries(dimensions)){
 test(mode+' has a glazed cabin, low-detail substitute and four independent ground-level hubs',async()=>{
  const glb=read('art/'+mode+'.glb')
  expect(glb.byteLength).toBeLessThan(750000)
  const {scene:root}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(glb,'')
  const shell=root.getObjectByName('Shell')!
  const materials=new Map<string,T.MeshStandardMaterial>()
  shell.traverse(o=>{
   if(o instanceof T.Mesh)materials.set(o.material.name,o.material)
  })
  for(const n of ['Glass','Paint','Trim','Chrome','Cabin','Beam','Tail'])expect(materials.has(n),n).toBe(true)
  expect(materials.get('Glass')!.transparent).toBe(true)
  expect(materials.get('Glass')!.opacity).toBeLessThan(.7)
  const full=new T.Box3().setFromObject(shell)
  expect(full.max.y).toBeGreaterThan(1.2)
  expect(full.max.z).toBeCloseTo(d.l,0)
  expect(full.min.z).toBeCloseTo(-d.l,0)
  const low=root.getObjectByName('ParkShell')!
  const measure=(model:T.Object3D)=>{
   let count=0
   model.traverse(o=>{if(o instanceof T.Mesh)count+=o.geometry.index.count})
   return count
  }
  expect(measure(low)).toBeLessThan(measure(shell)*.42)
  for(const tier of ['','Park'])for(const side of ['L','R'])for(const end of ['F','B']){
   const wheel=root.getObjectByName(tier+'Tyre'+end+side)!
   expect(wheel.position.z).toBeCloseTo((end==='F'?-1:1)*d.axle,2)
   expect(wheel.position.x).toBeCloseTo((side==='L'?-1:1)*(d.w-.131),2)
   const bounds=new T.Box3().setFromObject(wheel)
   expect(Math.abs(bounds.min.y)).toBeLessThan(.012)
   expect(bounds.max.y).toBeCloseTo(d.r*2,2)
  }
 })
 test(mode+' driver holds the right-side wheel through a full steering cycle',async()=>{
  vi.spyOn(GLTFLoader.prototype,'loadAsync').mockImplementation(url=>new GLTFLoader().parseAsync(read(url),''))
  const frame=new T.Group()
  const pilot=motorist(frame,mode as Model)
  expect(frame.getObjectByName('Rider')).toBeUndefined()
  await pilot.ready()
  const wheel=frame.getObjectByName('Steering rim')!,rider=frame.getObjectByName('Rider')!
  expect(wheel.position.x).toBeGreaterThan(.34)
  for(const steer of [0,1,-1,0]){
   pilot.turn(steer,17)
   frame.updateMatrixWorld(true)
   const driver=rider.getObjectByName('Person') as T.SkinnedMesh
   const bounds=new T.Box3().setFromObject(driver,true)
   expect(bounds.min.y).toBeGreaterThan(.195)
   for(const foot of ['FootL','FootR']){
    const ankle=rider.getObjectByName(foot)!.getWorldPosition(new T.Vector3())
    expect(ankle.z).toBeLessThan(-.67)
    expect(ankle.y).toBeLessThan(.5)
   }
   for(const side of ['L','R']){
    const finger=wheel.worldToLocal(rider.getObjectByName('Index2'+side)!.getWorldPosition(new T.Vector3()))
    expect(Math.abs(finger.z)).toBeLessThan(.072)
    expect(Math.abs(Math.hypot(finger.x,finger.y)-.166)).toBeLessThan(.047)
    expect(Math.sign(finger.x)).toBe(side==='L'?-1:1)
   }
  }
 })
}
