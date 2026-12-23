import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
try{
 const [{TileWorld},{clearance},{stock},{Car},{tunings}]=await Promise.all(
  ['world/tiles','world/clearance','world/parking','move/car','move/options'].map(path=>server.ssrLoadModule('/src/'+path+'.ts')))
 const {undock}=await server.ssrLoadModule('/src/move/undock.ts')
 const {outdoors}=await server.ssrLoadModule('/src/move/onFoot.ts')
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 for(const id of w.index.tiles)w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const {unpack}=await server.ssrLoadModule('/src/world/readTile.ts')
 const floors=new Map()
 w.pavement=(i,j)=>{
  const key=i+'_'+j
  if(w.loaded.has(key)&&!floors.has(key)){
   const bytes=Uint8Array.from(readFileSync('public/tiles/'+key+'/near.glb')).buffer
   floors.set(key,unpack(bytes,'near').floor)
  }
  return floors.get(key)
 }
 const rides=stock(w,new Vector3(),18000)
 const {blocked}=clearance(w,()=>rides)
 const space=outdoors(w,blocked,{floor:()=>undefined,blocked:()=>false})
 const counts={},stuck=[];let rotated=0,carried=0
 for(const row of rides){
  const {mode,id}=row
  const bike=mode==='bike'
  const {position,angle}=bike?undock(row,w,space):row
  if(bike&&angle!==row.angle+Math.PI)rotated++
  if(bike&&position.distanceTo(row.position)>.03)carried++
  const c=new Car(w)
  c.blocked=(x,y,z,r,h)=>blocked(x,y,z,r,h,id)
  c.tune=tunings[mode];c.kind=bike?'bike':'car'
  let moved=0
  outer:for(const sign of [1,-1])for(const steer of [0,.46,-.46,.92,-.92]){
   c.clearMotion();c.position.copy(position);c.angle=angle
   for(let i=0;i<52;i++){
    c.step({steer,throttle:+(sign===1),brake:+(sign===-1),handbrake:false})
    const d=c.position.distanceTo(position)
    if(!c.falls)moved=Math.max(moved,d)
    if(moved>(bike?.91:1.31))break outer
    if(c.speed*sign<=0)break
   }
  }
  if(moved<=(bike?.91:1.31)){stuck.push([id,moved]);counts[mode]=(counts[mode]??0)+1}
 }
 console.log({rotated,carried,counts,stuck:stuck.slice(0,12)})
 assert.ok(rides.length>=3600)
 assert.deepEqual(stuck,[])
}finally{await server.close()}
