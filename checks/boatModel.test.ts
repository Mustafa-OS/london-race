import {expect,test,vi,afterEach} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {boat} from '../src/move/boat'
import type {Car} from '../src/move/car'
import {bodyGeometry} from '../src/world/parking'
import {seatedDriver} from '../src/render/helmsman'

afterEach(()=>vi.restoreAllMocks())
const vessel=()=>({position:new T.Vector3(0,1.2,0),angle:0,steer:0,speed:0} as Car)

test('berth clearances include both motors and the rolled chrome rail',()=>{
 const {root,low}=boat()
 const parked=bodyGeometry(root)
 const {min,max}=parked.boundingBox!
 expect(max.x).toBeGreaterThan(1.05)
 expect(max.x).toBeLessThan(1.21)
 expect(min.x).toBeCloseTo(-max.x,2)
 expect(min.z).toBeLessThan(-3.22)
 expect(min.z).toBeGreaterThan(-3.49)
 expect(max.z).toBeLessThan(3.35)
 expect(max.z).toBeGreaterThan(2.96)
 expect(min.y).toBeLessThan(-.3)
 expect(max.y).toBeGreaterThan(1.33)
 expect(max.y).toBeLessThan(1.6)
 expect(parked.index!.count/3).toBeLessThan(62000)
 const distant=bodyGeometry(low)
 expect(distant.index!.count/3).toBeLessThan(2000)
 expect(distant.boundingBox!.max.z).toBeCloseTo(max.z,1)
 expect(distant.boundingBox!.min.z).toBeCloseTo(min.z,1)
 expect(distant.boundingBox!.max.x).toBeCloseTo(max.x,1)
 const glass=root.getObjectByName('Windscreen') as T.Mesh
 expect((glass.material as T.Material).transparent).toBe(true)
})

test('the seated pilot stays at the helm and is absent from parked boat geometry',async()=>{
 const load=vi.spyOn(GLTFLoader.prototype,'loadAsync').mockImplementation(url=>{
  const bytes=readFileSync('public'+url)
  return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
 })
 const rig=boat(),c=vessel(),{root}=rig
 const count=bodyGeometry(root).attributes.position.count
 expect(load).not.toHaveBeenCalled()
 const parent=new T.Group(),column=new T.Group()
 column.position.set(.377,.89,-.457)
 column.rotation.x=-.316;parent.add(column)
 const [,,drive]=await Promise.all([rig.ready(),rig.ready(),seatedDriver(parent,column,new T.Vector3(.377,.022,-.348),.895)])
 expect(load).toHaveBeenCalledTimes(1)
 const rider=root.getObjectByName('Rider')!
 expect(rider.getObjectByName('Person')).toBeInstanceOf(T.SkinnedMesh)
 const car=parent.getObjectByName('Person') as T.SkinnedMesh
 const pilot=rider.getObjectByName('Person') as T.SkinnedMesh
 expect(car.skeleton).not.toBe(pilot.skeleton)
 expect(car.geometry).toBe(pilot.geometry)
 expect(rider.getObjectByName('Buoyancy jacket')).toBeDefined()
 expect(parent.getObjectByName('Buoyancy jacket')).toBeUndefined()
 column.rotation.z=.46;drive(1,-1,.75)
 parent.updateMatrixWorld()
 const wrist=parent.getObjectByName('WristL')!
 const steady=wrist.getWorldPosition(new T.Vector3())
 expect(bodyGeometry(root).attributes.position.count).toBe(count)
 const helm=root.getObjectByName('Wheel')!
 const local=(bone:string)=>helm.worldToLocal(rider.getObjectByName(bone)!.getWorldPosition(new T.Vector3()))
 for(const steer of [0,-1,1]){
  c.steer=steer;c.speed=18
  for(let i=0;i<42;i++)rig.update(c,1/60)
  root.updateMatrixWorld(true)
  for(const side of ['L','R']){
   const hand=local('Index2'+side)
   expect(Math.abs(hand.z)).toBeLessThan(.068)
   expect(Math.hypot(hand.x,hand.y)).toBeCloseTo(.166,1)
   expect(hand.y).toBeGreaterThan(0)
   expect(Math.sign(hand.x)).toBe(side==='L'?-1:1)
   expect(local('LowerArm'+side).y).toBeLessThan(hand.y)
   expect(local('Thumb2'+side).z).toBeGreaterThan(0)
   expect(local('Index4'+side).z).toBeLessThan(0)
  }
  expect(wrist.getWorldPosition(new T.Vector3())).toEqual(steady)
 }
})

test('wash follows the previous course through a turn and resets on travel',()=>{
 const prefs={spray:true},rig=boat(prefs),c=vessel()
 const wash=rig.root.getObjectByName('Prop wash') as T.Mesh
 const spray=rig.root.getObjectByName('Spray')!
 const body=rig.root.getObjectByName('Launch')!
 rig.update(c,1/60)
 expect(wash.visible||spray.visible).toBe(false)
 c.speed=23;c.steer=.68
 for(let i=0;i<80;i++){
  c.angle-=.012
  c.position.x-=Math.sin(c.angle)*c.speed/60
  c.position.z-=Math.cos(c.angle)*c.speed/60
  rig.update(c,1/60)
 }
 expect(wash.visible&&spray.visible).toBe(true)
 expect(body.rotation.z).toBeLessThan(-.04)
 expect(body.rotation.x).toBeGreaterThan(.01)
 wash.geometry.computeBoundingBox()
 expect(wash.geometry.boundingBox!.max.z).toBeGreaterThan(14)
 const {position}=wash.geometry.attributes
 let memory=0
 for(let i=0;i<position.count;i++)if(position.getZ(i)>12)memory=Math.max(memory,position.getX(i))
 expect(memory).toBeGreaterThan(6)
 prefs.spray=false
 rig.update(c,1/60)
 expect(spray.visible).toBe(false)
 c.speed=0;c.steer=0;c.position.x+=500
 rig.update(c,1/60)
 expect(wash.visible||spray.visible).toBe(false)
})

test('the cockpit stays dry while accelerating and braking at full lock in either direction',()=>{
 const rig=boat({spray:false}),c=vessel()
 const body=rig.root.getObjectByName('Launch')!
 const timber=body.getObjectByName('Varnished teak') as T.Mesh
 const vertices=timber.geometry.getAttribute('position')
 const floor=new T.Box3(),point=new T.Vector3()
 for(let i=0;i<vertices.count;i++){
  point.fromBufferAttribute(vertices,i)
  if(point.y<.25)floor.expandByPoint(point)
 }
 expect(floor.max.z).toBeGreaterThan(2.35)
 expect(floor.min.x).toBeLessThan(-.85)
 for(const side of [-1,1]){
  c.steer=side
  let lowest=Infinity
  for(let i=0;i<395;i++){
   const braking=i>=264
   c.speed=T.MathUtils.clamp(c.speed+(braking?-13:7)/60,-5,25)
   rig.update(c,1/60,braking)
   body.updateMatrix()
   for(const x of [floor.min.x,floor.max.x])for(const z of [floor.min.z,floor.max.z]){
    lowest=Math.min(lowest,point.set(x,floor.max.y,z).applyMatrix4(body.matrix).y)
   }
  }
  expect(lowest).toBeGreaterThan(.025)
 }
})
