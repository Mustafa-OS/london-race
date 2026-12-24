import {trackDeck,halfDeck} from './millenniumRace'
import {Breakaways} from './breakaways'
import * as T from 'three/webgpu'
import {onCrossing} from './crossings'
import {grade,regrade,northRail} from './grade'
import {approach} from './ramps'
import {underfoot,type Pavement} from './pavement'
import {atRoads,wallBounds} from './proximity'
import {readTile,tileBytes,decode,type Packet} from './readTile'
import {key} from './origin'
export type Point=[number,number]
export type Spot=[number,number,string]
export type Places={bounds:Point[],landmarks:Record<string,Point>,stations:Spot[],entrances:Spot[],docks:Spot[],piers:Spot[],trees:[number,number,number][],lamps:[number,number,string,number?][],streetNames?:string[],signals?:number[][],shops?:Spot[],river:Point[][],parks:Point[][],lakes:Point[][]}
type Index={tiles:string[],water:number}
type Data={walls:Point[][],roads:number[][],heights:number[],props?:[string,number,number,number,number,number,number?][]}
type Pos={x:number,z:number}
import {inside,terrace} from './terraces'
export {inside}
// A horizontal ray can intersect only a small fraction of London's long
// shoreline. Retain the original segment order and floating-point arithmetic
// (including the half-open endpoint rule) for exact agreement at a quay.
export function shoreline(river:Point[][]){
 const masks=river.map(poly=>{
  const bins=new Map<number,number[]>()
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const [x,z]=poly[i],[u,v]=poly[j]
   for(let k=Math.floor(Math.min(z,v)/16);k<=Math.floor(Math.max(z,v)/16);k++){
    let row=bins.get(k)
    if(!row)bins.set(k,row=[])
    row.push(x,z,u,v)
   }
  }
  return bins
 })
 return (x:number,z:number)=>{
  const k=Math.floor(z/16)
  for(const mask of masks){
   const row=mask.get(k)
   if(!row)continue
   let hit=false
   for(let i=0;i<row.length;i+=4){
    const b=row[i+1],v=row[i+3]
    if((b>z)!==(v>z)&&x<(row[i+2]-row[i])*(z-b)/(v-b)+row[i])hit=!hit
   }
   if(hit)return true
  }
  return false
 }
}
export function towerCoords(x:number,z:number){
 return {u:.93156*(x-3173.07)+.36356*(z+615.04),s:-.36356*(x-3173.07)+.93156*(z+615.04)}
}
const footbridge=[[840,5.64],[864.6,7.96],[916,10.26],[935,11.19],[967,12.68],[980,13.05],[1005.64,13.35],[1026.18,13.62],[1053.55,13.91],[1087.77,14.12],[1108.3,14.17],[1121.8,13.78],[1155,12.55],[1189.27,11.26],[1250,10.48]]
export function guardSpeed(v:number,ready:boolean){return ready?v:Math.sign(v)*Math.max(0,Math.abs(v)-1)}
export function bridge(x:number,z:number){return x>=-160&&x<=90&&Math.abs(z+11.8-.019*(x+35))<12.8}
export const deck=(x:number)=>10.59-.000114*(x+40)**2
// Westminster paving slabs in wetRoad.ts sit 24 cm above the carriageway.
// Blend over a wheel track to let the chassis climb the kerb smoothly.
export function bridgeLevel(x:number,z:number){
 const lateral=Math.abs(z+11.8-.019*(x+35))
 return deck(x)+.24*T.MathUtils.smoothstep(lateral,8.55,10.29)
}
export async function request(path:string){
 const res=await fetch(path)
 if(!res.ok)throw Error(path+' '+res.status)
 return res.json()
}
async function retry<V>(fn:()=>Promise<V>){
 for(let i=0;;i++){
  try{return await fn()}catch(e){if(i>=2)throw e;await new Promise(r=>setTimeout(r,80*(i+1)))}
 }
}
function distance(x:number,z:number,r:number[]){
 const [a,b,u,v]=r,dx=u-a,dz=v-b
 const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
 return [Math.hypot(x-a-t*dx,z-b-t*dz),t]
}
export function tileReader(){
 if(typeof Worker==='undefined')return readTile
 const worker=new Worker(new URL('./tile.worker.ts',import.meta.url),{type:'module'})
 let seq=0
 const requests=new Map<number,{accept:(p:any)=>void,fail:(error:Error)=>void}>()
 let dead=false
 worker.onerror=()=>{
  dead=true
  for(const req of requests.values())req.fail(Error('Tile worker stopped'))
  requests.clear()
 }
 worker.onmessage=({data:{seq,packet,error}})=>{
  const req=requests.get(seq)
  requests.delete(seq)
  if(error)req?.fail(new Error(error))
  else req?.accept(packet)
 }
 // Issue requests on the page so its resource timing and opening budget include every byte.
 return async(path:string,level:string):Promise<any>=>{
  const data=await tileBytes(path)
  if(dead)return decode(data,level)
  return new Promise((accept,fail)=>{
   requests.set(++seq,{accept,fail})
   worker.postMessage({data,level,seq},[data])
  })
 }
}

