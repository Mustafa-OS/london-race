import {test,expect} from 'vitest'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {getBounds} from '@gltf-transform/functions'
import {MeshoptDecoder} from 'meshoptimizer'
import {horizon} from '../src/world/landmarks'
test('landmark distance levels preserve location, material palette and skylines',async()=>{
 await MeshoptDecoder.ready
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
 for(const [id,threshold] of Object.entries(horizon)){
  const [near,far]=await Promise.all(['','-horizon'].map(async suffix=>{
   const doc=await io.read('public/art/'+id+suffix+'.glb')
   const root=doc.getRoot()
   const tris=root.listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>n+p.getIndices()!.getCount()/3,0)
   return {...getBounds(root.listScenes()[0]),tris,materials:root.listMaterials().map(m=>m.getName())}
  }))
  expect(far.tris,id).toBeLessThan(near.tris)
  expect(far.materials,id).toEqual(near.materials)
  for(const edge of ['min','max'] as const)for(let i=0;i<3;i++)
   expect(Math.abs(far[edge][i]-near[edge][i])*1080/threshold,id+' '+edge+i).toBeLessThan(1.5)
 }
},30000)
