import {test,expect} from 'vitest'
import {Matrix4,Vector3} from 'three/webgpu'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {getBounds} from '@gltf-transform/functions'
import {MeshoptDecoder} from 'meshoptimizer'
import {readFileSync} from 'node:fs'
import {landmarks} from '../src/world/landmarks'
test('mapped origins and model dimensions',async()=>{
 const places=JSON.parse(readFileSync('public/map/places.json','utf8')).landmarks
 expect(Object.keys(landmarks)).toHaveLength(13)
 await MeshoptDecoder.ready
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
 for(const [id,[name,x,z]] of Object.entries(landmarks)){
  const [a,b]=places[name]
  expect(Math.hypot(a-x,b-z),id).toBeLessThan(3)
  const doc=await io.read('public/art/'+id+'.glb')
  const {min,max}=getBounds(doc.getRoot().listScenes()[0])
  if(id==='pauls'||id==='shard'){
   const expected=id==='pauls'?111:310
   expect(Math.abs(max[1]-min[1]-expected),id).toBeLessThan(expected*.02)
  }
 }
 const tower=await io.read('public/art/westminster-0.glb')
 // The same GLB also contains Parliament's taller Victoria Tower.
 let finial=-Infinity
 for(const node of tower.getRoot().listNodes())for(const primitive of node.getMesh()?.listPrimitives()??[]){
  const matrix=new Matrix4().fromArray(node.getWorldMatrix()),v=new Vector3()
  const pos=primitive.getAttribute('POSITION')!,p=[0,0,0]
  for(let i=0;i<pos.getCount();i++){
   v.fromArray(pos.getElement(i,p)).applyMatrix4(matrix).toArray(p)
   if(Math.hypot(p[0]+228.2,p[2]-9.12)<1)finial=Math.max(finial,p[1])
  }
 }
 expect(Math.abs(finial-4.67-96)).toBeLessThan(1)
 const pod=await io.read('public/art/capsule.glb')
 const bounds=getBounds(pod.getRoot().listScenes()[0])
 expect(Math.abs(131.5+bounds.max[1]-bounds.min[1]-135)).toBeLessThan(2.7)
})
