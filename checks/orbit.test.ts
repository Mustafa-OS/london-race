import {test,expect,vi} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {orbit} from '../src/move/orbit'
import {Foot} from '../src/move/onFoot'

test('the walking camera clears a queue behind the player without bobbing between heights',()=>{
 vi.stubGlobal('document',{querySelector:()=>({addEventListener(){}})})
 try{
  let rear=1.06
  const p=new Vector3(),cam=new PerspectiveCamera(59,16/9,.1,100)
  const person=new Foot(p,{floor:()=>0,blocked:(_x,y,z,r)=>z+r>rear&&y<1.85})
  const look=orbit(cam,()=>true)
  look.start(p,0)
  expect(look.update(person,0)).toBe(true)
  expect(cam.position.y).toBeGreaterThan(3.2)
  const stable=cam.position.clone()
  for(let i=0;i<60;i++){
   expect(look.update(person,1/60)).toBe(true)
   expect(cam.position.distanceTo(stable)).toBeLessThan(.02)
  }
  rear=12
  for(let i=0;i<120;i++)look.update(person,1/60)
  expect(cam.position.y).toBeLessThan(2.4)
  expect(cam.position.z).toBeGreaterThan(3.95)
 }finally{vi.unstubAllGlobals()}
})
