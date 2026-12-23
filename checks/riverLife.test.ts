import * as T from 'three/webgpu'
import {readFileSync} from 'node:fs'
import {test,expect} from 'vitest'
import {TileWorld,towerCoords} from '../src/world/tiles'
import {jetty} from '../src/world/jetty'
import {unpack} from '../src/world/readTile'
import {fairway,passages,riverLife} from '../src/world/riverLife'
import type {Pavement} from '../src/world/pavement'

const read=(path:string)=>JSON.parse(readFileSync('public/'+path,'utf8'))
const map=()=>new TileWorld(read('tiles/index.json'),read('map/places.json'))

test('the entire channel fits the Thames, actual berths, bridge arches and caissons, including evasive manoeuvres',()=>{
 const w=map(),path=fairway(),docks=jetty(new T.Scene(),w)
 const floors=new Map<string,Pavement>()
 w.pavement=(i,j)=>floors.get(i+'_'+j)
 for(const [x,z] of w.places.piers){
  const at=new T.Vector3(x,0,z)
  for(const id of w.index.tiles){
   if(floors.has(id))continue
   const [i,j]=id.split('_').map(Number)
   if(Math.max(Math.abs(x-i*250-125),Math.abs(z-j*250-125))>225)continue
   w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
   const tile=Uint8Array.from(readFileSync('public/tiles/'+id+'/near.glb'))
   floors.set(id,unpack(tile.buffer,'near').floor!)
  }
  for(let i=0;i<90;i++)docks.update(at)
 }
 expect(docks.boats).toHaveLength(15)
 for(const id of w.index.tiles){
  const [i,j]=id.split('_').map(Number)
  if(!w.loaded.has(id)&&i>=-2&&j<=2&&i<=14&&j>=-5)w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 }
 let tower=Infinity,mill=Infinity,west=Infinity,jettyGap=Infinity,deck=Infinity
 for(const dir of [-1,1])for(const slip of [-17,0,17])for(let d=16;d<path.length-16;d+=9){
  const p=path.sample(d,dir,slip)
  for(const fore of [-14,0,14])for(const beam of [-4,4]){
   const x=p.x+p.fx*fore-p.fz*beam,z=p.z+p.fz*fore+p.fx*beam
   if(!w.wet(x,z))throw Error('Grounding at '+x+', '+z)
   const {u,s}=towerCoords(x,z)
   if(Math.abs(u)<22)tower=Math.min(tower,30-Math.abs(s))
   if(Math.abs(x-1554)<9)mill=Math.min(mill,Math.abs(z+967),Math.abs(z+1108))
   if(Math.abs(z+11.8-.019*(x+35))<13&&x>-160&&x<90){
    const mid=dir*250/7,offset=x+35+.019*(z+11.8)-mid
    const rise=10.59-.000114*(mid+5)**2-4.64
    west=Math.min(west,3.25+rise*Math.sqrt(Math.max(0,1-(offset/16.95)**2))-.42)
   }
   if(w.readyAt({x,z})){
    const surface=w.surface(x,z)
    if(surface.kind===1||surface.kind===3)deck=Math.min(deck,surface.y)
   }
   for(const {position:b} of docks.boats)jettyGap=Math.min(jettyGap,Math.hypot(x-b.x,z-b.z))
  }
 }
 expect(tower).toBeGreaterThan(5)
 expect(mill).toBeGreaterThan(17)
 expect(jettyGap).toBeGreaterThan(15)
 expect(west-w.index.water).toBeGreaterThan(6.5)
 expect(deck-w.index.water).toBeGreaterThan(8)
})

test('opposing services stay separated over a full circuit and passengers do not pile up at a blocked arch',()=>{
 const path=fairway(),run=passages(path),p=new T.Vector3(0,15,0),v=new T.Vector3()
 let nearest=Infinity
 for(let t=0;t<1250;t+=2){
  const fleet=run(p,v,0,t,1.2)
  for(let i=0;i<fleet.length;i++)for(let j=0;j<i;j++){
   const a=fleet[i].p,b=fleet[j].p
   nearest=Math.min(nearest,Math.hypot(a.x-b.x,a.z-b.z))
  }
 }
 expect(nearest).toBeGreaterThan(24)
 const hold=passages(path)
 p.set(.71,1.2,-11.15)
 let gap=Infinity
 for(let i=0;i<3500;i++){
  const fleet=hold(p,v,.1,i*.1,1.2).filter(b=>b.dir===1).sort((a,b)=>a.d-b.d)
  for(let j=1;j<fleet.length;j++)gap=Math.min(gap,fleet[j].d-fleet[j-1].d)
 }
 const queue=hold(p,v,.1,350,1.2).filter(b=>b.dir===1&&b.speed<.1)
 expect(queue.length).toBeGreaterThan(1)
 expect(gap).toBeGreaterThan(39)
 p.set(-155,9,0)
 for(let i=1;i<300;i++)hold(p,v,.1,350+i*.1,1.2)
 expect(queue.every(b=>b.speed>3)).toBe(true)
})

