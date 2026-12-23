import {expect,test} from 'vitest'
import {Vector3} from 'three/webgpu'
import {undock} from '../src/move/undock'
import type {TileWorld} from '../src/world/tiles'
import type {Parked} from '../src/world/parking'

const w={solid:()=>false} as unknown as TileWorld
const dock:Parked={id:'dock@0/0#0',mode:'bike',position:new Vector3(),angle:0}
test('hire bikes face away from the rack and turn along the kerb at a boundary',()=>{
 const open={floor:()=>0,blocked:()=>false}
 const start=undock(dock,w,open)
 expect(start.position).toBe(dock.position)
 expect(start.angle).toBeCloseTo(Math.PI)
 const edge=undock(dock,w,{...open,floor:(_x,z)=>z<.3?0:undefined})
 expect(Math.abs(Math.cos(edge.angle))).toBeLessThan(.2)
 expect(dock.angle).toBe(0)
})
test('the launch corridor respects other parked vehicles and street hardware',()=>{
 const other={floor:()=>0,blocked:(x:number,_y:number,z:number,r:number)=>Math.hypot(x,z-1)<r+.37}
 const safe=undock(dock,w,other)
 for(let i=0;i<80;i++){
  const x=safe.position.x-Math.sin(safe.angle)*i*.02,z=safe.position.z-Math.cos(safe.angle)*i*.02
  expect(other.blocked(x,0,z,.225)).toBe(false)
 }
})
