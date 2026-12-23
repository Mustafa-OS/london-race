import {afterAll,beforeAll,expect,test,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {motorPool} from '../src/render/motorPool'
import {coachwork,dimensions,type Model} from '../src/render/coachwork'
import type {Player} from '../src/move/drive'
import type {TrafficBody} from '../src/world/lanes'

const road=new T.Scene(),origin=new T.Vector3()
const camera=new T.PerspectiveCamera(62,16/9,.1,500)
let bus:T.Group,driver:Player
const byName=(name:string)=>road.getObjectByName(name)!
const batch=(name:string)=>byName(name) as T.InstancedMesh
let pool:ReturnType<typeof motorPool>
const actor=(mode:TrafficBody['mode'],id:number,x:number):TrafficBody=>
 ({mode,id,x,y:0,z:0,pitch:0,angle:0,speed:6,braking:false,steer:0})
const axles=['BusFrontAxle','BusRearAxle']
const surface=(o:T.Object3D,name:string)=>{
 let m:T.MeshStandardMaterial|undefined
 o.traverse(p=>{if(p instanceof T.Mesh&&p.material.name===name)m=p.material})
 return m!
}

beforeAll(async()=>{
 // The renderer only needs draw commands for its registration and sign atlases.
 const ctx=new Proxy({}, {get:()=>()=>undefined})
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
 vi.spyOn(GLTFLoader.prototype,'loadAsync').mockImplementation(url=>{
  const bytes=Uint8Array.from(readFileSync('public/'+url)).buffer
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,'')
 })
 const rigs:Record<string,unknown>={}
 for(const mode of Object.keys(dimensions))rigs[mode]=await coachwork(mode as Model)
 const reader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 reader.register(()=>({name:'test-textures',loadTexture:async()=>new T.Texture()}))
 bus=(await reader.parseAsync(Uint8Array.from(readFileSync('public/art/bus.glb')).buffer,'')).scene
 bus.visible=false;bus.position.set(123,61,-8)
 road.add(bus)
 camera.lookAt(1,0,0)
 driver={rigs} as unknown as Player
 pool=motorPool(road,driver,bus,camera)
 expect(GLTFLoader.prototype.loadAsync).toHaveBeenCalledTimes(4)
 pool.update([actor('hatch',8,5)],origin,0)
 expect(byName('Road users')).toBeUndefined()
 expect(pool.samples()).toEqual([])
 const pending=pool.ready()
 expect(pool.ready()).toBe(pending)
 await pending
 expect(GLTFLoader.prototype.loadAsync).toHaveBeenCalledTimes(7)
},15000)
afterAll(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()})

test('does not request animated rigs until Play and accepts a frozen first frame',()=>{
 expect(pool.samples().map(o=>o.name)).toEqual(expect.arrayContaining([
  'Traffic taxi','Traffic bike','Traffic bus','Traffic van','Distant hatch','Traffic spill'
 ]))
 pool.update([actor('hatch',8,5)],origin,0)
 const car=byName('Traffic hatch')
 expect(car.position.toArray()).toEqual([5,0,0])
 expect(car.getObjectByName('Rider')).toBeDefined()
 expect(car.getObjectByName('Registration')).toBeDefined()
 expect(surface(car,'Glass').transparent).toBe(true)
})

