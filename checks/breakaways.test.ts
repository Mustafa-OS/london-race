import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {deck,TileWorld,type Places} from '../src/world/tiles'
import {Breakaways,posts} from '../src/world/breakaways'
import {clearance} from '../src/world/clearance'
import {fittings} from '../src/world/fittings'
import {movablePosts} from '../src/render/bridgePosts'
import {lightMaps} from '../src/render/contact'
import {roadLevel} from '../src/move/suspension'
import {Car} from '../src/move/car'

const gas={throttle:1,steer:0,brake:0,handbrake:false}
function run(kind:string){
 const places={lamps:kind==='lamp'?[[33,40,'',4]]:[],trees:[],parks:[]} as unknown as Places
 const w=new TileWorld({tiles:[],water:0},places)
 const tile=()=>({walls:[],roads:[],heights:[],props:[[kind,33,4,40,0,0] as [string,number,number,number,number,number]]})
 w.loaded.set('0_0',tile())
 Object.assign(w,{surface:()=>({y:4,kind:1}),solid:()=>false,readyAt:()=>true})
 const c=new Car(w)
 c.position.set(33,4,44);c.speed=21;c.angle=0
 const {blocked}=clearance(w,()=>[])
 c.blocked=blocked
 const probe=()=>blocked(33,4.11,40,.45,1.23)
 const drive=()=>{for(let i=0;i<14;i++)c.step(gas)}
 return {c,w,drive,probe,tile}
}

test.each(['lamp','bin','bench','postbox','signal','stop','works','thirty','bollard','planter'])('%s breaks once and remains down across a tile swap',kind=>{
 const {c,w,drive,probe,tile}=run(kind)
 expect(probe()).toBe(true)
 expect(w.damage.size).toBe(0)
 drive()
 expect(c.position.z).toBeLessThan(40)
 expect(c.speed).toBeGreaterThan(20)
 expect(c.impact.id).toBe(1)
 expect(w.damage.size).toBe(1)
 expect(w.damage.get(kind,33,40)?.dz).toBeCloseTo(-1)
 expect(probe()).toBe(false)
 w.loaded.set('0_0',tile())
 expect(probe()).toBe(false)
 w.damage.reset()
 expect(probe()).toBe(true)
})
test('rejected moves and spectator queries leave furniture untouched',()=>{
 const {w,c}=run('bin')
 c.position.z=42.36
 w.loaded.get('0_0')!.props!.push(['railing',33,4,40.12,0,2])
 c.step(gas)
 expect(c.speed).toBeLessThan(0)
 expect(w.damage.size).toBe(0)
})
test('rivals can topple an object without hitting the player',()=>{
 const {c,w}=run('lamp')
 expect(c.strikeProps(33,4,41,0,18,1,2.25)).toBe(true)
 expect(c.strikeProps(33,4,41,0,18,1,2.25)).toBe(false)
 expect(w.damage.size).toBe(1)
 expect(c.impact.id).toBe(0)
})
test('guard rails stay solid',()=>{
 const {w,c,drive}=run('railing')
 drive()
 expect(c.position.z).toBeGreaterThan(42)
 expect(w.damage.size).toBe(0)
})
test('roadside shadows and light disappear, stay gone between bakes and restore on reset',()=>{
 const {w,drive}=run('lamp'),bake=lightMaps(w.places)
 const at=(removed?:string[])=>bake(33,40,[{key:'0_0',data:{walls:[]}}],removed)
 const before=at()
 // The same light map also covers the Westminster Bridge lamps.
 const background=lightMaps({...w.places,lamps:[]})(33,40,[])
 drive()
 const after=at(w.damage.keys())
 expect(Buffer.from(before.bytes).equals(Buffer.from(background.bytes))).toBe(false)
 expect(before.pixels.some(Boolean)).toBe(true)
 expect(Buffer.from(after.bytes).equals(Buffer.from(background.bytes))).toBe(true)
 expect(at().pixels.some(Boolean)).toBe(false)
 expect(Buffer.from(at([]).bytes).equals(Buffer.from(before.bytes))).toBe(true)
})
test('street furniture topples, freezes with simulation time and resets upright',()=>{
 const {w,c,drive}=run('bin'),scene=new T.Scene(),kit=fittings(scene,w)
 kit.update(c.position,0)
 const mesh=scene.getObjectByName('fittings/bin/near') as T.InstancedMesh
 const up=()=>{const m=new T.Matrix4();mesh.getMatrixAt(0,m);return m.elements[5]}
 expect(up()).toBe(1)
 drive()
 w.damage.time=.19
 kit.update(c.position,1)
 const tilt=up()
 expect(tilt).toBeLessThan(1)
 kit.update(c.position,3)
 expect(up()).toBe(tilt)
 w.damage.time=1.3
 kit.update(c.position,4)
 expect(up()).toBeCloseTo(0)
 w.damage.reset()
 kit.update(c.position,5)
 expect(up()).toBe(1)
})
test('wheels ride up the Westminster kerb past the knocked down pins',()=>{
 const w=new TileWorld({tiles:[],water:0},{parks:[]} as unknown as Places)
 w.loaded.set('-1_-1',{walls:[],roads:[],heights:[]})
 const car=new Car(w)
 car.angle=-Math.PI/2
 const y=(lateral:number)=>w.heightAt(-35,-11.8+lateral)-deck(-35)
 for(const side of [-1,1]){
  expect(y(side*6.59)).toBe(0)
  expect(y(side*9.42)).toBeCloseTo(.12)
  expect(y(side*11.4)).toBeCloseTo(.24)
  car.position.set(-35,deck(-35)+.24,-11.8+side*11.4)
  for(const offset of [-.88,.88])expect(roadLevel(car,offset,0)).toBeCloseTo(car.position.y)
 }
})
test('bridge ironwork retains all triangles and separates pins, lamps and glass',async()=>{
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(Uint8Array.from(readFileSync('public/art/iron.glb')).buffer,'')
 function count(){
  let n=0
  scene.traverse(m=>{if(m instanceof T.Mesh)n+=m.geometry.index!.count*(m instanceof T.InstancedMesh?m.count:1)})
  return n
 }
 const before=count(),update=movablePosts(scene),damage=new Breakaways()
 update(damage)
 const mesh=(name:string)=>scene.getObjectByName(name) as T.InstancedMesh
 expect(mesh('bridgePin/iron').count).toBe(126)
 expect(mesh('bridgeLamp/iron').count).toBe(28)
 expect(mesh('bridgeLamp/bulbs').count).toBe(28)
 expect(count()).toBe(before)
 damage.strike(posts.find(p=>p.kind==='bridgeLamp')!,1,0,18)
 damage.time=1.2
 update(damage)
 expect(mesh('bridgeLamp/bulbs').count).toBe(27)
 const m=new T.Matrix4()
 mesh('bridgeLamp/iron').getMatrixAt(0,m)
 expect(m.elements[4]).toBeCloseTo(1)
 expect(m.elements[13]-deck(m.elements[12])).toBeCloseTo(.43)
 damage.reset()
 update(damage)
 expect(count()).toBe(before)
})
