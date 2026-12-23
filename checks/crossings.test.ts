import {test,expect} from 'vitest'
import {fairway} from '../src/world/riverLife'
import {crossings,pierDistance,onCrossing} from '../src/world/crossings'
import {readFileSync} from 'node:fs'
import {TileWorld} from '../src/world/tiles'
import {clearance} from '../src/world/clearance'

test('the ferry stays clear of the five new crossing substructures, including when dodging',()=>{
 const path=fairway()
 let closest=Infinity
 for(const dir of [-1,1])for(const slip of [-17,0,17])for(let d=16;d<path.length-16;d+=2){
  const p=path.sample(d,dir,slip)
  for(const fore of [-14,-7,0,7,14])for(const beam of [-4,0,4]){
   const x=p.x+p.fx*fore-p.fz*beam,z=p.z+p.fz*fore+p.fx*beam
   closest=Math.min(closest,pierDistance(x,z))
   if(closest<.1)throw Error('Ferry meets bridge at '+[x,z,dir,slip,fore,beam])
  }
 }
 expect(closest).toBeGreaterThan(.3)
})
test('deck and footway profiles are continuous, and the rails protect their edges',()=>{
 const read=(p:string)=>JSON.parse(readFileSync('public/'+p,'utf8'))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 const {blocked}=clearance(w,()=>[])
 for(const c of crossings)for(let s=4;s<c.length-3;s+=1.5){
  const x=c.x+c.dx*s,z=c.z+c.dz*s
  const local=(offset:number)=>[x-offset*c.dz,z+offset*c.dx] as const
  const deck=onCrossing(x,z)
  if(!c.carriage)expect(deck).toBeUndefined()
  else expect(deck?.y).toBeCloseTo(c.height(s),3)
  expect(Math.abs(c.height(s+1)-c.height(s))).toBeLessThan(.12)
  for(const sign of [-1,1]){
   const [a,b]=local(sign*(c.w-.13))
   expect(blocked(a,c.height(s)+.17,b,.3,1.74)).toBe(true)
   const [u,v]=local(sign*(c.w-1.2))
   expect(onCrossing(u,v)?.kind).toBe(3)
   expect(blocked(u,c.height(s)+.17,v,.3,1.74),c.id+' '+s).toBe(false)
  }
 }
})

import {Vector3} from 'three/webgpu'
import {pedestrianFlow} from '../src/world/pedestrians'
import {unpack} from '../src/world/readTile'
test('the footway above a main road cannot lift moving traffic or a newly spawned car',()=>{
 const read=(p:string)=>JSON.parse(readFileSync('public/'+p,'utf8'))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 w.loaded.set('9_-5',read('tiles/9_-5/collision.bin'))
 // Keep the narrow shoulder clear too. The mapped lane starts 0.4 m
 // further north, so assert road class at its measured centre.
 expect(w.surface(2449.4,-1028.55,6.2,true).y).toBeLessThan(8)
 const x=2450.07,z=-1032
 expect(w.surface(x,z).kind).toBe(3)
 for(const y of [6.2,Infinity]){
  const under=w.surface(x,z,y,true)
  expect(under.kind).toBe(0)
  expect(under.y).toBeLessThan(8)
 }
 expect(w.surface(x,z,6.2).kind).toBe(0)
})
test('every rebuilt Thames bridge carries walkers on the pavement rather than live lanes or rail tracks',()=>{
 const read=(p:string)=>JSON.parse(readFileSync('public/'+p,'utf8'))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 const floors=new Map<string,ReturnType<typeof unpack>['floor']>()
 w.pavement=(i,j)=>floors.get(i+'_'+j)
 for(const c of crossings){
  const s=c.length*.5,x=c.x+c.dx*s,z=c.z+c.dz*s
  for(const delta of [-50,50])for(const side of [-1,1]){
   const u=x+c.dx*delta-c.dz*side*(c.w-1.32),v=z+c.dz*delta+c.dx*side*(c.w-1.32)
   const id=Math.floor(u/250)+'_'+Math.floor(v/250)
   if(floors.has(id))continue
   w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
   floors.set(id,unpack(Uint8Array.from(readFileSync('public/tiles/'+id+'/near.glb')).buffer,'near').floor)
  }
  const crowd=pedestrianFlow(w)
  crowd.update(new Vector3(x,c.height(s),z),new Vector3(),0,0)
  const near=crowd.agents.filter(a=>Math.abs(c.along(a.x,a.z)-s)<72&&Math.abs(c.across(a.x,a.z))<=c.w)
  for(const side of [-1,1]){
   const along=near.filter(a=>c.across(a.x,a.z)*side>0)
   expect(along.length,c.id).toBeGreaterThan(3)
   for(const a of along){
    expect(Math.abs(c.across(a.x,a.z))).toBeGreaterThan(c.carriage||21.95)
    expect(a.y).toBeCloseTo(onCrossing(a.x,a.z)!.y,1)
   }
  }
 }
})

import {shipClearance} from '../src/world/moored'
import ships from '../src/world/moored.json'
test('the moored vessels have definite hulls and leave room for the river services',()=>{
 for(const h of ships){
  expect(shipClearance(h.x,h.z)).toBe(0)
  for(const side of [-1,1]){
   expect(shipClearance(h.x-side*h.dz*h.width,h.z+side*h.dx*h.width)).toBeGreaterThan(.65)
  }
 }
 const path=fairway()
 for(const dir of [-1,1])for(const shift of [-17,0,17])for(let d=5;d<path.length-5;d+=3){
  const p=path.sample(d,dir,shift)
  for(const offset of [-13,0,13]){
   const x=p.x+p.fx*offset,z=p.z+p.fz*offset
   if(shipClearance(x,z)<4.15)throw Error('Close pass at '+[x,z])
  }
 }
})