test('paired cars brake and roll independently without changing the original bridge bus',()=>{
 const a=actor('taxi',11,4),b=actor('taxi',12,9),hero=actor('bus',-1,19)
 b.braking=true;b.speed=0
 pool.update([a,b,hero],origin,0)
 const cars=byName('Road users').children.filter(o=>o.name==='Traffic taxi')
 expect(cars).toHaveLength(2)
 expect(surface(cars[1],'Tail').emissiveIntensity).toBeGreaterThan(surface(cars[0],'Tail').emissiveIntensity*2)
 const drivers=cars.map(c=>c.getObjectByName('Person') as T.SkinnedMesh)
 expect(drivers[0].geometry.getAttribute('position')).toBe(drivers[1].geometry.getAttribute('position'))
 expect(drivers[0].geometry.getAttribute('color').array).not.toEqual(drivers[1].geometry.getAttribute('color').array)
 expect(cars[0].getObjectByName('Cabin and fittings')).toBeDefined()
 const rims=byName('Road users').children.find(o=>o.name==='Road wheels'&&o.visible) as T.InstancedMesh
 const before=Array.from(rims.instanceMatrix.array.slice(0,128))
 pool.update([a,b,hero],origin,.05)
 expect(rims.count).toBe(8)
 expect(Array.from(rims.instanceMatrix.array.slice(0,64))).not.toEqual(before.slice(0,64))
 expect(Array.from(rims.instanceMatrix.array.slice(64,128))).toEqual(before.slice(64,128))
 expect(byName('Traffic bus').getObjectByName(axles[1])!.rotation.x).toBeCloseTo(-.3/.49)
 expect(bus.getObjectByName(axles[1])!.rotation.x).toBe(0)
 expect(bus.position.toArray()).toEqual([123,61,-8]);expect(bus.visible).toBe(false)
})

test('the delivery van has a driver, a clear windscreen and a full size cargo bay',()=>{
 const v=actor('van',5,0)
 pool.update([v],origin,0)
 const van=byName('Traffic van')
 van.updateMatrixWorld(true)
 expect(van.getObjectByName('Rider')).toBeDefined()
 const bounds=new T.Box3().setFromObject(van)
 expect(bounds.max.y).toBeGreaterThan(2.25)
 expect(bounds.max.z-bounds.min.z).toBeCloseTo(5.38,1)
 const ray=new T.Raycaster(new T.Vector3(.468,1.555,-4),new T.Vector3(0,0,1))
 const hits=ray.intersectObject(van)
 expect((hits[0].object as T.Mesh<T.BufferGeometry,T.Material>).material.name).toBe('Glass')
 expect(hits.some(h=>h.object.name==='Person')).toBe(true)
 expect(surface(van,'Paint')).toBeInstanceOf(T.MeshPhysicalMaterial)
 for(const z of [-1.69,1.69]){
  const probe=new T.Raycaster(new T.Vector3(-2,.689,z),new T.Vector3(1,0,0))
  expect(probe.intersectObject(van.getObjectByName('Paint')!)).toHaveLength(0)
 }
})

test('pedals and rider legs animate and follow the lane angle',()=>{
 const v=actor('bike',8,2)
 v.angle=-Math.PI/2;v.pitch=.075
 pool.update([v],origin,0)
 const cycle=byName('Traffic bike'),crank=cycle.getObjectByName('Crank')!
 expect(cycle.getWorldDirection(new T.Vector3()).x).toBeCloseTo(-Math.cos(.075))
 const foot=cycle.getObjectByName('PedalL')!,start=foot.getWorldPosition(new T.Vector3())
 const before=crank.rotation.x
 pool.update([v],origin,.1)
 expect(start.distanceTo(foot.getWorldPosition(new T.Vector3()))).toBeGreaterThan(.06)
 expect(crank.rotation.x).toBeLessThan(before)
 expect(cycle.getObjectByName('Rider')?.getObjectByName('Person')).toBeDefined()
})

test('a full distant road shares bounded instance batches and reclaims them on reset',()=>{
 const modes=['hatch','taxi','sport','electric','van','bike','bus'] as const
 const vehicles=Array.from({length:65},(_,i)=>actor(modes[i%7],i,100+i))
 pool.update(vehicles,origin,0)
 expect(batch('Distant hatch').count).toBe(10)
 expect(batch('Distant wheels').count).toBe(188)
 expect(batch('Traffic contact').count).toBe(65)
 expect(batch('Pedalling').count).toBe(54)
 const bounds=new T.Box3().setFromBufferAttribute(batch('Distant hatch').geometry.getAttribute('position') as T.BufferAttribute)
 expect(bounds.min.z).toBeLessThan(-1.84);expect(bounds.max.z).toBeGreaterThan(1.84)
 let triangles=0,calls=0
 byName('Road users').traverseVisible(o=>{
  if(o instanceof T.InstancedMesh){
   calls++
   triangles+=o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3
  }
 })
 expect(calls).toBeLessThanOrEqual(13)
 expect(triangles).toBeLessThan(310000)
 pool.update([],origin,0)
 expect(byName('Road users').children.filter(o=>o.visible)).toHaveLength(0)
})

