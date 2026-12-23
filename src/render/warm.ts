import * as T from 'three/webgpu'

// Deferred objects should not synchronously compile their first pipelines in
// the middle of a race. Both the HDR scene and the reflection pass need a
// pipeline for the same shader with different sample counts.
export async function warm(r:T.WebGPURenderer,scene:T.Scene,objects:T.Object3D[]){
 const camera=new T.PerspectiveCamera(54,1,.1,80)
 camera.layers.enable(1)
 camera.position.z=15
 const group=new T.Group()
 for(const item of objects)item.traverse(o=>{
  if(!(o instanceof T.Mesh)||o.userData.effect)return
  const sample=o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh?o.clone(false):new T.Mesh(o.geometry,o.material)
  if(sample instanceof T.InstancedMesh&&sample.count===0)sample.count=1
  sample.name=o.name;sample.visible=true;sample.frustumCulled=false
  sample.receiveShadow=o.receiveShadow
  group.add(sample)
 })
 for(const samples of [4,1]){
  const target=new T.RenderTarget(4,4,{samples,type:T.HalfFloatType})
  const previous=r.getRenderTarget()
  let ready:Promise<void>
  try{
   r.setRenderTarget(target)
   ready=r.compileAsync(group,camera,scene)
  }finally{r.setRenderTarget(previous)}
  try{await ready}finally{target.dispose()}
 }
 for(const m of group.children)if(m instanceof T.InstancedMesh)m.dispose()
}