// Use the full forward-predicted range on approach. Release 90 m later on
// departure so a change of heading won't repeatedly swap the same blocks.
export function detailLevel(d:number,previous?:string){
 if(d<500||d<590&&previous==='near')return 'near'
 if(d<1500||d<1590&&(previous==='near'||previous==='mid'))return 'mid'
 if(d<2580||d<2670&&previous)return 'far'
 return ''
}

export class TileWorld{
 readonly damage=new Breakaways()
 raceBridge=false
 raceDeck(x:number,z:number){return this.raceBridge?trackDeck(x,z):undefined}
 loaded=new Map<string,Data>()
 private pending=new Map<string,Promise<void>>()
 private entries:{id:string,x:number,z:number}[]
 private desired=new Map<string,string>()
 private drawn=new Map<string,{level:string,mesh:T.Mesh,fronts:Packet['fronts'],floor?:Pavement}>()
 terrainVersion=0
 pavement(i:number,j:number){return this.drawn.get(i+'_'+j)?.floor}
 contact(x:number,z:number,ref?:number){
  const i=Math.floor(x/250),j=Math.floor(z/250)
  const floor=this.pavement(i,j)
  const ground=floor&&underfoot(floor,x-250*i,z-250*j,ref)
  const raised=terrace(x,z)
  return raised&&(!ground||raised.y>ground.y)?raised:ground
 }
 private front=new T.Vector3(Infinity,0,Infinity)
 showFronts?:ReturnType<typeof import('../render/elevations').architecture>
 detail(p:Pos){
  if(!this.showFronts||!this.expanded||Math.hypot(this.front.x-p.x,this.front.z-p.z)<6)return
  this.front.set(p.x,0,p.z)
  for(const {mesh,fronts} of this.drawn.values())if(fronts.length)this.showFronts(mesh,fronts,p)
 }
 private queue:string[]=[]
 private active=0
 private inflight=new Set<string>()
 private getTile=readTile
 private installs: (()=>void)[]=[]
 private uploading=false
 // Limit bulk buffer uploads during movement, while allowing quick initial start.
 private nextUpload(){
  if(typeof requestAnimationFrame==='undefined'||!this.expanded)return
  return new Promise<void>(done=>{
   this.installs.push(done)
   if(this.uploading)return
   this.uploading=true
   const drain=()=>{
    this.installs.shift()?.()
    if(this.installs.length)requestAnimationFrame(drain)
    else this.uploading=false
   }
   requestAnimationFrame(drain)
  })
 }
 private tour:{x:number,z:number}[]=[]
 // Only request mid-distance scenery for the aerial camera. The physics
 // tiles and all detailed geometry stay centred on the waiting grid.
 preview(stops:{x:number,z:number}[]){
  this.tour=stops
  this.last.x=Infinity
 }
 private last=new T.Vector3(Infinity,0,Infinity)
 road?:T.Material
 material:T.Material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
 private failure?:unknown
 group=new T.Group()
 expanded=false
 expand(){if(!this.expanded){this.expanded=true;this.last.x=Infinity}}
 constructor(public index:Index,public places:Places,private read:(path:string)=>Promise<Data>=request,private visual=false){
  if(visual){
   this.getTile=tileReader()
   if(this.read===request)this.read=path=>this.getTile(path,'hits')
  }
  // Re-seat the lamp that was surveyed before the rebuilt northern
  // bridge kerb. Render, reflections and collision share this list.
  const lamp=places.lamps?.find(([x,z])=>x===3240.99&&z===-828.54)
  if(lamp){
   this.places={...places,lamps:places.lamps.map(l=>l===lamp?[3240.27,-828.72,l[2],10.44]:l)}
  }
  this.entries=index.tiles.map(id=>{const [x,z]=id.split('_').map(Number);return {id,x:x*250,z:z*250}})
 }
 static async create(){
  const [index,places]=await Promise.all([request('/tiles/index.json'),request('/map/places.json')])
  return new TileWorld(index,places,request,true)
 }
 readyAt(p:Pos){return this.loaded.has(key(p.x,p.z))}
 async settled(){
  await Promise.all(this.pending.values())
  while(this.active||this.queue.length)await new Promise(r=>setTimeout(r,20))
  if(this.failure)throw this.failure
 }
 update(p:Pos,v:Pos){
  if(Math.hypot(this.last.x-p.x,this.last.z-p.z)<30)return
  this.last.set(p.x,0,p.z)
  const list=this.entries.map(t=>{
   const dx=t.x+125-p.x,dz=t.z+125-p.z
   const dist=Math.hypot(dx,dz),ahead=Math.max(0,(dx*v.x+dz*v.z)/(dist||1))*6
   return {...t,d:dist-ahead}
  }).sort((a,b)=>a.d-b.d)
  this.queue=[]
  for(const {id,d,x,z} of list){
   if(d<(this.expanded||!this.visual?850:475)&&!this.pending.has(id)&&!this.loaded.has(id)){
    this.pending.set(id,retry(()=>this.read('/tiles/'+id+'/collision.bin')).then(data=>{
     if((id==='12_-4'||id==='13_-4')&&data.props)data={...data,props:northRail(data.props)}
     this.loaded.set(id,data)
    })
     .catch(e=>{this.failure=e;this.last.x=Infinity}).finally(()=>{this.pending.delete(id)}))
   }else if(d>1000)this.loaded.delete(id)
   if(!this.visual)continue
   // The title camera is fixed. Stage the full drive envelope after Play.
   let level=this.expanded?detailLevel(d,this.desired.get(id)):
    d<322?'near':d<732?'mid':d<1270?'far':''
   if((!level||level==='far')&&this.tour.some(p=>Math.hypot(p.x-x-125,p.z-z-125)<465))level='mid'
   this.desired.set(id,level)
   if(!level)this.release(id)
   else if(this.drawn.get(id)?.level!==level&&!this.inflight.has(id))this.queue.push(id)
  }
  this.pump()
 }
 // Horizon groups are simplified measured footprints, independent of the
 // collision graph and its residency budget. Keep uploads off the title path.
 private skyline?:Promise<void>
 horizon(){
  return this.skyline??=this.loadHorizon()
 }
 private async loadHorizon(){
  const files:string[]=await retry(()=>request('/tiles/horizon.json'))
  const backdrop=new T.Group()
  backdrop.name='Outer boroughs'
  const lane=async()=>{
   while(files.length){
    const file=files.pop()
    const packet=await retry(()=>this.getTile('/tiles/horizon/'+file+'.glb','far')) as Packet
    await this.nextUpload()
    const mesh=new T.Mesh(this.geometry(packet),this.material)
    mesh.layers.set(1)
    mesh.matrixAutoUpdate=false
    backdrop.add(mesh)
   }
  }
  await Promise.all([lane(),lane()])
  this.group.add(backdrop)
  const initial=this.group.getObjectByName('Opening skyline') as T.InstancedMesh|undefined
  if(initial){
   initial.removeFromParent()
   initial.dispose()
   initial.geometry.dispose()
   const material=initial.material as T.Material
   // The title geometry may have been assigned the shared city material.
   if(material!==this.material)material.dispose()
  }
 }
 private geometry({positions,colors,index,uv,bounds}:Packet){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('color',new T.BufferAttribute(colors,4,true))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.boundingBox=new T.Box3(new T.Vector3().fromArray(bounds.min),new T.Vector3().fromArray(bounds.max))
  geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
  return geo
 }
 private release(id:string){
  const old=this.drawn.get(id)
  if(old){
   old.mesh.removeFromParent()
   // Three r188 holds per-object renderer listeners on shared materials.
   // geometry.dispose() frees buffers but does not detach those listeners.
   for(const child of old.mesh.children){
    if(child instanceof T.Mesh){child.dispose();child.geometry.dispose()}
   }
   old.mesh.dispose()
   old.mesh.geometry.dispose()
   this.drawn.delete(id)
  }
 }
 private pump(){
  while(this.queue.length&&this.active<8){
   const id=this.queue.shift()!,level=this.desired.get(id)!
   if(!level||this.inflight.has(id)||this.drawn.get(id)?.level===level)continue
   this.inflight.add(id)
   this.active++
   retry(()=>this.getTile('/tiles/'+id+'/'+level+'.glb',level)).then(async(packet:Packet)=>{
    const {dry,index,fronts}=packet
    if(level==='near')await this.nextUpload()
    if(this.desired.get(id)!==level||this.drawn.get(id)?.level===level)return
    const geo=this.geometry(packet)
    if(dry<index.length){
     geo.addGroup(0,dry,0)
     geo.addGroup(dry,index.length-dry,1)
    }
    const mesh=new T.Mesh(geo,this.road&&geo.groups.length?[this.material,this.road]:this.material)
    const [i,j]=id.split('_').map(Number)
    if(level==='far')mesh.layers.set(1)
    else regrade(i,j,packet.positions,packet.colors)
    mesh.castShadow=mesh.receiveShadow=level==='near'
    mesh.position.set(250*i,0,250*j)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate=false
    mesh.updateMatrixWorld()
    mesh.matrixWorldAutoUpdate=false
    this.release(id)
    this.group.add(mesh)
    this.drawn.set(id,{level,mesh,fronts,floor:packet.floor})
    if(packet.floor)this.terrainVersion++
    if(this.expanded&&fronts.length&&this.showFronts)this.showFronts(mesh,fronts,this.front)
   }).catch(e=>{this.failure=e;this.last.x=Infinity}).finally(()=>{
    this.inflight.delete(id)
    this.active--
    if(this.desired.get(id)&&this.desired.get(id)!==level)this.queue.push(id)
    this.pump()
   })
  }
 }
 surface(x:number,z:number,previousY=Infinity,motor=false){
  const data=this.loaded.get(key(x,z))
  if(!data)return {y:0,kind:9}
  const race=this.raceDeck(x,z)
  if(race&&race.d<=halfDeck+.4)return {kind:1,y:race.y}
  if(bridge(x,z))return {y:bridgeLevel(x,z),kind:1}
  const {u:across,s:along}=towerCoords(x,z)
  if(Math.abs(across)<8.7&&along>-163&&along<158)return {kind:1,y:13.64-.0137*Math.abs(along)-.0115*Math.max(0,along-46)}
  const ramp=approach(x,z,across,along,previousY)
  if(ramp!==undefined)return {kind:0,y:ramp}
  if(!motor&&z<=-840&&z>=-1250&&(z<=-916?Math.abs(x-1552.312+.0144*(z+916))<2.1:x>1545&&x<1558)){
   const i=footbridge.findIndex(([s])=>s>=-z)
   const [s,h]=footbridge[i],[p,q]=footbridge[Math.max(0,i-1)]
   return {kind:3,y:q+(h-q)*(-z-p)/(s-p||1)}
  }
  const deckLevel=onCrossing(x,z)
  if(deckLevel&&previousY>deckLevel.y-2.45)return deckLevel
  let best=Infinity,y=0,kind=9
  for(const r of atRoads(x,z,data.roads)){
   if(x<Math.min(r[0],r[2])-r[4]||x>Math.max(r[0],r[2])+r[4]||
    z<Math.min(r[1],r[3])-r[4]||z>Math.max(r[1],r[3])+r[4])continue
   const [d,t]=distance(x,z,r)
   if(d<r[4]&&d/r[4]<best){
    const level=r[6]+t*(r[7]-r[6])
    // A buried path often crosses a street. Only join from its own elevation.
    if(r[5]<0&&Math.abs(level-previousY)>1.8)continue
    // A footbridge may be directly over the lane centre, even on a
    // traffic actor's first frame when it has no previous altitude.
    if(motor&&r[5]===3)continue
    if((r[5]===1||r[5]===3)&&level>previousY+2.45)continue
    best=d/r[4];kind=r[5];y=level
   }
  }
  if(kind!==9&&kind!==0&&kind!==2)return {y,kind}
  const h=data.heights,u=(x-250*Math.floor(x/250))/10,v=(z-250*Math.floor(z/250))/10
  const i=Math.floor(u)+26*Math.floor(v),s=u%1,t=v%1
  const grid=(h[i]*(1-s)+h[i+1]*s)*(1-t)+(h[i+26]*(1-s)+h[i+27]*s)*t
  const raised=terrace(x,z)
  if(raised&&raised.y>=grid+.075)return {y:raised.y,kind:2}
  if(kind===9)return {y:grid,kind}
  // A centreline up a steep crossfall used to lift the whole lane by
  // two metres. Converge on the triangulated grade at wide street edges.
  const surface=grid+(kind===0?.12:.075)
  const weight=Math.min(1,Math.max(0,(Math.abs(y-surface)-.103)*4,best*1.72-.71))
  const level=y+(surface-y)*weight
  return {y:kind===0?grade(x,z,level):level,kind}
 }
 heightAt(x:number,z:number){return this.surface(x,z).y}
 private isWater?:ReturnType<typeof shoreline>
 wet(x:number,z:number){return (this.isWater??=shoreline(this.places.river))(x,z)}
 solid(x:number,z:number,r=.75){
  const d=this.loaded.get(key(x,z))
  if(!d||!inside(x,z,this.places.bounds))return true
  const {u,s}=towerCoords(x,z)
  if(s>-158&&s<151&&Math.abs(u)>5.2&&Math.abs(u)<11&&r>=.75)return true
  for(const {l,n,h,s,p} of wallBounds(d.walls)){
   if(x<l-r||x>h+r||z<n-r||z>s+r)continue
   if(inside(x,z,p))return true
   for(let i=0;i<p.length;i++){
    const [a,b]=p[i],[u,v]=p[(i+1)%p.length]
    if(x>Math.min(a,u)-r&&x<Math.max(a,u)+r&&z>Math.min(b,v)-r&&z<Math.max(b,v)+r&&distance(x,z,[a,b,u,v])[0]<r)return true
   }
  }
  return false
 }
 safeSpotNear(x:number,z:number){
  // Project onto nearby road centre lines first. Some landmarks are large open
  // parks. A radial search would test thousands of points before reaching a road.
  if(this.surface(x,z).kind===0&&!this.wet(x,z)&&!this.solid(x,z,2.2))return new T.Vector3(x,this.heightAt(x,z),z)
  let best=400,spot:T.Vector3|undefined
  for(const [id,tile] of this.loaded){
   const [i,j]=id.split('_').map(Number)
   if(Math.abs(i*250+125-x)>125+best||Math.abs(j*250+125-z)>125+best)continue
   for(const r of tile.roads){
    if(r[5]!==0)continue
    const [d,t]=distance(x,z,r)
    if(d>=best)continue
    const a=r[0]+t*(r[2]-r[0]),b=r[1]+t*(r[3]-r[1])
    const s=this.surface(a,b)
    if(s.kind!==0||this.wet(a,b)||this.solid(a,b,2.2))continue
    spot=new T.Vector3(a,s.y,b)
    best=d
   }
  }
  if(spot)return spot
  for(let radius=0;radius<400;radius+=3){
   const n=Math.max(1,Math.ceil(radius*1.6))
   for(let i=0;i<n;i++){
    const a=x+Math.sin(i*6.283/n)*radius,b=z+Math.cos(i*6.283/n)*radius
    if(this.surface(a,b).kind===0&&!this.wet(a,b)&&!this.solid(a,b,2.2))return new T.Vector3(a,this.heightAt(a,b),b)
   }
  }
  throw Error('No clear road in loaded area')
 }
}
