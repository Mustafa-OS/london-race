import {beforeAll,expect,test} from 'vitest'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'
import {Matrix4,Ray,Vector3} from 'three/webgpu'

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
let root:import('@gltf-transform/core').Root
beforeAll(async()=>{
 await MeshoptDecoder.ready
 root=(await io.read('public/art/hyde.glb')).getRoot()
})

test('the packed Hyde Park lettering stays flat and the border clears the railings',()=>{
 const angle=Math.atan2(-166.43+151.643,-2366.52+2401.344)
 const c=Math.cos(angle),s=Math.sin(angle)
 const letters:Vector3[]=[],leaves:Vector3[]=[]
 let clearance=Infinity
 const strokes:[number,number][]=[]
 for(const node of root.listNodes())for(const prim of node.getMesh()?.listPrimitives()??[]){
  const matrix=new Matrix4().fromArray(node.getWorldMatrix())
  const pos=prim.getAttribute('POSITION')!,colour=prim.getAttribute('COLOR_0')
  if(!colour)continue
  const p=new Vector3(),xyz=[0,0,0],rgb=[0,0,0]
  const ink=new Map<number,number>()
  for(let i=0;i<pos.getCount();i++){
   p.fromArray(pos.getElement(i,xyz)).applyMatrix4(matrix)
   if(p.x < -2384||p.x > -2366)continue
   const x=p.x+2366.52,z=p.z+166.43
   const u=c*x+s*z,v=c*z-s*x
   const [r,g,b]=colour.getElement(i,rgb)
   if(Math.abs(u+2.427)<1.43&&Math.abs(p.y-13.123)<.21&&v>.16&&r>.72&&g>.53){
    letters.push(new Vector3(u,p.y,v))
    ink.set(i,u)
   }
   if(u < -.6&&u > -13&&v > -2.5&&v < .4&&g > r*1.2&&r > b*1.1)
    leaves.push(new Vector3(u,p.y,v))
   // The mapped tree has a 46 cm collision radius. Include flower heads,
   // stems and overhanging leaves when checking the base of the trunk.
   if(p.y<13.2)clearance=Math.min(clearance,Math.hypot(p.x+2373.61,p.z+165.13))
  }
  if(!ink.size)continue
  const indices=prim.getIndices()!.getArray()!
  for(let i=0;i<indices.length;i+=3){
   const a=ink.get(indices[i]),b=ink.get(indices[i+1]),d=ink.get(indices[i+2])
   if(a!==undefined&&b!==undefined&&d!==undefined)
    strokes.push([Math.min(a,b,d),Math.max(a,b,d)])
  }
 }
 // A shared quantisation box with the Serpentine used to round a 15 mm
 // hairline to a 20 mm grid, even when its source curve was perfectly flat.
 const span=(axis:'x'|'y'|'z')=>{
  const values=letters.map(p=>p[axis])
  return Math.max(...values)-Math.min(...values)
 }
 expect(span('z')).toBeLessThan(.002)
 expect(span('x')).toBeGreaterThan(2.65)
 expect(span('y')).toBeCloseTo(.34,2)
 let end=-Infinity,glyphs=0
 for(const [a,b] of strokes.sort((a,b)=>a[0]-b[0])){
  if(a>end+.002)glyphs++
  end=Math.max(end,b)
 }
 expect(glyphs).toBe(8)
 expect(leaves.length).toBeGreaterThan(5000)
 expect(leaves.every(p=>p.z<-.07)).toBe(true)
 expect(clearance).toBeGreaterThan(.46)
})

test('the painted Serpentine skiff has separate inner and outer hull surfaces',()=>{
 const triangles=new Set<string>()
 const normals=new Map<string,Vector3[]>()
 const shell:[Vector3,Vector3,Vector3,boolean][]=[]
 let count=0
 for(const node of root.listNodes())for(const prim of node.getMesh()?.listPrimitives()??[]){
  const matrix=new Matrix4().fromArray(node.getWorldMatrix())
  const pos=prim.getAttribute('POSITION')!,indices=prim.getIndices()!.getArray()!
  const p=new Vector3(),xyz=[0,0,0],inside=new Map<number,string>()
  const normal=prim.getAttribute('NORMAL')!
  const positions=new Map<number,Vector3>(),colour=prim.getAttribute('COLOR_0')!
  for(let i=0;i<pos.getCount();i++){
   p.fromArray(pos.getElement(i,xyz)).applyMatrix4(matrix)
   if(Math.abs(p.x+2930)<.8&&Math.abs(p.z+401)<2.1){
    const key=p.toArray().map(a=>a.toFixed(4)).join('/')
    inside.set(i,key)
    positions.set(i,p.clone())
    // Blender can tessellate coincident quads on opposite diagonals.
    const n=new Vector3().fromArray(normal.getElement(i,xyz)).normalize()
    const previous=normals.get(key)??[]
    expect(previous.some(a=>a.dot(n)<-.99),key).toBe(false)
    previous.push(n)
    normals.set(key,previous)
   }
  }
  if(!inside.size)continue
  for(let i=0;i<indices.length;i+=3){
   const points=[inside.get(indices[i]),inside.get(indices[i+1]),inside.get(indices[i+2])]
   if(points.some(a=>!a))continue
   count++
   triangles.add(points.sort().join(' '))
   const [r,g]=colour.getElement(indices[i],xyz)
   shell.push([positions.get(indices[i])!,positions.get(indices[i+1])!,positions.get(indices[i+2])!,r>4*g])
  }
 }
 expect(count).toBeGreaterThan(100)
 expect(triangles.size).toBe(count)
 // Below the seats, the red paint must lie beyond the lining on both
 // sides even where the bow and stern taper steeply.
 const ray=new Ray(),hit=new Vector3()
 let minimum=Infinity
 for(const s of [-1,1])for(let z=-1.76;z<1.56;z+=.047)for(const y of [.082,.112,.146]){
  ray.origin.set(-2930,15.19+y,-401+z)
  ray.direction.set(s,0,0)
  let outer=Infinity,inner=Infinity
  for(const [a,b,c,red] of shell){
   if(!ray.intersectTriangle(a,b,c,false,hit))continue
   const d=hit.distanceTo(ray.origin)
   if(red)outer=Math.min(outer,d)
   else inner=Math.min(inner,d)
  }
  expect(Number.isFinite(outer+inner)).toBe(true)
  minimum=Math.min(minimum,outer-inner)
 }
 expect(minimum).toBeGreaterThan(.015)
})
