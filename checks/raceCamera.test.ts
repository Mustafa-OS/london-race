import {expect,test} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {Car} from '../src/move/car'
import {chase} from '../src/move/chaseCamera'
import type {TileWorld} from '../src/world/tiles'

test('chase leaves a clear vanishing point and frames the full rear axle at speed',()=>{
 const camera=new PerspectiveCamera(50,16/9,.1,6000)
 const c=new Car({solid:()=>false} as unknown as TileWorld)
 c.position.set(0,0,0);c.angle=0
 for(const v of [0,15,30]){
  c.speed=v
  chase(camera,c,1,1,0,false,true)
  camera.updateMatrixWorld()
  const corner=new Vector3(1,.12,2.34).project(camera)
  const far=new Vector3(0,0,-75).project(camera)
  const roof=new Vector3(0,1.31,.4).project(camera)
  expect(corner.x).toBeGreaterThan(.24)
  expect(corner.x).toBeLessThan(.37)
  expect(corner.y).toBeGreaterThan(-.98)
  expect(far.y-roof.y).toBeGreaterThan(.13)
 }
})
