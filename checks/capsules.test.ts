import {test,expect} from 'vitest'
import * as T from 'three/webgpu'
import {capsules} from '../src/world/capsules'
test('32 level cabins preserve packed transforms around a complete revolution',()=>{
 const pod=new T.Group(),centre=new T.Group(),offset=new T.Group()
 offset.position.set(.2,1,-.6)
 pod.add(offset)
 for(const roughness of [.3,.71]){
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness}))
  mesh.scale.set(.125,.25,.175)
  offset.add(mesh)
 }
 const rotate=capsules(centre,pod)
 expect(centre.children.length).toBe(2)
 const [glass,shell]=centre.children as T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>[]
 expect(glass.material.transparent).toBe(true)
 expect(shell.material.transparent).toBe(false)
 for(const spin of [0,.65,Math.PI,2*Math.PI]){
  rotate(spin)
  const m=new T.Matrix4()
  for(const part of [glass,shell]){
   expect(part.count).toBe(32)
   for(let i=0;i<part.count;i++){
    part.getMatrixAt(i,m)
    const a=spin+i*Math.PI/16
    expect(m.elements.slice(0,10)).toEqual([.125,0,0,0,0,.25,0,0,0,0])
    expect(m.elements[12]).toBeCloseTo(.2,5)
    expect(m.elements[13]).toBeCloseTo(1+65.75*Math.cos(a),5)
    expect(m.elements[14]).toBeCloseTo(-.6+65.75*Math.sin(a),5)
   }
  }
 }
})
