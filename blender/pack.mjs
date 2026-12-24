import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {meshopt,join} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import {statSync} from 'node:fs'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
// Static Blender exports have one primitive per paint colour. Preserve the
// original linear colour at each vertex and merge only matching BRDFs.
async function batch(doc,name){
 const root=doc.getRoot(),groups=new Map()
 const buffer=root.listBuffers()[0]
 for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
  const mat=prim.getMaterial()
  if(name==='towerbridge'&&['45414a','a59584'].includes(mat?.getName()))continue
  if(!mat||mat.getBaseColorTexture()||mat.getNormalTexture()||mat.getAlphaMode()!=='OPAQUE'||prim.getAttribute('COLOR_0'))continue
  const key=JSON.stringify([mat.getRoughnessFactor(),mat.getMetallicFactor(),mat.getDoubleSided(),mat.getEmissiveFactor(),mat.listExtensions().map(x=>x.extensionName)])
  if(mat.listExtensions().length)continue
  const col=mat.getBaseColorFactor()
  if(!groups.has(key))groups.set(key,mat.clone().setBaseColorFactor([1,1,1,1]))
  const n=prim.getAttribute('POSITION').getCount()
  const data=new Float32Array(n*3)
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)data[i*3+j]=col[j]
  prim.setAttribute('COLOR_0',doc.createAccessor().setType('VEC3').setArray(data).setBuffer(buffer))
  prim.setMaterial(groups.get(key))
 }
 await doc.transform(join())
}
for(const name of process.argv.slice(2)){
 if(!/^[a-z0-9-]+$/.test(name))throw Error('asset name')
 const doc=await io.read('checks/out/'+name+'.glb')
 if(!name.startsWith('gt-')&&!['hatch','sport','electric','taxi','bus','proof'].includes(name))await batch(doc,name)
 await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16}))
 const path='public/art/'+name+'.glb'
 await io.write(path,doc)
 await io.read(path)
 console.log(name,statSync(path).size)
}
