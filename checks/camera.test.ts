import {test,expect} from 'vitest'
import {PerspectiveCamera} from 'three/webgpu'
import {Car} from '../src/move/car'
import {chase} from '../src/move/chaseCamera'
import type {TileWorld} from '../src/world/tiles'

test('camera moves forward when reversing up to a wall',()=>{
 const world={solid:(_x:number,z:number)=>z>3.5} as TileWorld
 const c=new Car(world),camera=new PerspectiveCamera()
 c.position.set(0,1,0);c.angle=0
 chase(camera,c,1)
 expect(camera.position.z).toBeLessThan(3.5)
 expect(camera.position.y).toBeGreaterThan(4)
 c.position.z=-20
 chase(camera,c,1)
 expect(camera.position.z).toBeCloseTo(-11.6)
})
