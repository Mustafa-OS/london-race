import * as T from 'three/webgpu'

// Static, opaque scenery only. Use one set of vertex buffers and group
// index triples by location. Each view (including both mirrors) can then
// reject a section without losing a triangle that crosses its boundary.
export function sections(g:T.BufferGeometry,across:number,along:number){
 const index=g.index!,p=g.getAttribute('position')
 const cells=across*along
 const n=index.count,source=index.array
 const counts=new Uint32Array(cells),ids=new Uint16Array(n/3)
 if(!g.boundingBox)g.computeBoundingBox()
 const {min,max}=g.boundingBox!
 const sx=across/(max.x-min.x||1),sz=along/(max.z-min.z||1)
 for(let i=0;i<n;i+=3){
  const k=source[i]
  const x=Math.max(0,Math.min(across-1,Math.floor((p.getX(k)-min.x)*sx)))
  const z=Math.max(0,Math.min(along-1,Math.floor((p.getZ(k)-min.z)*sz)))
  const id=x+across*z
  counts[id]+=3
  ids[i/3]=id
 }
 const lists=Array.from(counts,size=>new Uint32Array(size))
 counts.fill(0)
 for(let i=0;i<n;i+=3){
  const id=ids[i/3],out=lists[id],j=counts[id]
  out[j]=source[i];out[j+1]=source[i+1];out[j+2]=source[i+2]
  counts[id]+=3
 }
 const result:T.BufferGeometry[]=[]
 const point=new T.Vector3()
 for(const list of lists){
  if(!list.length)continue
  const part=new T.BufferGeometry()
  for(const key in g.attributes)part.setAttribute(key,g.attributes[key])
  part.setIndex(new T.BufferAttribute(list,1))
  const box=new T.Box3()
  for(let j=0;j<list.length;j++)box.expandByPoint(point.fromBufferAttribute(p,list[j]))
  part.boundingBox=box
  part.boundingSphere=box.getBoundingSphere(new T.Sphere())
  result.push(part)
 }
 return result
}

export function splitBanks(root:T.Group,across:number,along:number){
 const large:T.Mesh[]=[]
 root.traverse(o=>{
  if(o instanceof T.Mesh&&o.geometry.index?.count>300000&&!o.geometry.groups.length&&
   !Array.isArray(o.material)&&!o.material.transparent)large.push(o)
 })
 for(const mesh of large){
  const pieces=sections(mesh.geometry,across,along)
  mesh.geometry=pieces[0]
  for(let i=1;i<pieces.length;i++){
   const part=mesh.clone(false)
   part.geometry=pieces[i]
   mesh.parent!.add(part)
  }
 }
 return root
}
