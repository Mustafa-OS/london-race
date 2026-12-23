// Check every club vehicle against real neighbouring fixtures and walking surfaces.
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
try{
 const [{TileWorld},{unpack},{clearance},{stock},{outdoors,nearbyRide,stepOut,safeFeet}]=await Promise.all(
  ['world/tiles','world/readTile','world/clearance','world/parking','move/onFoot'].map(path=>server.ssrLoadModule('/src/'+path+'.ts')))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 const floors=new Map()
 w.pavement=(i,j)=>{
  const key=i+'_'+j
  if(w.loaded.has(key)&&!floors.has(key)){
   const bytes=Uint8Array.from(readFileSync('public/tiles/'+key+'/near.glb')).buffer
   floors.set(key,unpack(bytes,'near').floor)
  }
  return floors.get(key)
 }
 for(const id of w.index.tiles)w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const rides=stock(w,new Vector3(),18000)
 const {blocked}=clearance(w,()=>rides)
 const space=outdoors(w,blocked,{floor:()=>undefined,blocked:()=>false})
 const counts={},samples={}
 function log(key,id){
  counts[key]=(counts[key]??0)+1
  if(!samples[key])samples[key]=[]
  if(samples[key].length<4)samples[key].push(id)
 }
 for(const row of rides){
  const {id,position:p,mode}=row
  const kind=mode==='bike'?'bike':'car'
  log(kind,id)
  const peers=rides.filter(b=>Math.abs(b.position.x-p.x)<6&&Math.abs(b.position.z-p.z)<6)
  const feet=stepOut(space,row)
  if(!feet)log('no exit '+kind,id)
  else if(nearbyRide(feet,peers,id,blocked)?.id!==id)log('cannot return '+kind,id)
  let usable=false
  for(let j=0;j<20&&!usable;j++){
   const angle=row.angle+j*Math.PI/10
   for(const r of [1.35,1.69,2.04,2.5,2.94,3.35]){
    const f=safeFeet(space,p.x+Math.cos(angle)*r,p.z-Math.sin(angle)*r,p.y)
    if(f&&nearbyRide(f,peers,undefined,blocked)?.id===id){usable=true;break}
   }
  }
  if(!usable)log('unreachable '+kind,id)
 }
 console.log(counts,samples)
 assert.ok(counts.car>=800&&counts.bike>1000)
 assert.deepEqual(Object.keys(counts).sort(),['bike','car'],'Inaccessible or unreturnable club rides')
}finally{await server.close()}
