import {afterAll,beforeAll,describe,expect,test,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {tubeStock} from '../src/render/tubeStock'
import {passengers} from '../src/render/tubeSeats'
import {bake} from '../src/render/crowd.worker'
import {driver} from '../src/render/tubeCab'

const eye=new T.Vector3(0,1.64,1.92)
const fetchSpy=vi.fn()
beforeAll(()=>{
 const context=new Proxy({},{get:()=>()=>undefined})
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
 vi.stubGlobal('fetch',fetchSpy)
})
afterAll(()=>vi.unstubAllGlobals())
test('passenger shoes leave a full 80 cm walking aisle',async()=>{
 const names=['casual-f','casual','formal','hoodie','suit-f','suit','worker-f','worker','punk-f','punk']
 const bounds:number[]=[]
 for(const name of names){
  const model=await bake(Uint8Array.from(readFileSync('public/materials/people/'+name+'.glb')).buffer,name)
  let forward=0
  for(const frame of [32,33])for(let i=0;i<model.position.length/3;i++){
   if(model.colour[4*i+3]<0)continue
   const at=frame*8*model.stride+4*i
   forward=Math.max(forward,T.DataUtils.fromHalfFloat(model.poses[at+2]))
  }
  bounds.push(forward)
 }
 const forward=Math.max(...bounds)
 for(const p of [...passengers(false),...passengers(true)])if(p.pose==='seated'){
  expect(Math.abs(p.x)-p.scale*forward).toBeGreaterThan(.4)
 }
})
test('both seated driver poses stay behind the cab glazing',async()=>{
 const model=await bake(Uint8Array.from(readFileSync('public/materials/people/suit.glb')).buffer,'suit')
 const box=new T.Box3(),point=new T.Vector3(),half=T.DataUtils.fromHalfFloat
 for(const frame of [32,33]){
  for(let i=0;i<model.position.length/3;i++){
   if(model.colour[4*i+3]<0)continue
   const at=frame*8*model.stride+4*i
   point.set(half(model.poses[at]),half(model.poses[at+1]),half(model.poses[at+2]))
   box.expandByPoint(point)
  }
 }
 const front=-driver.z-38
 expect(driver.scale*box.max.z+front).toBeLessThan(9.416)
 expect(driver.scale*box.min.z+front).toBeGreaterThan(8.54)
 expect(driver.scale*box.min.x+driver.x).toBeGreaterThan(.42)
 expect(driver.scale*box.max.x+driver.x).toBeLessThan(1.139)
})
function rays(group:T.Object3D,z:number,y:number,x=0,dir=1){
 const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dir,0,0),0,1.41)
 return ray.intersectObject(group).map(h=>h.object.name)
}
for(const line of ['Jubilee','Piccadilly'] as const)describe(line,()=>{
 let car:ReturnType<typeof tubeStock>,main:T.Object3D
 beforeAll(()=>{
  car=tubeStock(line,'Green Park')
  main=car.root.getObjectByName('Saloon')!
 })
 function pose(open:number,z=1.92){
  car.update(open,0,'Next stop  Green Park',eye.setZ(z))
  car.root.updateMatrixWorld(true)
 }
 test('fits the five-car profile and needs no network for a frozen first pose',()=>{
  pose(0)
  expect(fetchSpy).not.toHaveBeenCalled()
  const box=new T.Box3().setFromObject(car.root)
  expect(box.min.y).toBeCloseTo(-.91,3)
  expect(box.max.y).toBeCloseTo(2.369,3)
  expect(box.max.z).toBeCloseTo(47.5,2)
  expect(box.min.z).toBeCloseTo(-47.5,2)
  expect(box.max.x).toBeCloseTo(1.32,2)
  expect(box.min.x).toBeCloseTo(-1.32,2)
  let finite=true
  const geometry=new Set<T.BufferGeometry>()
  car.root.traverse(part=>{
   if(part instanceof T.Mesh)geometry.add(part.geometry)
  })
  for(const g of geometry)for(const a of Object.values(g.attributes)){
   finite&&=a.array.every(Number.isFinite)
  }
  expect(finite).toBe(true)
 })
 test('sliding leaves meet, part proportionally and clear a 1.43 metre opening on the platform side only',()=>{
  for(const open of [0,.5,1]){
   pose(open)
   const right=main.getObjectByName('Sliding 1')!,left=main.getObjectByName('Sliding -1')!
   expect(right.position.z).toBeCloseTo(open*.715,5)
   expect(left.position.z).toBeCloseTo(-open*.715,5)
   if(open){
    for(const d of [-1,1]){
     const edge=2+d*open*.715
     expect(rays(main,edge-.001*d,.493)).toEqual([])
     expect(rays(main,edge+.001*d,.493).length).toBeGreaterThan(0)
    }
   }else expect(rays(main,2.005,.439).length).toBeGreaterThan(0)
  }
  expect(rays(main,2.235,.493,0,-1).length).toBeGreaterThan(0)
 })
 test('all 20 vestibules have clear headroom and the full cabin follows the rider',()=>{
  for(let i=-2;i<=2;i++){
   pose(1,i*19-6)
   expect(main.position.z).toBe(i*19)
   expect(main.getObjectByName('Saloon cloth')).toBeDefined()
   for(const z of [-6,-2,2,6]){
    expect(rays(main,19*i+z,1.94)).toEqual([])
   }
  }
 })
 test('through windscreens reveal a three-dimensional cab at each end',()=>{
  pose(0)
  for(const d of [-1,1]){
   const z=d*48
   const ray=new T.Raycaster(new T.Vector3(.744,1.341,z),new T.Vector3(0,0,-d),0,2)
   const h=ray.intersectObject(car.root)
   expect(h[0].object.name).toMatch(/cab windshield$/)
   expect((h[0].object as T.Mesh<T.BufferGeometry,T.Material>).material.transparent).toBe(true)
   expect(h[1].distance-h[0].distance).toBeGreaterThan(.55)
  }
 })
 test('closed door seals keep out light even at a grazing angle',()=>{
  pose(0)
  for(const dir of [-1,1])for(const y of [.239,1.17,1.73]){
   const ray=new T.Raycaster(new T.Vector3(0,y,2.19),new T.Vector3(dir,0,-.732).normalize(),0,1.85)
   expect(ray.intersectObject(main).some(h=>!(h.object as T.Mesh<T.BufferGeometry,T.Material>).material.transparent)).toBe(true)
  }
 })
 test('end panels close the aisle, real window openings transmit light, and the central reserved place is upholstered',()=>{
  pose(0)
  const path=new T.Raycaster(new T.Vector3(0,1.47,0),new T.Vector3(0,0,-1),0,10)
  const first=path.intersectObject(main)[0]
  expect(first.distance).toBeGreaterThan(8.7)
  expect(first.distance).toBeLessThan(9.45)
  expect(rays(main,.64,1.21)).toEqual(['Saloon glass'])
  const down=new T.Raycaster(new T.Vector3(-.94,1.24,0),new T.Vector3(0,-1,0))
  const hit=down.intersectObject(main)[0]
  expect(hit.object.name).toBe('Saloon cloth')
  expect(hit.point.y).toBeCloseTo(.45,2)
  const people=passengers(line==='Piccadilly')
  expect(people.some(p=>p.pose==='pole')).toBe(true)
  for(const seat of [[-.94,0],[.94,-4],[.94,4]]){
   expect(people.every(p=>Math.hypot(p.x-seat[0],p.z-seat[1])>.4)).toBe(true)
  }
 })
})
