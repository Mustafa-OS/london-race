import * as T from 'three/webgpu'
import {tubeHall} from './tubeHall'
import {tubePlatform,tubeTunnel} from './tubePlatform'
import {tubeStock} from './tubeStock'
import {commuters} from './commuters'
import {exchange} from '../game/passengerFlow'
import {crowd,type CrowdMember} from './crowd'
import {hallPreview} from './passage'
import {railLight} from './railLight'
import type {Journey,Line} from '../game/journey'

function buildStation(name:string,line:Line,end:string){
 const root=new T.Group()
 const hall=tubeHall(name,line,end),platform=tubePlatform(name,line,end)
 root.add(hall.root,platform.root)
 return {root,hall,platform}
}
// Only station geometry is local to one journey. The city and both public
// transport scenes use the same rig, motion textures and materials for people.
function release(station:T.Group){
 const materials=new Set<T.Material>(),textures=new Set<T.Texture>(),geometry=new Set<T.BufferGeometry>()
 station.removeFromParent()
 station.traverse(o=>{
  if(o instanceof T.InstancedMesh)o.dispose()
  if(!(o instanceof T.Mesh))return
  geometry.add(o.geometry)
  for(const mat of Array.isArray(o.material)?o.material:[o.material])materials.add(mat)
 })
 for(const g of geometry)g.dispose()
 for(const m of materials){
  for(const item of Object.values(m))if(item instanceof T.Texture)textures.add(item)
  m.dispose()
 }
 for(const tex of textures)tex.dispose()
}
function rollingStock(line:Line,end:string){
 const train=tubeStock(line,end),tunnel=tubeTunnel(line)
 const local=new T.Vector3()
 return {train,tunnel,run(eye:T.Vector3,t:number,label:string,open:number,distance:number,offset:number,dark:boolean){
  train.root.visible=Math.abs(offset-eye.z)<124
  train.root.position.z=offset
  if(train.root.visible){
   local.copy(eye).z-=offset
   train.update(open,t,label,local)
  }
  tunnel.root.visible=dark
  if(dark)tunnel.update(distance,t)
 }}
}
export function underground(){
 const {scene,camera,render}=railLight()
 const hallCrowd=new T.Group(),people=commuters(hallCrowd)
 scene.add(hallCrowd)
 const flow=crowd(scene,20),changing:CrowdMember[]=[]
 function updateFlow(j:Journey){
  exchange(j,changing)
  flow.update(changing,camera.position)
 }
 const trains=new Map<string,ReturnType<typeof rollingStock>>()
 const stops=new Map<string,ReturnType<typeof buildStation>>()
 let stock:ReturnType<typeof rollingStock>,direction=''
 const eye=new T.Vector3()
 async function prepare(j:Journey,r:T.WebGPURenderer,progress:(name:string)=>void){
  if(direction!==j.end){
   if(stock)scene.remove(stock.train.root,stock.tunnel.root)
   for(const s of stops.values())release(s.root)
   stops.clear()
   direction=j.end
   if(!trains.has(j.end))trains.set(j.end,rollingStock(j.line,j.end))
   stock=trains.get(j.end)!
   scene.add(stock.train.root,stock.tunnel.root)
  }
  await Promise.all([people.ready(),flow.ready(),stock.train.ready()])
  updateFlow(j)
  for(const name of [j.station,...j.trip.stops]){
   if(stops.has(name))continue
   progress(name)
   await new Promise(requestAnimationFrame)
   const s=buildStation(name,j.line,j.end)
   s.root.visible=false;scene.add(s.root)
   stops.set(name,s)
   // The first real draw also builds GPU buffers and pipelines. Do it
   // behind the line selector before control returns to the player.
   s.root.visible=true
   hallCrowd.visible=true;hallCrowd.position.z=0
   for(const [x,y,z,a,b,c] of [[4,1.64,3,0,1.5,-6],[4,1.64,2,29,9,2],[32,10.6,2,24,10,2]]){
    camera.position.set(x,y,z);camera.lookAt(a,b,c)
    people.update(0,camera.position,name.length)
    stock.run(camera.position,0,name,0,0,0,false)
    render(r)
    await new Promise(requestAnimationFrame)
   }
   s.root.visible=false
  }
  hallCrowd.visible=false
  camera.position.set(0,1.64,2);camera.lookAt(0,1.3,-8)
  stock.run(camera.position,0,j.station,0,0,0,true)
  render(r)
  await new Promise(requestAnimationFrame)
  draw(j,r)
  hallPreview(r.domElement)
  await new Promise(requestAnimationFrame)
 }
 function draw(j:Journey,r:T.WebGPURenderer){
  const {time:t,stride,seat}=j,offset=j.stationOffset,station=j.displayStation
  const ride=j.moving?Math.min(1,j.speed/12):0
  const step=Math.min(1,j.pace*.65)*(1-seat)
  const seated=seat*seat*(3-2*seat)
  const lateral=.021*Math.sin(stride*3.53)*step+.017*ride*Math.sin(t*3.41)
  const bob=.021*Math.sin(stride*7.06)*step+.006*ride*Math.cos(t*12.1)
  camera.position.set(j.x+j.seatSide*.94*seated+lateral*Math.cos(j.yaw),j.height+bob,j.z-lateral*Math.sin(j.yaw))
  camera.rotation.set(j.pitch,j.yaw,.004*ride*Math.sin(t*3.41),'YXZ')
  const dark=j.moving&&Math.abs(offset-j.z)>63
  for(const [name,s] of stops)s.root.visible=!dark&&name===station
  hallCrowd.visible=!dark
  if(!dark){
   const s=stops.get(station)!
   s.root.position.z=hallCrowd.position.z=offset
   eye.copy(camera.position).z-=offset
   s.hall.root.visible=!j.aboard||Math.abs(eye.z-2)<17
   s.platform.root.visible=j.x<26.5
   if(s.hall.root.visible)s.hall.update(t,eye,j.direction)
   if(s.platform.root.visible)s.platform.update(j.door,t,j.eta,j.trainOffset-offset)
   people.update(t,eye,station.length)
  }
  updateFlow(j)
  stock.run(camera.position,t,j.moving?'Next  ·  '+j.destination:j.station,j.door,j.metres,j.trainOffset,dark)
  render(r)
 }
 return {prepare,draw}
}

// Locked review cameras use the same geometry, passengers, running tunnel,
// lighting and post-processing as the playable line.
export function carriage(line:Line='Jubilee'){
 const {scene,camera,render}=railLight()
 const stock=rollingStock(line,line==='Jubilee'?'London Bridge':'Hyde Park Corner')
 scene.add(stock.train.root,stock.tunnel.root)
 const draw=(r:T.WebGPURenderer,t:number,label:string,moving:boolean,pose:number[])=>{
  camera.position.fromArray(pose);camera.lookAt(pose[3],pose[4],pose[5]);camera.fov=pose[6]
  stock.run(camera.position,t,label,0,t*18,0,moving)
  render(r)
 }
 return Object.assign(draw,{ready:stock.train.ready})
}
