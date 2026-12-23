import {readFileSync} from 'node:fs'
import {expect,test} from 'vitest'
import * as T from 'three/webgpu'
import {jetty} from '../src/world/jetty'
import {clearance} from '../src/world/clearance'
import {Foot,nearbyRide,outdoors,safeFeet} from '../src/move/onFoot'
import {TileWorld,type Places} from '../src/world/tiles'
import {unpack} from '../src/world/readTile'
import type {Pavement} from '../src/world/pavement'

const read=(path:string)=>JSON.parse(readFileSync('public/'+path,'utf8'))

test('each distinct Thames site has one boat, a clear launch and a continuous walk to dry land',()=>{
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 const piers:Places['piers']=[]
 for(const site of w.places.piers){
  if(!piers.some(([x,z])=>Math.hypot(x-site[0],z-site[1])<=40))piers.push(site)
 }
 expect(piers).toHaveLength(15)
 const floors=new Map<string,Pavement>()
 w.pavement=(i,j)=>floors.get(i+'_'+j)
 const scene=new T.Scene(),docks=jetty(scene,w)
 const space=outdoors(w,clearance(w,()=>docks.boats).blocked,docks)
 for(const [x,z,name] of piers){
  const p=new T.Vector3(x,0,z)
  for(const id of w.index.tiles){
   if(floors.has(id))continue
   const [i,j]=id.split('_').map(Number)
   if(Math.max(Math.abs(x-i*250-125),Math.abs(z-j*250-125))>225)continue
   w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
   const bytes=Uint8Array.from(readFileSync('public/tiles/'+id+'/near.glb')).buffer
   floors.set(id,unpack(bytes,'near').floor!)
  }
  for(let tick=0;tick<90;tick++)docks.update(p)
  const boat=docks.boats.find(v=>v.id==='boat@'+x+'/'+z)
  expect(boat,name+' at '+x).toBeDefined()
  const {position:b,angle}=boat!
  expect(boat!.mode).toBe('boat')
  expect(b.y).toBe(w.index.water)
  expect(b.distanceTo(p)).toBeLessThan(55)
  for(let i=-3;i<=12;i++){
   const a=b.x-i*Math.sin(angle),c=b.z-i*Math.cos(angle)
   expect(w.wet(a,c),name).toBe(true)
   expect(w.solid(a,c,1.2),name).toBe(false)
   expect(docks.floor(a,c)).toBeUndefined()
  }
  const q=docks.landing(b)!
  expect(q,name).toBeDefined()
  expect(q.distanceTo(b)).toBeLessThan(3)
  expect(docks.floor(q.x,q.z)).toBeCloseTo(q.y)
  expect(docks.blocked(q.x,q.y,q.z,.36)).toBe(false)
  const inland=q.clone().sub(b).setY(0).normalize()
  expect(docks.landing(b.clone().addScaledVector(inland,-5))).toBeUndefined()
  let y=q.y,ashore=false
  for(let t=0;t<90;t+=.2){
   const {x:a,z:c}=q.clone().addScaledVector(inland,t)
   const level=docks.floor(a,c)
   if(level===undefined){
    expect(w.wet(a,c),name).toBe(false)
    expect(Math.abs(w.contact(a,c)!.y-y),name).toBeLessThan(.18)
    ashore=true
    break
   }
   expect(Math.abs(level-y),name).toBeLessThan(.08)
   expect(w.solid(a,c,.4),name).toBe(false)
   expect(docks.blocked(a,level,c,.4),name).toBe(false)
   if(t>5)expect(docks.blocked(a+inland.z*1.2,level,c-inland.x*1.2,.4),name).toBe(true)
   y=level
  }
  expect(ashore,name).toBe(true)
  // Repeat the route with real foot physics, the parked fleet, street
  // furniture and bespoke landmark collisions. Make sure E works on return.
  expect(safeFeet(space,q.x,q.z,q.y),name).toBeDefined()
  const feet=q.clone(),walker=new Foot(feet,space)
  const yaw=Math.atan2(-inland.x,-inland.z)
  walker.start(q,yaw)
  const run={forward:1,side:0,run:true,jump:false}
  for(let i=0;i<1000&&docks.floor(feet.x,feet.z)!==undefined;i++)walker.step(run,yaw)
  for(let i=0;i<10;i++)walker.step(run,yaw)
  expect(docks.floor(feet.x,feet.z),name).toBeUndefined()
  expect(w.wet(feet.x,feet.z),name).toBe(false)
  for(let i=0;i<1000&&feet.distanceTo(q)>.06;i++)walker.step(run,yaw+Math.PI)
  expect(feet.distanceTo(q),name).toBeLessThan(.061)
  expect(nearbyRide(feet,docks.boats,undefined,space.blocked),name).toBe(boat)
 }
 expect(docks.boats).toHaveLength(piers.length)
 const first=docks.boats[0]
 docks.update(new T.Vector3(-3000,0,0))
 docks.update(first.position)
 expect(docks.boats[0]).toBe(first)
 scene.updateMatrixWorld()
 const q=docks.landing(first.position)!
 const hits=new T.Raycaster(q.clone().setY(q.y+.5),new T.Vector3(0,-1,0)).intersectObjects(scene.children,true)
 expect(hits[0].point.y).toBeCloseTo(q.y,2)
})

test('waits for the bank, then finds a clear entrance beside railings and buildings',()=>{
 const w=new TileWorld({water:1.2,tiles:['0_0']},{
  bounds:[[0,0],[250,0],[250,250],[0,250]],
  river:[[[0,100],[250,100],[250,220],[0,220]]],
  piers:[[100,125,'Test'],[103,130,'Test']],trees:[],lamps:[]
 } as unknown as Places)
 const scene=new T.Scene(),docks=jetty(scene,w),p=new T.Vector3(100,0,125)
 docks.update(p)
 expect(docks.boats).toHaveLength(0)
 w.loaded.set('0_0',{roads:[],heights:Array(676).fill(4),
  walls:[[[95,96],[99,96],[99,100],[95,100]]],props:[['railing',101,4,98.9,0,2.5]]})
 w.contact=(_,z)=>z<100?{y:4,slopeX:0,slopeZ:0,finish:13}:undefined
 for(let tick=0;tick<40;tick++)docks.update(p)
 expect(docks.boats).toHaveLength(1)
 const {position:b}=docks.boats[0]
 expect(b.x<93.6||b.x>103.65).toBe(true)
 expect(docks.blocked(b.x,4,99,.4)).toBe(false)
 expect(docks.landing(b.clone().setY(12))).toBeUndefined()
})
