import {readFileSync} from 'node:fs'
import {afterEach,expect,test,vi} from 'vitest'
import * as T from 'three/webgpu'
import {Roads} from '../src/game/places'
import {rounds,coursePath,survey} from '../src/game/rounds'
import {entrances,signedEntrances,stationNames,streetSigns} from '../src/world/stations'
import {undergroundSigns} from '../src/render/undergroundSigns'
import type {TileWorld} from '../src/world/tiles'

const read=(path:string)=>JSON.parse(readFileSync('public/map/'+path+'.json','utf8'))
afterEach(()=>vi.unstubAllGlobals())

test('all street signs lead to mapped entrances and every station is represented on the road and map',()=>{
 const places=read('places')
 const rail=read('rail').lines as {stops:string[],color:string}[]
 const names=places.stations.map(([, ,name]:[number,number,string])=>name)
 expect(new Set(signedEntrances.map(s=>s.name))).toEqual(new Set(names))
 expect(new Set(streetSigns.filter(s=>!s.metres).map(s=>s.name))).toEqual(new Set(names))
 expect(stationNames.length).toBeLessThanOrEqual(32)
 for(const {name,colours} of stationNames){
  expect(colours).toEqual(rail.filter(l=>l.stops.includes(name)).map(l=>l.color))
  expect(colours.length).toBeGreaterThan(0)
 }
 const mouths=new Set(places.entrances.map(([x,z]:number[])=>x+','+z))
 for(const {x,z,target,metres} of streetSigns){
  expect(mouths.has(target.join(','))).toBe(true)
  expect(metres%10).toBe(0)
  expect(metres).toBeLessThanOrEqual(250)
  expect(Math.hypot(x-target[0],z-target[1])).toBeLessThan(metres+14)
  expect(entrances.every(e=>Math.hypot(x-e.exit[0],z-e.exit[1])>=3.8)).toBe(true)
  const arcade=entrances.find(e=>e.type==='arcade'&&Math.hypot(e.pt[0]-target[0],e.pt[1]-target[1])<2)
  if(arcade&&!metres){
   const {angle,pt}=arcade
   expect((x-pt[0])*Math.sin(angle)+(z-pt[1])*Math.cos(angle)).toBeGreaterThanOrEqual(2.8)
  }
 }
 expect(streetSigns.every((p,i)=>streetSigns.slice(i+1).every(q=>
  Math.hypot(p.x-q.x,p.z-q.z)>=(p.metres||q.metres?74:20)
 ))).toBe(true)
})

test('each race runs near visible station signs without any posts in the driving corridor',()=>{
 const roads=new Roads(read('roads'))
 for(const r of rounds){
  const path=survey(coursePath(roads,r)).points
  let nearest=Infinity
  for(const {x,z} of streetSigns){
   for(const p of path){
    if(Math.abs(x-p[0])>25||Math.abs(z-p[1])>25)continue
    nearest=Math.min(nearest,Math.hypot(x-p[0],z-p[1]))
   }
  }
  expect(nearest,r.name).toBeGreaterThan(4)
  expect(nearest,r.name).toBeLessThan(25)
 }
})

test('a single enamel atlas serves both sides, streamed only with the supporting pavement',()=>{
 const labels:string[]=[]
 const context=new Proxy({fillText:(s:string)=>labels.push(s)},{
  get:(o,k)=>k==='fillText'?o.fillText:()=>{},
 })
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
 const scene=new T.Scene()
 const show=undergroundSigns(scene,new T.MeshStandardMaterial({vertexColors:true}))
 const site=streetSigns.find(s=>s.metres>0)!
 const camera=new T.Vector3(site.x,0,site.z)
 const w={expanded:false,contact:(x:number,z:number)=>x===site.x&&z===site.z?{y:4}:undefined} as TileWorld
 show(camera,w)
 expect(scene.children.length).toBe(0)
 w.expanded=true
 show(camera,w)
 expect(scene.children.length).toBe(2)
 const posts=scene.getObjectByName('Underground posts') as T.InstancedMesh
 const text=scene.getObjectByName('Underground lettering') as T.Mesh
 expect(posts.count).toBe(1)
 expect(labels).toContain('UNDERGROUND')
 expect(labels).toContain('TUBE')
 expect(labels).toContain(site.metres+' m')
 for(const {name} of stationNames)expect(labels).toContain(name)
 const {geometry}=text
 expect(geometry.drawRange.count).toBe(36)
 const p=geometry.getAttribute('position'),uv=geometry.getAttribute('uv')
 const direction=new T.Vector3(Math.sin(site.angle),0,Math.cos(site.angle))
 for(const i of [0,12]){
  const a=new T.Vector3().fromBufferAttribute(p,i)
  const b=new T.Vector3().fromBufferAttribute(p,i+1)
  const c=new T.Vector3().fromBufferAttribute(p,i+2)
  expect(b.sub(a).cross(c.sub(a)).normalize().dot(direction)).toBeCloseTo(i===0?-1:1)
 }
 expect(uv.getX(4)).toBeGreaterThan(uv.getX(16)) // ahead and return have different arrow artwork
 const revision=posts.instanceMatrix.version
 show(camera,w)
 expect(posts.instanceMatrix.version).toBe(revision)
 w.contact=()=>undefined
 show(camera,w)
 expect(posts.visible||text.visible).toBe(false)
})
