// Sub-pixel landmark meshes. Re-run after changing the original packed GLBs.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {compactPrimitive} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier as reduce} from 'meshoptimizer'
import assert from 'node:assert/strict'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,reduce.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
for(const id of ['palace','abbey','james','piccadilly','trafalgar','fortress','pauls','towerbridge','hyde','millennium','arch']){
 const doc=await io.read('public/art/'+id+'.glb')
 let total=0,kept=0
 for(const node of doc.getRoot().listNodes()){
  if(!node.getMesh())continue
  for(const prim of node.getMesh().listPrimitives()){
   const idx=prim.getIndices()
   const tri=Uint32Array.from(idx.getArray())
   total+=tri.length
   if(tri.length<3000||prim.getMaterial()?.getEmissiveFactor().some(x=>x)){kept+=tri.length;continue}
   const position=prim.getAttribute('POSITION'),colour=prim.getAttribute('COLOR_0')
   const verts=new Float32Array(position.getCount()*3),rgb=new Float32Array(verts.length)
   const size=node.getWorldScale(),p=[],c=[]
   for(let i=0;i<position.getCount();i++){
    position.getElement(i,p)
    if(colour)colour.getElement(i,c)
    for(let j=0;j<3;j++){verts[i*3+j]=p[j]*size[j];rgb[i*3+j]=c[j]??1}
   }
   const [indices,error]=reduce.simplifyWithAttributes(tri,verts,3,rgb,3,[.25,.25,.25],null,Math.floor(tri.length/36)*3,.115,['Permissive','Prune','ErrorAbsolute'])
   assert(error<=.116&&indices.length)
   kept+=indices.length
   prim.setIndices(idx.clone().setArray(indices))
   compactPrimitive(prim)
  }
 }
 await io.write('public/art/'+id+'-horizon.glb',doc)
 console.log(id,total/3,kept/3)
}
