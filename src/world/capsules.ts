import * as T from 'three/webgpu'

// Only the wheel rotates. Each carriage hangs plumb at its own bearing.
// Keep the packed node's scale and local offset (meshopt quantisation).
export function capsules(centre:T.Group,pod:T.Group){
 const parts:{batch:T.InstancedMesh,base:T.Matrix4}[]=[]
 pod.updateMatrixWorld(true)
 pod.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const m:T.MeshStandardMaterial=o.material
  if(m.roughness<.4&&!m.emissive.getHex()){
   m.vertexColors=false
   m.color.setHex(0x6794b4)
   m.transparent=true
   m.opacity=.48
   m.depthWrite=false
   m.side=T.FrontSide
   m.roughness=.145
   m.metalness=.29
  }
  const batch=new T.InstancedMesh(o.geometry,m,32)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.boundingSphere=new T.Sphere(new T.Vector3(),72)
  centre.add(batch)
  parts.push({batch,base:o.matrixWorld.clone()})
 })
 const matrix=new T.Matrix4()
 function rotate(spin:number){
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16+spin,y=65.75*Math.cos(a),z=65.75*Math.sin(a)
   for(const {batch,base} of parts){
    matrix.copy(base)
    matrix.elements[13]+=y
    matrix.elements[14]+=z
    batch.setMatrixAt(i,matrix)
   }
  }
  for(const {batch} of parts)batch.instanceMatrix.needsUpdate=true
 }
 rotate(0)
 return rotate
}
