import {beforeAll,expect,test} from 'vitest'
import {statSync} from 'node:fs'
import {NodeIO,type Root} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {getBounds} from '@gltf-transform/functions'
import {MeshoptDecoder} from 'meshoptimizer'
import {Matrix4,Ray,Vector3} from 'three/webgpu'

const file='public/art/bus.glb'
let root:Root
beforeAll(async()=>{
 await MeshoptDecoder.ready
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
 root=(await io.read(file)).getRoot()
})

test('bus fits the previous road and opening budgets',()=>{
 expect(statSync(file).size).toBeLessThanOrEqual(1_500_000)
 const primitives=root.listMeshes().flatMap(mesh=>mesh.listPrimitives())
 expect(primitives.length).toBeLessThanOrEqual(10)
 const triangles=primitives.reduce((sum,p)=>sum+p.getIndices()!.getCount()/3,0)
 expect(triangles).toBeLessThanOrEqual(40000)
 const {min,max}=getBounds(root.listScenes()[0])
 expect(min[1]).toBeCloseTo(0,2)
 expect(max[1]).toBeCloseTo(4.33,2)
 expect(max[0]).toBeCloseTo(1.56,1)
 expect(min[0]).toBeCloseTo(-1.56,1)
 expect(min[2]).toBeCloseTo(-5.95,1)
 expect(max[2]).toBeCloseTo(5.82,1)
})

test('front and rear paired wheels retain their unscaled axle pivots after meshopt',()=>{
 for(const [name,z] of [['BusFrontAxle',-3.55],['BusRearAxle',3.41]] as const){
  const axle=root.listNodes().find(n=>n.getName()===name)!
  expect(axle).toBeDefined()
  expect(axle.getTranslation()[0]).toBeCloseTo(0,4)
  expect(axle.getTranslation()[1]).toBeCloseTo(.49,4)
  expect(axle.getTranslation()[2]).toBeCloseTo(z,4)
  expect(axle.getScale()).toEqual([1,1,1])
  const {min,max}=getBounds(axle)
  expect(min[0]).toBeLessThan(-1.245)
  expect(max[0]).toBeGreaterThan(1.245)
  expect(max[1]-min[1]).toBeCloseTo(.98,2)
  expect(max[2]-min[2]).toBeCloseTo(.98,2)
 }
})

test('lit destination panels, lenses and a transparent windscreen have independent finishes',()=>{
 const finish=(s:string)=>root.listMaterials().find(m=>m.getName()===s)!
 const glass=finish('BusGlass')
 expect(glass.getAlphaMode()).toBe('BLEND')
 expect(glass.getBaseColorFactor()[3]).toBeLessThan(.5)
 expect(finish('BusCoachwork').getRoughnessFactor()).toBeLessThan(.4)
 expect(finish('BusCabin').getBaseColorTexture()?.getSize()).toEqual([256,256])
 expect(finish('BusSigns').getEmissiveTexture()?.getSize()?.[0]).toBeGreaterThanOrEqual(256)
 for(const name of ['BusTails','BusHeadlamps']){
  expect(finish(name).getEmissiveFactor()[0]).toBeGreaterThan(.6)
 }
})

function panelProbes(samples:number[][],face:'side'|'front'='side'){
 const rays=samples.map(([y,horizontal])=>face==='front'
  ?new Ray(new Vector3(horizontal,y,-6),new Vector3(0,0,1))
  :new Ray(new Vector3(2,y,horizontal),new Vector3(-1,0,0)))
 const hits=rays.map(()=>new Map<string,number[]>())
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),point=new Vector3(),v=[0,0,0]
 for(const node of root.listNodes())for(const prim of node.getMesh()?.listPrimitives()??[]){
  const positions=prim.getAttribute('POSITION')!,indices=prim.getIndices()!,name=prim.getMaterial()!.getName()
  const matrix=new Matrix4().fromArray(node.getWorldMatrix())
  const read=(i:number,out:Vector3)=>out.fromArray(positions.getElement(indices.getScalar(i),v)).applyMatrix4(matrix)
  for(let i=0;i<indices.getCount();i+=3){
   read(i,a);read(i+1,b);read(i+2,c)
   for(let j=0;j<rays.length;j++)if(rays[j].intersectTriangle(a,b,c,false,point)){
    if(!hits[j].has(name))hits[j].set(name,[])
    hits[j].get(name)!.push(face==='front'?-point.z:point.x)
   }
  }
 }
 return hits
}

test('both decks have true side openings and a fitted passenger cabin behind the glass',()=>{
 for(const layers of panelProbes([[1.57,1.34],[3.51,1.34]])){
  expect(layers.get('BusGlass')?.some(x=>x>1.17)).toBe(true)
  expect(layers.get('BusGlass')?.some(x=>x< -1.17)).toBe(true)
  expect(layers.get('BusCoachwork')?.some(x=>Math.abs(x)>1.17)??false).toBe(false)
  expect(layers.get('BusCabin')?.some(x=>Math.abs(x)<1.15)).toBe(true)
 }
})

test('no inside panels across the outer wheel web or sash bars over the route matrix',()=>{
 const [rear,front,sign]=panelProbes([[.691,3.41],[.691,-3.55],[2.048,-3.62]])
 for(const layers of [rear,front])for(const side of [-1,1]){
  const face=Math.max(...layers.get('BusWheels')!.map(x=>x*side))
  expect(face).toBeGreaterThan(1.15)
  expect(layers.get('BusCabin')!.every(x=>x*side<face)).toBe(true)
 }
 expect(sign.get('BusSigns')!.length).toBeGreaterThanOrEqual(2)
 expect(sign.get('BusCoachwork')?.some(x=>Math.abs(x)>1.214)??false).toBe(false)
})

test('both amber lenses sit clear of the curved lamp recess from end to end',()=>{
 const throughLens=[-1,1].flatMap(side=>[.06,.25,.5,.75,.94].map(t=>[
  .6045+.0665*t,side*(.951+.1375*t)
 ]))
 for(const layers of panelProbes(throughLens,'front')){
  const lens=Math.max(...layers.get('BusSigns')!)
  const housing=Math.max(...layers.get('BusCoachwork')!)
  expect(lens-housing).toBeGreaterThan(.003)
  expect(lens-housing).toBeLessThan(.025)
 }
})