test('yield to a stopped launch, a head-on approach, an overtaking launch and a fast crossing',()=>{
 const path=fairway()
 for(const [forward,across] of [[0,0],[-25,0],[25,0],[0,25],[0,-25]]){
  const run=passages(path),player=new T.Vector3(),v=new T.Vector3()
  const cat=run(player,v,0,0,1.2)[0]
  const d=cat.d+162
  let nearest=Infinity
  for(let i=0;i<1650;i++){
   const t=i/60,a=path.sample(d+(t-20)*forward,1)
   player.set(a.x-(t-20)*across*a.fz,1.2,a.z+(t-20)*across*a.fx)
   v.set(a.fx*forward-across*a.fz,0,a.fz*forward+across*a.fx)
   run(player,v,1/60,t,1.2)
   const x=player.x-cat.p.x,z=player.z-cat.p.z
   const side=Math.abs(x*Math.cos(cat.yaw)-z*Math.sin(cat.yaw))
   const along=Math.abs(x*Math.sin(cat.yaw)+z*Math.cos(cat.yaw))
   nearest=Math.min(nearest,Math.hypot(Math.max(0,side-3.9),Math.max(0,along-13.55)))
  }
  expect(nearest,forward+' forward and '+across+' across').toBeGreaterThan(5)
 }
})

test('fleet streams after Play, is present in stills, animates and culls inland',async()=>{
 const scene=new T.Scene(),w=map(),life=riverLife(scene,w),v=new T.Vector3(),at=new T.Vector3(0,4,-130)
 life.update(at,v,0,0)
 expect(scene.children).toHaveLength(0)
 await Promise.all([life.ready(),life.ready()])
 expect(scene.children).toHaveLength(1)
 const get=(name:string)=>scene.getObjectByName(name) as T.InstancedMesh
 const models=['Skylark','Larkspur','Eastern Reach']
 for(const name of models){
  const near=get(name),far=get(name+' distant')
  expect(near).toBeInstanceOf(T.InstancedMesh)
  expect(near.geometry.index!.count/3).toBeLessThan(26000)
  expect(far.geometry.index!.count/3).toBeLessThan(1100)
  expect((get(name+' glass').material as T.Material).transparent).toBe(true)
  near.geometry.computeBoundingBox()
  const box=near.geometry.boundingBox!
  expect(Math.abs(box.min.x)).toBeLessThan(4)
  expect(box.max.x).toBeLessThan(4)
  expect(box.min.z).toBeGreaterThan(-14)
  expect(box.max.z).toBeLessThan(14)
  expect(box.max.y).toBeLessThan(6.26)
 }
 life.update(at,v,0,0)
 const cat=get(models[0]),wash=get('River wakes'),gulls=get('Herring gulls'),wings=get('Flight feathers')
 expect(cat.count).toBe(1)
 expect(wash.visible&&gulls.visible&&wings.visible).toBe(true)
 expect(gulls.count).toBeLessThan(10)
 const positions=wings.geometry.attributes.position
 const first=positions.array.slice(0,120)
 const trail=wash.geometry.attributes.position.getZ(5)
 const transform=new T.Matrix4()
 cat.getMatrixAt(0,transform)
 const start=transform.elements[14]
 life.update(at,v,.1,.1)
 expect(positions.array.slice(0,120)).not.toEqual(first)
 expect(wash.geometry.attributes.position.getZ(5)).not.toBe(trail)
 cat.getMatrixAt(0,transform)
 expect(transform.elements[14]).toBeLessThan(start-.6)
 at.set(-820,6,-253)
 for(const id of w.index.tiles){
  const [i,j]=id.split('_').map(Number)
  if(Math.abs(i*250+125-at.x)>445||Math.abs(j*250+125-at.z)>445)continue
  w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 }
 life.update(at,v,0,.1)
 expect(get('Wood pigeons').count).toBeGreaterThan(1)
 expect(wash.visible||gulls.visible).toBe(false)
 at.set(-2990,21,-432)
 life.update(at,v,0,.1)
 for(const name of models)expect(get(name).visible||get(name+' distant').visible).toBe(false)
})
