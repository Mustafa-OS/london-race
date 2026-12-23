import {expect,test,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {bake} from '../src/render/crowd.worker'
import {pedestrians,pedestrianFlow} from '../src/world/pedestrians'
import {deck,TileWorld,type Places} from '../src/world/tiles'
import {unpack} from '../src/world/readTile'
import {clearance} from '../src/world/clearance'
import {crowd,type CrowdMember} from '../src/render/crowd'
import {flow} from '../src/world/lanes'
import {bakeLanes} from '../src/world/laneGraph'

const places:Places=JSON.parse(readFileSync('public/map/places.json','utf8'))
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const bridgeZ=(x:number)=>-11.8+.019*(x+35)

test('two crowds can use one post-Play load, with a bounded number of draws per character style',async()=>{
 const load=vi.fn(async(path:string)=>new Response(readFileSync('public'+path)))
 vi.stubGlobal('fetch',load)
 try{
  const scene=new T.Scene()
  const street=crowd(scene),station=crowd(scene)
  expect(load).not.toHaveBeenCalled()
  await Promise.all([street.ready(),station.ready()])
  expect(load).toHaveBeenCalledTimes(10)
  const rows:CrowdMember[]=Array.from({length:84},(_,i)=>({
   x:i,y:0,z:0,phase:i/100,pace:i%4,style:i,yaw:.5,scale:.95
  }))
  street.update(rows,vec())
  station.update([],vec())
  let count=0,draws=0,triangles=0
  for(const child of street.root.children){
   if(!(child instanceof T.Mesh)||!(child.geometry instanceof T.InstancedBufferGeometry)||!child.visible)continue
   draws++
   count+=child.geometry.instanceCount
   triangles+=child.geometry.instanceCount*child.geometry.index!.count/3
  }
  expect(count).toBe(84)
  expect(draws).toBe(20)
  expect(triangles).toBeLessThan(250000)
  expect(station.root.children.every(c=>!c.visible)).toBe(true)
 }finally{vi.unstubAllGlobals()}
})

test('post-Play loading and independent walking cycles with animated normals and ground contact',async()=>{
 const world=new TileWorld({water:0,tiles:[]},places)
 const scene=new T.Scene()
 const crowd=pedestrians(scene,world)
 crowd.update(vec(-55,10,-12),vec(),0,22)
 expect(scene.children.flatMap(group=>group.children)).toHaveLength(0)
 const b=await bake(Uint8Array.from(readFileSync('public/materials/people/casual-f.glb')).buffer,'casual-f')
 expect(b.near.length).toBeGreaterThan(12000)
 expect(b.mid.length).toBeLessThan(6000)
 for(let j=0;j<b.frames;j++){
  let y=Infinity,h=-Infinity
  for(const i of b.near){
   const v=T.DataUtils.fromHalfFloat(b.poses[4*(j*2*b.stride+i)+1])
   y=Math.min(y,v)
   h=Math.max(h,v)
  }
  expect(y).toBeCloseTo(0,2)
  if(j===32||j===33){
   expect(h).toBeGreaterThan(1.34)
   expect(h).toBeLessThan(1.39)
  }else{
   expect(h).toBeGreaterThan(1.43)
   expect(h).toBeLessThan(1.95)
  }
 }
})

test('distant and close walkers share the two raised Westminster pavements, avoiding a fast approach',()=>{
 const w=new TileWorld({water:0,tiles:[]},places)
 const walk=pedestrianFlow(w)
 const p=vec(-131,10,bridgeZ(-131)+10.57),v=vec(21,0,21*.019)
 walk.update(p,v,0,10)
 expect(walk.agents.length).toBeGreaterThan(19)
 const first=walk.agents.map(a=>[a.x,a.z])
 walk.update(p,v,0,10)
 expect(walk.agents.map(a=>[a.x,a.z])).toEqual(first)
 let min=Infinity,dy=0,stepped=0
 let skipped=0,largest=0,dropped=0
 for(let i=0;i<310;i++){
  p.addScaledVector(v,1/45)
  p.y=deck(p.x)+.24
  const last=walk.agents.map(a=>({a,x:a.x,z:a.z}))
  walk.update(p,v,1/45,10+i/45)
  for(const {a,x,z} of last){
   const d=Math.hypot(a.x-x,a.z-z)
   if(d>.16)skipped++
   largest=Math.max(largest,d)
   if(Math.hypot(x-p.x,z-p.z)<30&&!walk.agents.includes(a))dropped++
  }
  for(const a of walk.agents){
   if(Math.abs(a.x-p.x)<2.8)min=Math.min(min,Math.abs(a.z-p.z))
   const lateral=Math.abs(a.z-bridgeZ(a.x))
   if(lateral<=9.47){
    stepped++
    expect(a.crossing).toBe(true)
    expect(lateral).toBeGreaterThan(7.47)
   }
   dy=Math.max(dy,Math.abs(a.y-deck(a.x)-(lateral>9.47?.24:0)))
  }
 }
 expect(min).toBeGreaterThan(1.4)
 expect(dy).toBeLessThan(.001)
 expect(skipped).toBe(0)
 expect(dropped).toBe(0)
 expect(largest).toBeLessThan(.1)
 expect(stepped).toBeGreaterThan(0)
 expect(walk.agents.length).toBeGreaterThan(20)
})

test('real street traffic lights release waiting walkers onto actual kerb and asphalt triangles',()=>{
 const w=new TileWorld({water:0,tiles:[]},places)
 w.loaded.set('7_-7',JSON.parse(readFileSync('public/tiles/7_-7/collision.bin','utf8')))
 const mesh=unpack(Uint8Array.from(readFileSync('public/tiles/7_-7/near.glb')).buffer,'near')
 w.pavement=(i,j)=>i===7&&j===-7?mesh.floor:undefined
 const stock:never[]=[]
 const {blocked}=clearance(w,()=>stock)
 const walk=pedestrianFlow(w,blocked)
 const p=vec(1900,16,-1610)
 let cross=false,blockedFrames=0,off=0
 for(let i=0;i<420;i++){
  walk.update(p,vec(),.1,i*.1)
  for(const a of walk.agents){
   if(blocked(a.x,a.y,a.z,.335,1.78))blockedFrames++
   const floor=w.contact(a.x,a.z)!
   if(Math.abs(a.y-floor.y)>.015)off++
   if(a.crossing&&floor.finish===11)cross=true
  }
 }
 expect(walk.agents.length).toBeGreaterThan(12)
 expect(blockedFrames).toBe(0)
 expect(off).toBe(0)
 expect(cross).toBe(true)
})

test('actors keep clear of queuing traffic and a stationary player at a real signal',()=>{
 const w=new TileWorld({water:0,tiles:[]},places)
 w.loaded.set('-4_-5',JSON.parse(readFileSync('public/tiles/-4_-5/collision.bin','utf8')))
 const mesh=unpack(Uint8Array.from(readFileSync('public/tiles/-4_-5/near.glb')).buffer,'near')
 w.pavement=(i,j)=>i===-4&&j===-5?mesh.floor:undefined
 const walk=pedestrianFlow(w)
 const graph=JSON.parse(readFileSync('public/map/roads.json','utf8'))
 const traffic=flow(bakeLanes(graph,places.signals!),w)
 const p=vec(-870,20,-1128)
 let first=0,second=0,third=0,red=0,green=0,min=Infinity,minPlayer=Infinity
 let skips=0
 const last=new Map<number,[number,number]>()
 for(let i=0;i<=1210;i++){
  const dt=.1,t=i*dt
  const cars=traffic.update(p,vec(),0,'car',dt,t,[],walk.agents)
  walk.update(p,vec(),dt,t,cars,'taxi',0)
  for(const a of walk.agents){
   const prev=last.get(a.id)
   last.set(a.id,[a.x,a.z])
   if(prev&&Math.hypot(prev[0]-a.x,prev[1]-a.z)>.6)skips++
   if(a.crossing){
    if(t<40)first++
    else if(t<80)second++
    else third++
    const at=(t+(a.route?.offset??0))%40
    if(at<17||at>=38)green++
    else red++
   }
   minPlayer=Math.min(minPlayer,Math.max(Math.abs(p.x-a.x)-1.1,Math.abs(p.z-a.z)-2.45))
   for(const c of cars){
    const dx=a.x-c.x,dz=a.z-c.z
    if(Math.abs(a.y-c.y)>2.35)continue
    const along=Math.abs(dx*Math.sin(c.angle)+dz*Math.cos(c.angle))
    const across=Math.abs(dx*Math.cos(c.angle)-dz*Math.sin(c.angle))
    min=Math.min(min,Math.max(along-c.length,across-c.half))
   }
  }
 }
 expect(first).toBeGreaterThan(0)
 expect(second).toBeGreaterThan(0)
 expect(third).toBeGreaterThan(0)
 expect(red).toBeGreaterThan(0)
 expect(green).toBe(0)
 expect(skips).toBe(0)
 expect(min).toBeGreaterThan(.4)
 expect(minPlayer).toBeGreaterThan(.4)
})

test('moving through two dense tiles keeps people on the street ahead and reuses clear short steps',()=>{
 const w=new TileWorld({water:0,tiles:[]},places)
 const tiles=[-4,-3].map(i=>{
  const path='public/tiles/'+i+'_-5'
  w.loaded.set(i+'_-5',JSON.parse(readFileSync(path+'/collision.bin','utf8')))
  return unpack(Uint8Array.from(readFileSync(path+'/near.glb')).buffer,'near')
 })
 w.pavement=(i,j)=>j===-5?tiles[i+4]?.floor:undefined
 const stock:never[]=[]
 const {blocked}=clearance(w,()=>stock)
 let calls=0
 const walk=pedestrianFlow(w,(...args)=>{calls++;return blocked(...args)})
 // Follow the actual centreline. A horizontal sweep here cuts through
 // the middle of a block where no pedestrian should ever be standing.
 const {nodes}=JSON.parse(readFileSync('public/map/roads.json','utf8'))
 const keys=[17917,17916,11209,11210,11211,11212,11213,11214,11215,11216,11217,
  11218,11642,11641,11640,11628,11634,11635,11636,11637,11638,11639,11542,11541,
  11540,11539,11538,11240,11241,11242,11243,11244,17902,17903]
 const path=new T.CurvePath<T.Vector3>()
 const centre=keys.map(k=>vec(nodes[k][0],0,nodes[k][1]))
 for(let i=1;i<centre.length;i++)path.add(new T.LineCurve3(centre[i-1],centre[i]))
 expect(path.getLength()).toBeGreaterThan(340)
 let least=Infinity,closest=Infinity,frames=0
 let blockedSteps=0
 for(let i=0;i<1190;i++){
  const last=new Set(walk.agents)
  const p=path.getPoint(i/1189),v=path.getTangent(i/1189).multiplyScalar(17.53)
  p.y=w.contact(p.x,p.z)!.y
  walk.update(p,v,1/60,i/60,[],'hatch',Math.atan2(-v.x,-v.z))
  frames+=walk.agents.length
  if(!i)continue
  let visible=0
  for(const a of walk.agents){
   const d=Math.hypot(a.x-p.x,a.z-p.z)
   if(!last.has(a))closest=Math.min(closest,d)
   if(d<39&&(a.x-p.x)*v.x+(a.z-p.z)*v.z>0)visible++
   if(blocked(a.x,a.y,a.z,.335,1.78))blockedSteps++
  }
  least=Math.min(least,visible)
 }
 expect(blockedSteps).toBe(0)
 expect(calls).toBeLessThan(frames)
 expect(least).toBeGreaterThan(0)
 expect(closest).toBeGreaterThan(25)
})
