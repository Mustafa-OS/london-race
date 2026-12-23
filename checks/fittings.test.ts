import {expect,test} from 'vitest'
import * as T from 'three/webgpu'
import {fittings,signalPhase} from '../src/world/fittings'
import type {TileWorld} from '../src/world/tiles'

type Prop=[string,number,number,number,number,number]
function street(){
 const loaded=new Map<string,{props:Prop[]}>()
 const scene=new T.Scene()
 const kit=fittings(scene,{loaded} as unknown as TileWorld)
 const active=()=>scene.children.filter(o=>o.visible) as T.InstancedMesh[]
 function add(...props:Prop[]){
  for(const p of props){
   const key=Math.floor(p[1]/250)+'_'+Math.floor(p[3]/250)
   if(!loaded.has(key))loaded.set(key,{props:[]})
   loaded.get(key)!.props.push(p)
  }
 }
 return {loaded,scene,kit,active,add}
}

test('signed approaches have an upright post and a readable face clear of eye height',()=>{
 const {active,kit,add}=street()
 for(const [i,kind] of ['oneway','noentry','twenty','thirty'].entries()){
  add([kind,i*3,0,0,0,0])
 }
 kit.update(new T.Vector3(),0)
 expect(active()).toHaveLength(4)
 for(const mesh of active()){
  const g=mesh.geometry
  g.computeBoundingBox()
  expect(g.boundingBox!.min.y).toBeLessThanOrEqual(0)
  expect(g.boundingBox!.max.y).toBeGreaterThan(2.75)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   if(Math.abs(p.getX(i))>.09)expect(p.getY(i)).toBeGreaterThan(2.12)
  }
 }
})

test('signal stages repeat on simulation time with a clearance gap for opposing roads',()=>{
 expect([0,13.99,14,16.99,17,37.99,38,39.99,40].map(t=>signalPhase(t))).toEqual(
  ['green','green','amber','amber','red','red','redAmber','redAmber','green'])
 for(let i=-80;i<=80;i++){
  const t=i/2
  expect(signalPhase(t,13)).toBe(signalPhase(t+53))
  if(signalPhase(t)!=='red')expect(signalPhase(t,20)).toBe('red')
 }
})

test('tile ownership, replacement while stationary, placement and buffer reuse',async()=>{
 const {loaded,active,kit,add}=street()
 const p=new T.Vector3()
 const bollard:Prop=['bollard',-1,21,2,Math.PI/2,0]
 add(bollard,['bollard',.5,5,1,0,0],['bin',270,6,1,0,0])
 loaded.get('0_0')!.props.push(bollard)
 expect(active()).toHaveLength(0)
 kit.update(p,0)
 await kit.ready()
 const [mesh]=active()
 expect(active()).toHaveLength(1)
 expect(mesh.count).toBe(2)
 const m=new T.Matrix4()
 const positions=[0,1].map(i=>{mesh.getMatrixAt(i,m);return m.elements.slice(12,15)})
 expect(positions).toContainEqual([-1,21,2])
 const v=mesh.instanceMatrix.version
 kit.update(p,7)
 expect(mesh.instanceMatrix.version).toBe(v)
 loaded.set('-1_0',{props:[]})
 kit.update(p,8)
 expect(mesh.count).toBe(1)
 kit.update(p.set(280,0,0),8)
 expect(active().some(o=>o.name.includes('bin'))).toBe(true)
 kit.update(p.set(0,0,0),9)
 expect(active()[0]).toBe(mesh)
})

test('lit disks follow paired heads without recreating signal hardware',()=>{
 const {active,kit,add}=street(),p=new T.Vector3()
 add(['signal',1,3,0,0,0],['signal',4,3,0,Math.PI,20])
 kit.update(p,0)
 const lamps=active().find(m=>m.material instanceof T.MeshBasicMaterial)!
 expect(lamps.count).toBe(2)
 const m=new T.Matrix4()
 lamps.getMatrixAt(0,m)
 const y=m.elements[13]
 kit.update(p,14)
 lamps.getMatrixAt(0,m)
 expect(m.elements[13]).toBeGreaterThan(y)
 kit.update(p,18)
 expect(lamps.count).toBe(3)
 kit.update(p,20)
 expect(lamps.count).toBe(2)
})

test('busy streets keep detail in bounded instanced draws with valid geometry',()=>{
 const {active,kit,add}=street()
 const kinds=['postbox','phonebox','stop','shelter','signal','bollard','bin','bench','dock','railing','planter','cafe','works','scaffold']
 const counts=[7,3,10,8,24,500,35,26,4,400,24,32,4,3]
 kinds.forEach((kind,k)=>{
  for(let i=0;i<counts[k];i++){
   const a=i*2.4+k*1.9,r=17+165*Math.sqrt(i/counts[k])
   add([kind,r*Math.cos(a),3,r*Math.sin(a),a,kind==='railing'?2.5:5])
  }
 })
 kit.update(new T.Vector3(),0)
 const meshes=active()
 let triangles=0
 for(const kind of kinds)expect(meshes.some(o=>o.name.includes(kind))).toBe(true)
 for(const {geometry:g,count} of meshes){
  triangles+=count*(g.index?.count??g.attributes.position.count)/3
  for(const attr of Object.values(g.attributes))expect(attr.array.every(Number.isFinite)).toBe(true)
  g.computeBoundingBox()
  expect(g.boundingBox!.min.y).toBeGreaterThan(-.25)
  expect(g.boundingBox!.max.y).toBeLessThan(15)
 }
 expect(meshes.length).toBeLessThan(45)
 expect(triangles).toBeLessThan(200000)
})
