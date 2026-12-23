import {expect,test} from 'vitest'
import {NodeIO} from '@gltf-transform/core'
import {getBounds} from '@gltf-transform/functions'
import {Scene,Vector3,type Mesh,type InstancedBufferGeometry} from 'three/webgpu'
import {meadow} from '../src/render/meadow'
import {paving} from '../src/world/pavement'

const species=[[1,9.87,2.65,.54],[2,8.16,2.43,.46],[3,15.09,2.3,.98]]
for(const [id,height,low,radius] of species)for(const suffix of ['','-low']){
 test(`tree ${id}${suffix} has one connected scaffold, with the leaf sprays seated on it`,async()=>{
  const mesh=(await new NodeIO().read(`public/materials/props/tree${id}${suffix}.glb`)).getRoot()
  const {min,max}=getBounds(mesh.listScenes()[0])
  expect(min[1]).toBeCloseTo(0,3)
  expect(max[1]).toBeCloseTo(height,2)
  const [bark,crown]=mesh.listMeshes()[0].listPrimitives()
  const points=bark.getAttribute('POSITION')!
  const indices=bark.getIndices()!.getArray()!
  // The one-draw version packs bark and leaves into opposite atlas halves.
  const uv=bark.getAttribute('TEXCOORD_0')!
  let wood=points.getCount()
  if(suffix){
   wood=0
   while(wood<points.getCount()&&uv.getElement(wood,[0,0])[0]<.5)wood++
  }
  let widest=0
  for(let i=0;i<wood;i++){
   const [x,y,z]=points.getElement(i,[0,0,0])
   if(y<=2.13)widest=Math.max(widest,Math.hypot(x,z))
  }
  expect(widest).toBeLessThanOrEqual(radius)
  // Collapse the UV seams before walking adjacent triangles. A detached
  // high branch should fail even if its gap is hidden by the foliage.
  const vertex=(p:number[])=>p.map(n=>Math.round(n*10000)).join(',')
  const coords=new Map<string,number>()
  const remap=Array.from({length:wood},(_,i)=>{
   const key=vertex(points.getElement(i,[]))
   if(!coords.has(key))coords.set(key,coords.size)
   return coords.get(key)!
  })
  const links=Array.from({length:coords.size},()=>new Set<number>())
  for(let i=0;i<indices.length&&indices[i]<wood;i+=3)for(let j=0;j<3;j++){
   const a=remap[indices[i+j]],b=remap[indices[i+(j+1)%3]]
   links[a].add(b)
   links[b].add(a)
  }
  const seen=new Set([0])
  for(const i of seen)for(const j of links[i])seen.add(j)
  expect(seen.size).toBe(coords.size)

  const leaves=(crown??bark).getAttribute('POSITION')!
  const start=suffix?wood:0
  let lowest=Infinity
  const joints=Array.from({length:wood},(_,i)=>points.getElement(i,[0,0,0]))
  for(let i=start;i<leaves.getCount();i+=4){
   for(let k=0;k<4;k++)lowest=Math.min(lowest,leaves.getElement(i+k,[0,0,0])[1])
   const left=leaves.getElement(i,[]),right=leaves.getElement(i+1,[])
   const stem=left.map((v,k)=>(v+right[k])*.5)
   // Independently rounded float32 positions can straddle a hash cell.
   if(!coords.has(vertex(stem))){
    expect(joints.some(p=>p.every((x,k)=>Math.abs(x-stem[k])<.000002))).toBe(true)
   }
  }
  expect(lowest).toBeCloseTo(low,2)
 })
}

test('shade shortens the grass, suppresses flowers and collects fallen leaves in the same draw',()=>{
 const soil=paving(new Float32Array([0,0,0,50,0,0,50,0,50,0,0,50]),
  new Uint32Array([0,1,2,0,2,3]),new Uint8Array(Array(4).fill([0,0,0,16]).flat()))
 const scene=new Scene(),world={pavement:()=>soil,terrainVersion:0}
 const update=meadow(scene,world,x=>x<25?1:0)
 update(new Vector3(25,1,25),.016)
 expect(scene.children.length).toBe(1)
 const g=(scene.children[0] as Mesh<InstancedBufferGeometry>).geometry
 expect(g.index!.count/3).toBeLessThanOrEqual(459)
 expect(g.getAttribute('feature').count).toBe(g.getAttribute('position').count)
 const roots=g.getAttribute('root'),scatter=g.getAttribute('scatter')
 let flowered=0,shaded=0
 for(let i=0;i<g.instanceCount;i++){
  if(roots.getX(i)<25){
   shaded++
   expect(roots.getW(i)).toBeLessThan(.11)
   expect(scatter.getX(i)).toBe(0)
   expect(scatter.getY(i)).toBe(1)
  }else if(scatter.getX(i)>0)flowered++
 }
 expect(shaded).toBeGreaterThan(500)
 expect(flowered).toBeGreaterThan(10)
 expect(flowered).toBeLessThan(200)
})
