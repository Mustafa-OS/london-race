import {test,expect} from 'vitest'
import {Car} from '../src/move/car'
import {tunings,boatStep} from '../src/move/options'
import {chase} from '../src/move/chaseCamera'
import {bikeGrade,suspension} from '../src/move/suspension'
import {dimensions} from '../src/render/coachwork'
import * as T from 'three/webgpu'
import type {TileWorld} from '../src/world/tiles'

function setup(){
 const surface=(x:number,z:number)=>({y:(x-500)*.07-(z-100)*.092,kind:0})
 const c=new Car({surface,contact:surface,solid:()=>false,readyAt:()=>true,wet:()=>false} as unknown as TileWorld)
 c.position.set(500,0,100);c.angle=0
 return c
}
const rest={throttle:0,steer:0,brake:0,handbrake:false}
test('locked tyres break rear traction with a bounded slip and recover on release',()=>{
 for(const tune of [tunings.hatch,tunings.sport,tunings.taxi,tunings.electric]){
  const c=setup();c.tune=tune;c.speed=26
  for(let i=0;i<24;i++){
   c.step({...rest,throttle:1,steer:1,handbrake:true})
   expect(c.velocity.length()).toBeCloseTo(c.speed,8)
   expect(c.slip).toBeLessThan(.9)
   expect(c.angle+c.slip).toBeLessThanOrEqual(0)
  }
  expect(c.slip).toBeGreaterThan(.34)
  expect(c.speed).toBeGreaterThan(20)
  const v=c.speed
  c.step({...rest,steer:-1})
  expect(c.speed).toBeLessThan(v)
  for(let i=0;i<65;i++)c.step(rest)
  expect(c.slip).toBeLessThan(.002)
  c.clearMotion()
  expect([c.speed,c.slip,c.steer,c.longitudinal,c.lateral]).toEqual([0,0,0,0,0])
 }
})
test('a brake application holds at rest before engaging reverse and all caps survive impacts',()=>{
 const c=setup();c.speed=.1
 for(let i=0;i<10;i++)c.step({...rest,brake:1})
 expect(c.speed).toBe(0)
 for(let i=0;i<360;i++)c.step({...rest,brake:1})
 expect(c.speed).toBe(-7)
 c.world.solid=()=>true
 c.speed=30;c.step({...rest,throttle:1})
 expect(c.speed).toBe(-7)
 c.kind='boat';c.speed=25;boatStep(c,rest)
 expect(c.speed).toBe(-5)
})
test('four tyre contacts follow an inclined plane while the cabin responds to braking and recovers',()=>{
 const c=setup(),platform=new T.Group(),body=new T.Group(),wheels:T.Group[]=[]
 const d=dimensions.hatch
 for(const s of [-1,1])for(const t of [-1,1]){
  const w=new T.Group()
  w.position.set(s*(d.w-.131),d.r,t*d.axle)
  wheels.push(w)
 }
 platform.add(...wheels,body)
 const ride=suspension('hatch',platform,body,wheels)
 ride(c,0)
 for(const wheel of wheels){
  const p=wheel.getWorldPosition(new T.Vector3())
  expect(p.y-d.r).toBeCloseTo(.07*p.x-.092*p.z,2)
 }
 c.speed=19;c.longitudinal=-12;c.lateral=9
 for(let i=0;i<18;i++)ride(c,1/60)
 expect(body.rotation.x).toBeLessThan(-.015)
 expect(body.rotation.z).toBeGreaterThan(.01)
 c.clearMotion()
 for(let i=0;i<65;i++)ride(c,1/60)
 expect(Math.abs(body.rotation.x)+Math.abs(body.rotation.z)).toBeLessThan(.0001)
 const bicycle=new T.Group()
 bikeGrade(c,bicycle)
 expect(Math.tan(bicycle.rotation.x)).toBeCloseTo(.092,4)
})
test('the bike camera sits closer and can cut straight to a rear view and back',()=>{
 const c=setup(),camera=new T.PerspectiveCamera()
 chase(camera,c,1)
 const car=camera.position.clone()
 c.kind='bike'
 chase(camera,c,1)
 expect(camera.position.z).toBeLessThan(car.z-3)
 expect(camera.position.y).toBeGreaterThan(1.93)
 chase(camera,c,1/60,1,0,true)
 expect(camera.position.z).toBeLessThan(96)
 chase(camera,c,1/60,1,0,false)
 expect(camera.position.z).toBeGreaterThan(104)
})

test('the nose and rear corners detect low posts and allow reversing away',()=>{
 const c=setup()
 c.speed=18
 c.blocked=(x,y,z,r)=>Math.hypot(x-500.47,z-96)<r+.11
 for(let i=0;i<20&&c.speed>0;i++)c.step({...rest,throttle:1})
 expect(c.position.z).toBeGreaterThan(97.9)
 expect(c.speed).toBeLessThan(0)
 const z=c.position.z
 c.step(rest)
 expect(c.position.z).toBeGreaterThan(z)
 c.kind='bike'
 c.blocked=(x,y,z,r)=>Math.hypot(x-500,z-99.39)<r+.11
 c.position.set(500,0,100);c.clearMotion()
 for(let j=0;j<28;j++)c.step({...rest,brake:1})
 expect(c.position.z).toBeGreaterThan(100.31)
})
