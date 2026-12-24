import {expect,test} from 'vitest'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {getBounds} from '@gltf-transform/functions'
import {MeshoptDecoder} from 'meshoptimizer'
import {Vector3} from 'three/webgpu'
import {garage,commission} from '../src/game/garage'
import {Car,CAR_TUNING} from '../src/move/car'
import type {TileWorld} from '../src/world/tiles'
test('each sports chassis has a sealed shell, rolling stock, glazing and its own light signature',async()=>{
 expect(garage.length).toBeGreaterThanOrEqual(12)
 await MeshoptDecoder.ready
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
 const signatures=new Set<string>()
 for(const d of garage){
  const doc=await io.read('public/art/gt-'+d.id+'.glb')
  const root=doc.getRoot(),nodes=root.listNodes()
  const tyres=nodes.filter(n=>/^Tyre[FB][LR]$/.test(n.getName()))
  expect(tyres,d.id).toHaveLength(4)
  for(const o of tyres){
   const [x,y,z]=o.getTranslation()
   expect(Math.abs(x)).toBeCloseTo(d.w-.131)
   expect(Math.abs(z)).toBeCloseTo(d.axle)
   expect(y).toBeCloseTo(d.r)
   const brake=nodes.find(b=>b.getName()==='Brake'+o.getName().slice(-2))!
   const [bx,by,bz]=brake.getTranslation()
   expect(Math.abs(bx-x)).toBeGreaterThan(.05)
   expect(Math.hypot(by-y,bz-z)).toBeGreaterThan(d.r*.41)
   expect(Math.hypot(by-y,bz-z)).toBeLessThan(d.r*.61)
  }
  const box=getBounds(root.listScenes()[0])
  expect(box.min[1],d.id).toBeCloseTo(0,2)
  expect(box.max[1]).toBeGreaterThan(d.height-.03)
  expect(box.max[1]).toBeLessThan(d.height+.23)
  expect(box.max[2]-box.min[2]).toBeGreaterThan(2*d.l-.01)
  const names=root.listMaterials().map(m=>m.getName())
  for(const material of ['Glass','Cabin','Paint','Beam','Tail','Rim','Rubber'])expect(names,d.id).toContain(material)
  for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
   const n=prim.getAttribute('POSITION')!.getCount()
   if(prim.getMaterial()?.getName()==='Tail')signatures.add([n,d.tail,d.wing].join('-'))
   expect(prim.getIndices()!.getArray()!.every(i=>i<n),d.id).toBe(true)
  }
 }
 expect(signatures.size).toBe(garage.length)
},30000)

test('chassis tune is deterministic, changes the line, and never exceeds the existing limit',()=>{
 const world={readyAt:()=>true,surface:()=>({kind:0,y:2}),solid:()=>false,wet:()=>false} as unknown as TileWorld
 const results=new Set<string>()
 for(const d of garage){
  const run=()=>{
   const c=new Car(world)
   c.position.copy(new Vector3(0,2,-500))
   c.tune=commission(d)
   for(let i=0;i<410;i++){
    c.step({throttle:1,brake:0,steer:i>149&&i<216?.6:0,handbrake:i>184&&i<206})
    if(c.speed>CAR_TUNING.max)throw Error(d.id)
   }
   expect(c.speed).toBeCloseTo(CAR_TUNING.max)
   return c.position.toArray().map(n=>n.toFixed(3)).join('/')
  }
  const result=run()
  expect(run()).toBe(result)
  results.add(result)
 }
 expect(results.size).toBe(garage.length)
})
