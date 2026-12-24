import {expect,test} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {Car} from '../src/move/car'
import {chase} from '../src/move/chaseCamera'
import {freeLook} from '../src/move/freeLook'
import type {TileWorld} from '../src/world/tiles'

test('free look sweeps to both sides at any frame rate and returns to straight ahead',()=>{
 for(const hz of [24,60,120]){
  const look=freeLook()
  look.press()
  look.drag(-300,-450,1200,600)
  for(let i=0;i<hz/2;i++)look.update(1/hz)
  expect(look.pose.yaw).toBeCloseTo(Math.PI/2,4)
  expect(look.pose.lift).toBeCloseTo(1)
  look.release()
  for(let i=0;i<hz;i++)look.update(1/hz)
  expect(look.pose).toEqual({yaw:0,blend:0,lift:0})
  look.drag(600,0,1200,600)
  expect(look.update(1)).toEqual({yaw:0,blend:0,lift:0})
 }
})
test('full turns keep the car in frame, including where the boom retracts against a wall',()=>{
 const c=new Car({solid:(x:number)=>x>4.2} as unknown as TileWorld)
 const camera=new PerspectiveCamera(48,16/9,.42,6000)
 c.position.set(0,0,0);c.angle=0;c.speed=27
 const look=freeLook()
 look.press()
 for(let i=0;i<180;i++){
  look.drag(-8,i<90?-1.66:1.66,1440,810)
  chase(camera,c,1/60,1,0,false,true,0,undefined,look.update(1/60))
  camera.updateMatrixWorld()
  const centre=new Vector3(0,.75,0).project(camera)
  expect(Math.abs(centre.x)).toBeLessThan(.65)
  expect(Math.abs(centre.y)).toBeLessThan(.87)
  expect(camera.position.x).toBeLessThan(4.2)
 }
 expect(c.angle).toBe(0)
 expect(c.speed).toBe(27)
 look.reset()
 expect(look.pose.blend).toBe(0)
})
