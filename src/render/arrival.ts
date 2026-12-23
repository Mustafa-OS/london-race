import * as T from 'three/webgpu'

// The Tube replaces the scene completely. Even if tile decoding finishes
// during the journey, the next street frame otherwise has to upload an
// entire city district. Feed one static geometry per frame to the same
// manager the renderer uses, so normal tile eviction still frees it.
interface Manager {
 has(g:T.BufferGeometry):boolean
 initGeometry(g:T.BufferGeometry):void
 updateAttribute(a:T.BufferAttribute|T.InterleavedBufferAttribute,type:number):void
}

export function prepareDistrict(renderer:T.WebGPURenderer,root:T.Group,x:number,z:number){
 // Three r188 Geometries. This is an optional fast path, gated on backend
 // and capabilities. No extra allocations or copies on WebGL 2.
 const {backend,_geometries:manager}=renderer as unknown as {backend:{isWebGPUBackend?:boolean},_geometries?:Manager}
 if(!backend.isWebGPUBackend||!manager?.initGeometry||!manager.updateAttribute||!manager.has)return
 const tiles:T.Mesh[]=[]
 const distance=(m:T.Mesh)=>(m.position.x+125-x)**2+(m.position.z+125-z)**2
 for(const item of root.children){
  if(item instanceof T.Mesh&&!(item instanceof T.InstancedMesh)&&!item.layers.isEnabled(1)&&distance(item)<625**2){
   tiles.push(item)
   for(const child of item.children)if(child instanceof T.Mesh)tiles.push(child)
  }
 }
 tiles.sort((a,b)=>distance(b)-distance(a))
 return ()=>{
  for(let item=tiles.pop();item;item=tiles.pop()){
   if(item.parent!==root&&item.parent?.parent!==root)continue
   const g=item.geometry
   if(manager.has(g))continue
   manager.initGeometry(g)
   for(const a of Object.values(g.attributes))manager.updateAttribute(a,1)
   if(g.index)manager.updateAttribute(g.index,2)
   return true
  }
  return false
 }
}
