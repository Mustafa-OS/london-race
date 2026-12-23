import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {TileWorld, guardSpeed} from '../src/world/tiles'
import {relative} from '../src/world/origin'
import {Vector3} from 'three/webgpu'
const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'))
test('30 m/s crossing both ways, two retries and bounded residency',async()=>{
 let failures=0
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>{
  if(failures<2){failures++;throw Error('retry')}
  return json(path)
 })
 const p=new Vector3(-3700,0,-600)
 expect(guardSpeed(30,w.readyAt(p))).toBeLessThan(30)
 for(const dir of [1,-1]){
  for(let n=0;n<700;n++){
   w.update(p,new Vector3(dir*30,0,0))
   await w.settled()
   expect(w.readyAt(p)).toBe(true)
   expect(Number.isFinite(w.heightAt(p.x,p.z))).toBe(true)
   expect(w.loaded.size).toBeLessThan(90)
   p.x+=dir*10
  }
 }
 expect(failures).toBe(2)
 expect(process.memoryUsage().rss).toBeLessThan(3e9)
})
test('stationary position at 9 km',()=>{
 const p=new Vector3(9000.0012,0,0)
 expect(relative(p).distanceTo(relative(p.clone()))).toBeLessThan(.001)
 expect(Math.abs(Math.fround(relative(p).x)-relative(p).x)).toBeLessThan(.001)
})

test('the cathedral foot tunnel is separate from the surface above',async()=>{
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 const x=1592.59177,z=-1638.56378
 w.update({x,z},{x:0,z:0});await w.settled()
 expect(w.surface(x,z,17.76).y).toBeCloseTo(17.76,1)
 expect(w.surface(x,z,12.83).kind).toBe(-2)
 expect(w.heightAt(x,z)).toBeGreaterThan(17)
})

test('evicting a cell releases renderer handles as well as vertex data',async()=>{
 const index=json('/tiles/index.json')
 const w=new TileWorld({...index,tiles:['0_0']},json('/map/places.json'),async path=>json(path),true)
 const saved=globalThis.fetch
 try{
  globalThis.fetch=async path=>new Response(readFileSync('public'+String(path)))
  w.update({x:0,z:0},{x:0,z:0})
  await w.settled()
  const mesh=w.group.children[0] as import('three/webgpu').Mesh
  let geometry=0,object=0
  mesh.geometry.addEventListener('dispose',()=>geometry++)
  mesh.addEventListener('dispose',()=>object++)
  w.update({x:3000,z:0},{x:0,z:0})
  expect(w.group.children).toHaveLength(0)
  expect(geometry).toBe(1)
  expect(object).toBe(1)
 }finally{globalThis.fetch=saved}
})

test('no vertical step off either abutment of Westminster or Tower Bridge',async()=>{
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 for(const [x,z,dx,dz,d] of [[-35,-11.8,1,.019,-125],[-35,-11.8,1,.019,125],[3173.07,-615.04,-.36356,.93156,-163],[3173.07,-615.04,-.36356,.93156,158]]){
  w.update({x,z},{x:0,z:0});await w.settled()
  let y=w.heightAt(x+dx*(d-Math.sign(d)),z+dz*(d-Math.sign(d)))
  for(let i=0;i<85;i++){
   const s=d+i*Math.sign(d),h=w.heightAt(x+s*dx,z+s*dz)
   expect(Math.abs(h-y)).toBeLessThan(.45)
   y=h
  }
 }
})

test('Millennium footbridge connects both banks and follows the measured span',async()=>{
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 w.update({x:1554,z:-1026},{x:0,z:0});await w.settled()
 let previous=10.5
 for(let s=1250;s>=841;s--){
  const x=s>=916?1552.312+(s-916)*.0144:1553.64+.052*(916-s)
  const level=w.surface(x,-s)
  expect(level.kind).toBe(3)
  expect(Math.abs(level.y-previous)).toBeLessThan(.45)
  if(s===1108)expect(level.y).toBeCloseTo(14.17,1)
  previous=level.y
 }
})

test('the one-off horizon uses measured outer blocks without adding playable tiles',async()=>{
 const w=new TileWorld({tiles:[],water:1.2},json('/map/places.json'))
 const saved=globalThis.fetch,files:string[]=[]
 try{
  globalThis.fetch=async path=>{
   files.push(String(path))
   return new Response(readFileSync('public'+String(path)))
  }
  w.expand()
  await Promise.all([w.horizon(),w.horizon()])
  const group=w.group.getObjectByName('Outer boroughs')!
  expect(group.children.length).toBeGreaterThan(10)
  expect(new Set(files).size).toEqual(files.length)
  expect(files.length).toBe(group.children.length+1)
  expect(w.loaded.size).toBe(0)
  for(const m of group.children){
   const g=(m as import('three/webgpu').Mesh).geometry
   expect(g.boundingSphere?.radius).toBeGreaterThan(0)
   expect(g.attributes.position.count).toBe(g.attributes.color.count)
  }
 }finally{globalThis.fetch=saved}
})

test('crossing the kerb on a slope does not snap between road centreline and terrain',async()=>{
 const w=new TileWorld(json('/tiles/index.json'),json('/map/places.json'),async path=>json(path))
 w.update({x:1265,z:-1557},{x:0,z:0})
 await w.settled()
 let previous=w.heightAt(1264,-1557.10)
 for(let n=1;n<=200;n++){
  const y=w.heightAt(1264+n*.04,-1557.10)
  expect(Math.abs(y-previous)).toBeLessThan(.18)
  previous=y
 }
})
