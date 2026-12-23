import { describe, it, expect } from 'vitest'
import * as T from 'three/webgpu'
import { tubePlatform, tubeTunnel } from '../src/render/tubePlatform'
import { lines } from '../src/game/transit'

// Reject whole batches by the finite segment before the exact triangle
// test. Rebuild after motion so the bounds include the translated leaves.
const world=new WeakMap<T.Group,{mesh:T.Mesh,box:T.Box3}[]>()
function measure(root:T.Group){
  root.updateMatrixWorld()
  const batches:{mesh:T.Mesh,box:T.Box3}[]=[]
  root.traverse(mesh=>{
    if(mesh instanceof T.Mesh)batches.push({mesh,box:new T.Box3().setFromObject(mesh)})
  })
  world.set(root,batches)
}
function probe(root:T.Group,x:number,y:number,z:number,length:number,dx=0,dy=0,dz=0){
  const from=new T.Vector3(x,y,z),direction=new T.Vector3(dx,dy,dz)
  const to=from.clone().addScaledVector(direction,length)
  const segment=new T.Box3().setFromPoints([from,to]).expandByScalar(.0001)
  const candidates=world.get(root)!.filter(b=>b.box.intersectsBox(segment))
  return new T.Raycaster(from,direction,0,length).intersectObjects(candidates.map(b=>b.mesh),false)[0]
}
function floor(root:T.Group,x:number,y:number,z:number){
  return probe(root,x,y,z,1,0,-1)?.point.y
}
describe('Station kit',()=>{
  it('carries the rails and both sides of the bore through each portal and into the distance',()=>{
    const {root}=tubePlatform('Green Park','Jubilee','Westminster')
    measure(root)
    for(const end of [-1,1])for(const z of [50.4,69.96,70.04,99.72,124.3]){
      for(const dir of [-1,1]){
        expect(floor(root,.717*dir,-.44,z*end)).toBeCloseTo(-.91,2)
        const wall=probe(root,0,1.125,z*end,2.5,dir)
        expect(wall?.distance).toBeGreaterThan(1.45)
        expect(wall?.distance).toBeLessThan(2.45)
      }
    }
  })
  it('leaves room for the doorway clearances during boarding and seals on closing',()=>{
    const {root,update}=tubePlatform('Westminster','Jubilee','London Bridge')
    for(const open of [0,.5,1,.25,0]){
      update(open,5,0,0)
      measure(root)
      for(const y of [.07,.84,1.936]){
        expect(!!probe(root,1.33,y,2.061,.45,1)).toBe(open===0)
        expect(!!probe(root,1.33,y,2.714,.45,1)).toBe(open<1)
      }
    }
  })
  it('keeps two-sided route signs at the entrance apart from the repeated LED and CCTV fixtures',()=>{
    const {root}=tubePlatform('Piccadilly Circus','Piccadilly','Green Park')
    const boards=root.getObjectByName('Hanging route boards labels') as T.Mesh
    expect(boards).toBeInstanceOf(T.Mesh)
    expect(boards).not.toBeInstanceOf(T.InstancedMesh)
    expect(boards.geometry.index!.count).toBe(2*2*6)
    const extent=new T.Box3().setFromObject(boards)
    expect(extent.min.z).toBeGreaterThan(-.9)
    expect(extent.max.z).toBeLessThan(4.9)
    const led=root.getObjectByName('Live destination display board') as T.InstancedMesh
    expect(led.count).toBe(6)
  })
  for(const line of lines)for(const name of line.stops){
    const type=line.name as 'Jubilee'|'Piccadilly'
    const edge=type==='Jubilee'&&name!=='Green Park'
    it(type+' at '+name+' joins the hall, platform and train',()=>{
      const platform=tubePlatform(name,type,line.stops.at(-1)!)
      const root=platform.root
      platform.update(0,0,7)
      measure(root)
      for(const z of [-.8,2,4.8]){
        expect(probe(root,7.5,1.66,z,5.8,-1)).toBeUndefined()
        expect(floor(root,1.5,.25,z)).toBeCloseTo(0,2)
        expect(floor(root,7.28,.25,z)).toBeCloseTo(0,2)
      }
      expect(floor(root,6.91,.72,12.26)).toBeCloseTo(.45,2)
      for(const x of [-.717,.717])expect(floor(root,x,-.44,2)).toBeCloseTo(-.91,2)
      for(const sign of [-1,1])for(const x of [-1.32,1.32]){
        expect(probe(root,x,2.48,0,79,0,0,sign)).toBeUndefined()
      }
      const doors=Array.from({ length:5 },(_,i)=>[-6,-2,2,6].map(z=>z+19*(i-2))).flat()
      for(const z of doors)expect(!!probe(root,1.33,1.6,z+.3,.45,1)).toBe(edge)
      platform.update(1,9,0)
      measure(root)
      for(const z of doors)for(const offset of [-.714,0,.714]){
        expect(probe(root,1.33,1.2,z+offset,.45,1)).toBeUndefined()
      }
    })
  }
  for(const type of ['Jubilee','Piccadilly'] as const)it(type+' has a continuous moving bore on both sides',()=>{
    const tunnel=tubeTunnel(type)
    for(const metres of [-.1,0,12.4,9732]){
      tunnel.update(metres,metres/10)
      measure(tunnel.root)
      for(const side of [-1,1])for(const z of [-48,0,48]){
        const hit=probe(tunnel.root,0,1.39,z,3,side)
        expect(hit?.distance).toBeGreaterThan(1.45)
        expect(hit?.distance).toBeLessThan(2.5)
        expect(floor(tunnel.root,.717,-.44,z)).toBeCloseTo(-.91,2)
      }
    }
  })
})
