import {test,expect} from 'vitest'
import {Car} from '../src/move/car'
import {fixed} from '../src/move/loop'
import {controls} from '../src/move/input'
import {Vector3} from 'three/webgpu'
const go={throttle:1,steer:0,handbrake:false,brake:0}
const road={readyAt:()=>true,surface:()=>({kind:0,y:4}),solid:()=>false,wet:()=>false,places:{parks:[]},safeSpotNear:()=>new Vector3(15,4,15)}
function drive(){
 const c=new Car(road as any)
 for(let i=0;i<720;i++)c.step(go)
 return c
}
test('speed, deterministic controls and emergency stopping',()=>{
 const c=drive()
 expect(c.position.equals(drive().position)).toBe(true)
 expect(c.speed).toBeGreaterThanOrEqual(28)
 expect(c.speed).toBeLessThanOrEqual(30)
 for(let i=0;i<240;i++){c.step({...go,brake:1,throttle:0});if(c.speed===0)break}
 expect(c.speed).toBe(0)
})
test('30 m/s wall impact and water recovery',()=>{
 const c=drive()
 c.speed=30
 c.world={...road,solid:()=>true} as any
 c.step(go)
 expect(c.speed).toBeLessThan(0)
 expect(c.position.y).toBe(4)
 c.world={...road,wet:()=>true} as any
 c.step(go)
 expect(c.position.toArray()).toEqual([15,4,15])
})
test('pause and lost focus',()=>{
 let steps=0
 fixed(()=>steps++)(30)
 expect(steps).toBeLessThanOrEqual(5)
 const target=new EventTarget()
 const read=controls(target)
 target.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyW'}))
 expect(read().throttle).toBe(1)
 target.dispatchEvent(new Event('blur'))
 expect(read().throttle).toBe(0)
})