test('frustum rejection keeps close reflections, graded bodies and independent distant stop lamps',()=>{
 const near=actor('sport',12,-8),away=actor('van',13,-108)
 const a=actor('hatch',36,38),b=actor('hatch',37,49)
 a.pitch=.092;b.braking=true
 camera.lookAt(1,0,0)
 pool.update([near,away,b,a],origin,.02)
 expect(byName('Traffic sport').visible).toBe(true)
 expect(batch('Distant van').count).toBe(0)
 const far=batch('Distant hatch'),m=new T.Matrix4()
 far.getMatrixAt(0,m)
 expect(new T.Vector3(0,0,-1).applyMatrix4(m).y).toBeCloseTo(Math.sin(a.pitch))
 const finish=far.geometry.getAttribute('roadFinish')
 expect(finish.getW(1)).toBeGreaterThan(2*finish.getW(0))
 camera.lookAt(-1,0,0)
 pool.update([near,away,b,a],origin,0)
 expect(batch('Distant van').count).toBe(1)
 expect(far.count).toBe(0)
 camera.lookAt(1,0,0)
})

test('distant road users keep the driver behind the right side of the windscreen',()=>{
 for(const mode of ['hatch','taxi','sport','electric','van','bus']){
  const {position:p,uv,roadPart}=batch('Distant '+mode).geometry.attributes
  const cabin=new Set<number>()
  let driver=0
  for(let i=0;i<p.count;i++){
   if(roadPart.getX(i)!==4)continue
   const row=Math.floor((1-uv.getY(i))*8)
   cabin.add(row)
   if(row===(mode==='bus'?4:0)&&p.getX(i)>.21){
    expect(uv.getX(i)).toBeLessThan(.5)
    driver++
   }
  }
  expect(driver).toBeGreaterThan(3)
  expect(cabin.size).toBeGreaterThanOrEqual(mode==='van'?3:4)
 }
})

test('a renderer with planar mirrors draws the full model and the reflection on separate layers',async()=>{
 const scene=new T.Scene(),view=new T.PerspectiveCamera(63,16/9,.1,500)
 view.layers.enable(1)
 const mirror=new T.Layers()
 mirror.enable(2)
 const traffic=motorPool(scene,driver,bus,view,true)
 await traffic.ready()
 const row=actor('van',67,3)
 traffic.update([row],origin,.01)
 const reflection=scene.getObjectByName('Reflected Distant van') as T.InstancedMesh
 expect(reflection.count).toBe(1)
 expect(reflection.layers.test(mirror)).toBe(true)
 expect(reflection.layers.test(view.layers)).toBe(false)
 const wheels=scene.getObjectByName('Reflected Distant wheels') as T.InstancedMesh
 expect(wheels.count).toBe(4)
 const van=scene.getObjectByName('Traffic van')!
 const ray=new T.Raycaster(new T.Vector3(row.x+.468,1.555,-4),new T.Vector3(0,0,1))
 ray.layers.mask=view.layers.mask
 scene.updateMatrixWorld(true)
 const hits=ray.intersectObject(van)
 expect((hits[0].object as T.Mesh<T.BufferGeometry,T.Material>).material.name).toBe('Glass')
 expect(hits.some(h=>h.object.name==='Person')).toBe(true)
 van.traverse(o=>{
  if(o instanceof T.Mesh){
   expect(o.layers.test(mirror)).toBe(false)
   expect(o.layers.test(view.layers)).toBe(true)
  }
 })
 traffic.update([],origin,.01)
 expect(reflection.visible).toBe(false)
})
