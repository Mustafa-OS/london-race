// Run the moving population against the loaded collision tiles. Counts
// include stopped queues, not just contacts in the first frame.
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
const routes=[[45,-7],[-254,-22],[201,-7],[-560,-864],[-1034,-1141],[1221,-1311],[2634,-810],[3090,-721],[-2264,-652]]
const limit=+(process.argv[2]||100)
const sites=process.argv.slice(3).filter(v=>/^\d+$/.test(v)).map(Number)
function conflict(a,b){
 if(Math.abs(a.x-b.x)>12||Math.abs(a.z-b.z)>12||Math.abs(a.y-b.y)>2.6)return false
 const du=Math.abs(a.dx*b.dx+a.dz*b.dz),dv=Math.abs(a.dx*b.dz-a.dz*b.dx)
 for(const [q,o] of [[a,b],[b,a]]){
  const x=q.x-o.x,z=q.z-o.z
  if(Math.abs(x*q.dx+z*q.dz)>=q.length+o.length*du+o.half*dv-.18)return false
  if(Math.abs(x*q.dz-z*q.dx)>=q.half+o.half*du+o.length*dv-.15)return false
 }
 return true
}
try{
 const [{TileWorld},{stock},{bakeLanes,lane},{flow}]=await Promise.all(
  ['src/world/tiles','src/world/parking','src/world/laneGraph','src/world/lanes'].map(path=>server.ssrLoadModule('/'+path+'.ts')))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 for(const id of w.index.tiles)w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const net=bakeLanes(read('map/roads.json'),w.places.signals),labels=read('map/roads.json').names
 const p=net.points
 const aInfo=a=>[a.id,a.mode,Math.round(a.x),Math.round(a.z),Math.round(a.speed),labels[p[a.at+lane.street]]].join(' ')
 const result=[]
 for(const [j,[x,z]] of routes.entries()){
  if(sites.length&&!sites.includes(j))continue
  const pos=new Vector3(x,w.heightAt(x,z),z),v=new Vector3(),rides=stock(w,pos,260)
  const f=flow(net,w)
  const contacts=new Map(),reached=new Set(),trapped=new Set(),stuck=new Set()
  let closest=Infinity,busiest=0,moving=0,current=0,total=0,peak=0,maximum=0
  for(let i=0;i<limit*20;i++){
   const cars=f.update(pos,v,1.55,'car',.05,i/20,rides)
   if(i%5)continue
   let count=0
   for(let k=0;k<cars.length;k++){
    const a=cars[k],d=Math.hypot(a.x-x,a.z-z)
    if(d>105)continue
    reached.add(a.id)
    if(a.wait>36)stuck.add(a.id)
    if(a.wait>65)trapped.add(a.id)
    if(a.speed>.4)moving++
    count++
    if(a.speed>p[a.at+lane.cap]+1)peak++
    for(let n=0;n<k;n++){
     const b=cars[n]
     if(!conflict(a,b))continue
     contacts.set(a.id+':'+b.id,[i/20,aInfo(a),aInfo(b)])
    }
   }
   maximum=Math.max(maximum,cars.length)
   closest=Math.min(closest,count);busiest=Math.max(busiest,count);current=count;total+=count
  }
  if(process.argv.includes('links')){
   for(const a of f.cars){
    if(a.wait<10||!a.held||a.held.wait>12&&a.held.held?.id!==a.id)continue
    const b=a.held
    console.log(aInfo(a),Math.round(57*a.angle),Math.round(a.wait),'behind',b.id!==undefined?aInfo(b):[b.x,b.z,b.length].join(' '),
    Math.round(Math.atan2(-b.dx,-b.dz)*57),Math.round(100*((b.x-a.x)*a.dz-(b.z-a.z)*a.dx))/100)
   }
  }
  if(process.argv.includes('details'))console.log(j,[...contacts.values()].slice(0,6),f.cars.filter(a=>stuck.has(a.id)).slice(0,5).map(aInfo))
  result.push({j,maximum,closest,busiest,current,seen:reached.size,moving:(100*moving/total).toFixed(0)+'%',stuck:stuck.size,trapped:trapped.size,contacts:contacts.size,peak})
  assert.ok(f.cars.every(c=>Number.isFinite(c.x+c.z+c.angle+c.speed+c.y+c.pitch)))
  assert.ok(maximum<=64)
 }
 console.table(result)
}finally{await server.close()}
