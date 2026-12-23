import {expect,test} from 'vitest'
import * as T from 'three/webgpu'
import {tubeHall} from '../src/render/tubeHall'
import {Build,Finish} from '../src/render/tubeHallKit'
import {lines} from '../src/game/transit'

const height=(x:number)=>Math.max(0,Math.min(9,(x-9)*.6))
const atEntry=new T.Vector3(35.7,9,2)
const matrix=(mesh:T.InstancedMesh,i:number)=>{
 const m=new T.Matrix4()
 mesh.getMatrixAt(i,m)
 return m
}

test('both lines have a continuous clear walking route from the street to the platform',()=>{
 const heights=new Map<string,number>()
 for(const line of lines)for(const name of line.stops){
  const {root,update}=tubeHall(name,line.name as 'Jubilee'|'Piccadilly',line.stops.at(-1)!)
  update(.6,new T.Vector3(29,9,2))
  root.updateMatrixWorld()
  const box=new T.Box3().setFromObject(root)
  expect(box.min.x,name).toBeCloseTo(7.4,4)
  expect(box.max.x,name).toBeLessThan(38.1)
  expect(box.min.z,name).toBeGreaterThan(-5.6)
  expect(box.max.z,name).toBeLessThan(9.6)
  expect(box.min.y,name).toBeGreaterThan(-5.2)
  heights.set(name,box.max.y)
  let draws=0,triangles=0
  root.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const count=o instanceof T.InstancedMesh?o.count:1
   triangles+=count*o.geometry.index!.count/3
   draws++
   expect(o.castShadow).toBe(false)
   expect(Number.isFinite(o.geometry.boundingSphere!.radius)).toBe(true)
  })
  expect(draws,name).toBeLessThanOrEqual(7)
  expect(triangles,name).toBeLessThan(150000)
  for(const x of [7.49,8.241,9.296,15.813,23.951,24.127,25.859,29.001,35.803]){
   const below=new T.Raycaster(new T.Vector3(x,height(x)+.2,2),new T.Vector3(0,-1,0),0,.32)
   const hits=below.intersectObject(root,true)
   expect(hits[0]?.point.y,name+' landing at '+x).toBeCloseTo(height(x),0)
   expect(Math.abs(hits[0].point.y-height(x))).toBeLessThan(.108)
  }
  for(const z of [1.42,2,2.58])for(const offset of [.22,1.956]){
   for(const [x1,x2] of [[7.41,9],[9,24],[24,35.81]]){
    const from=new T.Vector3(x1,height(x1)+offset,z),to=new T.Vector3(x2,height(x2)+offset,z)
    const ray=new T.Raycaster(from,to.clone().sub(from).normalize(),0,from.distanceTo(to))
    expect(ray.intersectObject(root,true).map(h=>[h.object.name,h.point]),name).toEqual([])
   }
  }
 }
 expect(heights.size).toBe(7)
 expect(heights.get('Westminster')).toBeGreaterThan(21)
 expect(heights.get('Southwark')).toBeLessThan(19)
 expect(heights.get('Piccadilly Circus')).toBeLessThan(14)
 expect(heights.get('Green Park')).toBeLessThan(14)
})

test('escalator treads keep their pitch at 1.28 m/s and change direction without jumps or gaps',()=>{
 const hall=tubeHall('Westminster','Jubilee','London Bridge')
 const mesh=hall.root.getObjectByName('Escalator steps') as T.InstancedMesh
 const position=(lane:number,i:number)=>new T.Vector3().setFromMatrixPosition(matrix(mesh,lane*51+i))
 const snapshot=()=>[0,1,2].map(i=>position(i,20).x)
 const delta=(a:number[],b:number[],moves:number[])=>moves.forEach((x,i)=>expect(b[i]-a[i]).toBeCloseTo(x,5))
 expect(mesh.count).toBe(3*51)
 const a=snapshot()
 hall.update(.25,atEntry)
 const b=snapshot()
 delta(a,b,[.32,-.32,-.32])
 hall.update(.25,atEntry,-1)
 expect(snapshot()).toEqual(b)
 hall.update(.5,atEntry,-1)
 delta(b,snapshot(),[.32,.32,-.32])
 for(const seconds of [.513,9.174,49.81,1917.348]){
  hall.update(seconds,atEntry)
  for(let lane=0;lane<3;lane++){
   const p=Array.from({length:51},(_,i)=>position(lane,i)).sort((a,b)=>a.x-b.x)
   for(let i=0;i<51;i++){
    const {x,y,z}=p[i]
    expect(x).toBeGreaterThanOrEqual(8)
    expect(x).toBeLessThan(25)
    expect(z).toBe(lane*2)
    expect(y).toBeCloseTo(height(x)+.004,5)
    expect((i===50?p[0].x+17:p[i+1].x)-x).toBeCloseTo(1/3,5)
   }
  }
 }
})

test('central gate clears the player from either direction and adjacent gates track the commuters',()=>{
 const hall=tubeHall('Piccadilly Circus','Piccadilly','Hyde Park Corner')
 const mesh=hall.root.getObjectByName('Automatic ticket gates') as T.InstancedMesh
 const clearance=(lane:number)=>{
  const bounds=(i:number)=>mesh.geometry.boundingBox!.clone().applyMatrix4(matrix(mesh,2*lane+i))
  return bounds(1).min.z-bounds(0).max.z
 }
 expect(clearance(2)).toBeLessThan(.03)
 for(const x of [30.51,27.49]){
  hall.update(0,new T.Vector3(x,9,2))
  expect(clearance(2)).toBeGreaterThan(.2)
  expect(clearance(2)).toBeLessThan(1.2)
 }
 for(const x of [30,29,28]){
  hall.update(0,new T.Vector3(x,9,2))
  expect(clearance(2)).toBeGreaterThan(1.22)
 }
 for(let i=0;i<3;i++)for(const [lane,offset] of [[1,4.5],[3,16.5]]){
  hall.update((40*i+19.5-offset)/1.28,atEntry)
  expect(clearance(lane)).toBeGreaterThan(1.22)
  for(let j=0;j<5;j++)if(j!==lane)expect(clearance(j)).toBeLessThan(.03)
 }
})

test('packed batches preserve positions, normals, colours, artwork and indices when they grow',()=>{
 function sample(capacity:number){
  const batch=new Build(capacity)
  batch.box(1,2,3,1.25,2,.25,0x88aaff,Finish.Steel,.31,.052)
  batch.rod([2,3,4],[1,4,-6],.033)
  batch.label('exit',.5,1.2,2.1,.88,.21,1,0)
  batch.face([0,0,1],[1,0,1],[1,0,0],[0,0,0],0x885c3f,Finish.Floor,[.7,.9,.8,1.1])
  return batch.geometry()
 }
 const expanded=sample(1),sized=sample(512)
 expect(expanded.index!.array).toEqual(sized.index!.array)
 for(const key of ['position','normal','color','uv']){
  const a=expanded.getAttribute(key),b=sized.getAttribute(key)
  expect(a.count).toBeGreaterThan(100)
  expect(a.array).toEqual(b.array)
  expect(a.array.every(Number.isFinite)).toBe(true)
 }
})
